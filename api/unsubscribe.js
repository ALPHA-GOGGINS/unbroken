// GET /api/unsubscribe?u=<user_id>&t=<token>
// Schaltet die wöchentliche Mail ab, ohne Anmeldung. Der Token ist ein HMAC der user_id.

import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { unsubToken, SITE } from "./_mail.js";

const page = (title, text) => `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head>
<body style="margin:0;background:#0A0A0A;color:#F4F2EE;font-family:Inter,Arial,sans-serif;display:grid;place-items:center;min-height:100vh;">
<div style="max-width:420px;padding:32px;text-align:center;"><h1 style="font-size:26px;margin:0 0 12px;">${title}</h1><p style="color:#C9C7C1;line-height:1.6;">${text}</p>
<p><a href="${SITE}/plan" style="color:#F4F2EE;">unbroken40.com</a></p></div></body></html>`;

export default async function handler(req, res) {
  const u = String(req.query?.u || "");
  const t = String(req.query?.t || "");
  const expected = unsubToken(u);
  const ok = u && t.length === expected.length && crypto.timingSafeEqual(Buffer.from(t), Buffer.from(expected));
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  if (!ok || !process.env.CRON_SECRET) return res.status(400).send(page("Link ungültig", "Dieser Abmelde-Link stimmt nicht. Du kannst die Mail auch in Mein Bereich unter Plan abschalten. / This link is invalid. You can also turn the email off in My Area under Plan."));
  const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  const { error } = await db.from("user_progress").update({ mail_woechentlich: false }).eq("user_id", u);
  if (error) return res.status(500).send(page("Fehler", "Bitte später noch einmal versuchen. / Please try again later."));
  return res.status(200).send(page("Abgemeldet", "Du bekommst keine wöchentliche Mail mehr. Einschalten kannst du sie jederzeit in Mein Bereich. / You won't get the weekly email anymore. You can turn it back on in My Area at any time."));
}
