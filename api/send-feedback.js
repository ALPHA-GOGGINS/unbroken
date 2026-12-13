// Vercel Serverless Function — POST /api/send-feedback
// Leitet Support-/Feedback-Nachrichten aus dem Kontaktformular per Resend an das UNBROKEN-Postfach weiter.
// Nutzt denselben Resend-Zugang wie die Wartelisten-Mail (RESEND_API_KEY, RESEND_FROM).
// Empfaenger: Thema "support" -> SUPPORT_EMAIL, alles andere (Feedback, Idee, Sonstiges) -> FEEDBACK_EMAIL.
// Beide lassen sich per Vercel Env Var ueberschreiben.
// "Antworten" im Postfach geht direkt an die Adresse, die die Person angegeben hat (reply_to).

const FROM_ADDRESS = process.env.RESEND_FROM || "UNBROKEN <hello@unbroken40.com>";
const SUPPORT_TO   = process.env.SUPPORT_EMAIL  || "support@unbroken40.com";
const FEEDBACK_TO  = process.env.FEEDBACK_EMAIL || "feedback@unbroken40.com";

const TOPICS = {
  support:  { de: "Support",   en: "Support" },
  feedback: { de: "Feedback",  en: "Feedback" },
  idea:     { de: "Idee",      en: "Idea" },
  other:    { de: "Sonstiges", en: "Other" },
};

const MAX_MESSAGE = 4000;
const MAX_NAME    = 80;

const esc = (s) => String(s)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

// Einfache Drossel pro Instanz (kein Ersatz fuer echten Schutz, faengt aber Doppel-Klicks und simple Bots ab)
const recent = new Map();
function tooMany(key) {
  const now = Date.now();
  const list = (recent.get(key) || []).filter(t => now - t < 10 * 60 * 1000);
  list.push(now);
  recent.set(key, list);
  if (recent.size > 5000) recent.clear();
  return list.length > 5;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!process.env.RESEND_API_KEY) {
    console.error("RESEND_API_KEY fehlt in den Environment Variables");
    return res.status(500).json({ error: "Email service not configured" });
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  const { email, name, topic, message, lang, page, userId, website, startedAt } = body || {};

  // Honeypot-Feld (fuer Menschen unsichtbar) oder zu schnell abgeschickt: still "ok" melden
  if (website || (typeof startedAt === "number" && Date.now() - startedAt < 2500)) {
    return res.status(200).json({ success: true });
  }

  const mail = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail) || mail.length > 200) {
    return res.status(400).json({ error: "Valid email required" });
  }
  const text = typeof message === "string" ? message.trim() : "";
  if (text.length < 10 || text.length > MAX_MESSAGE) {
    return res.status(400).json({ error: "Message length invalid" });
  }
  const who  = typeof name === "string" ? name.trim().slice(0, MAX_NAME) : "";
  const kind = TOPICS[topic] ? topic : "other";
  const de   = lang === "de";

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  if (tooMany(ip || mail)) {
    return res.status(429).json({ error: "Too many requests" });
  }

  const label   = TOPICS[kind].de;
  const preview = text.replace(/\s+/g, " ").slice(0, 60);
  const subject = `[${label}] ${preview}${text.length > 60 ? "…" : ""}`;

  const rows = [
    ["Art", label],
    ["Von", who ? `${who} <${mail}>` : mail],
    ["Sprache", de ? "Deutsch" : "Englisch"],
    ["Seite", typeof page === "string" ? page.slice(0, 200) : ""],
    ["Konto", typeof userId === "string" ? userId.slice(0, 64) : "nicht angemeldet"],
  ].filter(([, v]) => v);

  const html = `
  <div style="background:#000;padding:32px 16px;font-family:Inter,Arial,sans-serif;">
    <div style="max-width:560px;margin:0 auto;background:#0B0B0B;border:1px solid #262626;border-radius:4px;padding:28px;">
      <div style="font-family:Oswald,Arial,sans-serif;font-weight:700;letter-spacing:0.08em;font-size:13px;color:#8A8A85;margin-bottom:8px;">
        UNBROKEN · ${esc(label.toUpperCase())}
      </div>
      <table style="border-collapse:collapse;font-size:13px;color:#BDBDB7;margin:12px 0 20px;">
        ${rows.map(([k, v]) => `<tr><td style="padding:3px 16px 3px 0;color:#6E6E69;">${esc(k)}</td><td style="padding:3px 0;">${esc(v)}</td></tr>`).join("")}
      </table>
      <div style="height:1px;background:#262626;margin:0 0 20px;"></div>
      <div style="font-size:15px;line-height:1.7;color:#F2F2EE;white-space:pre-wrap;">${esc(text)}</div>
      <p style="font-size:12px;line-height:1.6;color:#6E6E69;margin:24px 0 0;">Mit „Antworten" schreibst du direkt an ${esc(mail)}.</p>
    </div>
  </div>`;

  const plain = `${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${text}`;

  try {
    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: FROM_ADDRESS,
        to: [kind === "support" ? SUPPORT_TO : FEEDBACK_TO],
        reply_to: mail,
        subject,
        html,
        text: plain,
      }),
    });

    const data = await resendRes.json().catch(() => ({}));
    if (!resendRes.ok) {
      console.error("Resend error:", data);
      return res.status(502).json({ error: "Failed to send" });
    }
    return res.status(200).json({ success: true });
  } catch (err) {
    console.error("send-feedback failed:", err);
    return res.status(500).json({ error: "Failed to send email" });
  }
}
