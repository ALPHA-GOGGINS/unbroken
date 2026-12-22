// Vercel Serverless Function — POST /api/send-feedback
// Leitet Support-/Feedback-Nachrichten aus dem Kontaktformular per Resend an das UNBROKEN-Postfach weiter.
// Nutzt denselben Resend-Zugang wie die Wartelisten-Mail (RESEND_API_KEY, RESEND_FROM).
// Empfaenger: Thema "support" -> SUPPORT_EMAIL, alles andere (Feedback, Idee, Sonstiges) -> FEEDBACK_EMAIL.
// Beide lassen sich per Vercel Env Var ueberschreiben.
// "Antworten" im Postfach geht direkt an die Adresse, die die Person angegeben hat (reply_to).

import { layout, esc, C, sendMail } from "./_mail.js";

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

// Mail ans eigene Postfach: Absender-Infos als Tabelle, darunter die Nachricht im Rahmen
export function buildFeedbackMail({ label, rows, text, mail }) {
  const table = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px;">${rows.map(([k, v]) => `<tr>
    <td valign="top" width="96" style="padding:9px 12px 9px 0;border-top:1px solid ${C.line};font-family:'JetBrains Mono',Menlo,monospace;font-size:10px;letter-spacing:0.16em;text-transform:uppercase;color:${C.muted};">${esc(k)}</td>
    <td valign="top" style="padding:8px 0;border-top:1px solid ${C.line};font-family:Inter,Arial,sans-serif;font-size:14px;line-height:1.5;color:${C.text};word-break:break-word;">${esc(v)}</td></tr>`).join("")}</table>`;
  const msg = `<div style="background:${C.raised};border:1px solid ${C.line};border-left:3px solid ${C.flameA};border-radius:6px;padding:18px 20px;font-family:Inter,Arial,sans-serif;font-size:15px;line-height:1.7;color:${C.text};white-space:pre-wrap;">${esc(text)}</div>`;
  const hint = `<p style="font-family:Inter,Arial,sans-serif;font-size:13px;line-height:1.6;color:${C.muted};margin:18px 0 0;">Mit „Antworten“ schreibst du direkt an ${esc(mail)}.</p>`;
  return layout({
    lang: "de", heading: `Neue Nachricht: ${label}`, eyebrow: "Kontaktformular", tag: label,
    preheader: text.replace(/\s+/g, " ").slice(0, 120), blocks: [table, msg, hint], footer: "Interne Weiterleitung aus dem Kontaktformular auf unbroken40.com.",
  });
}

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

  const html = buildFeedbackMail({ label, rows, text, mail });

  const plain = `${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${text}`;

  try {
    await sendMail({ to: kind === "support" ? SUPPORT_TO : FEEDBACK_TO, reply_to: mail, subject, html, text: plain });
    return res.status(200).json({ success: true });
  } catch (err) {
    console.error("send-feedback failed:", err);
    return res.status(500).json({ error: "Failed to send email" });
  }
}
