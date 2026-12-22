// Vercel Serverless Function — POST /api/send-confirmation
// Sendet die Bestaetigungsmail fuer die UNBROKEN-Warteliste via Resend.
// Der API-Key bleibt server-side (Vercel Env Var RESEND_API_KEY) und wird nie an den Client ausgeliefert.

import { layout, para, label, bigNumber, steps, plain, sendMail, SITE } from "./_mail.js";

export function buildEmail(lang, position) {
  const de = lang === "de";
  const subject = de ? "Du bist auf der UNBROKEN Warteliste" : "You're on the UNBROKEN waitlist";
  const heading = de ? "Du bist drin." : "You're in.";
  const body = de
    ? "Wir melden uns per Mail, sobald UNBROKEN startet. Kein Spam, keine Weitergabe deiner Adresse."
    : "We'll email you the moment UNBROKEN launches. No spam, no sharing your address.";
  const list = de
    ? ["**Dein Plan**, Tag für Tag freigeschaltet. Keine Ausreden, nur der nächste Schritt.",
       "**Mental Module**, die freischalten, wenn du sie brauchst.",
       "**Deine Flamme.** Jeder Tag zählt, jeder verpasste auch."]
    : ["**Your plan**, unlocked day by day. No excuses, just the next step.",
       "**Mental modules** that unlock when you need them.",
       "**Your flame.** Every day counts, every missed one too."];
  const blocks = [];
  if (position) blocks.push(bigNumber(`#${position}`, de ? "Deine Position auf der Warteliste" : "Your spot on the waitlist"));
  blocks.push(para(body));
  blocks.push(label(de ? "Was dich erwartet" : "What's coming"));
  blocks.push(steps(list));
  const cta = { href: de ? "/konzept" : "/concept", label: de ? "Konzept ansehen" : "See the concept" };
  const footer = de
    ? "Du bekommst diese Mail, weil du dich auf unbroken40.com auf die Warteliste eingetragen hast."
    : "You get this email because you joined the waitlist at unbroken40.com.";
  const html = layout({
    lang, heading, blocks, cta, footer,
    eyebrow: de ? "Warteliste bestätigt" : "Waitlist confirmed", tag: "Coming Soon",
    preheader: position ? (de ? `Platz #${position}. Wir melden uns zum Start.` : `Spot #${position}. We'll email you at launch.`) : body,
  });
  const text = plain(heading, position ? (de ? `Deine Position: #${position}` : `Your position: #${position}`) : "", body, ...list.map((t) => `- ${t.replace(/\*\*/g, "")}`), `${cta.label}: ${SITE}${cta.href}`);
  return { subject, html, text };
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
  const { email, lang, position } = body || {};

  if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return res.status(400).json({ error: "Valid email required" });
  }

  const { subject, html, text } = buildEmail(lang === "de" ? "de" : "en", position);

  try {
    const data = await sendMail({ to: email, subject, html, text });
    return res.status(200).json({ success: true, id: data.id });
  } catch (err) {
    console.error("send-confirmation failed:", err);
    return res.status(500).json({ error: "Failed to send email" });
  }
}
