// Gemeinsame Helfer für Mails (Resend) und Abmelde-Links.
import crypto from "node:crypto";

export const FROM_ADDRESS = process.env.RESEND_FROM || "UNBROKEN <hello@unbroken40.com>";
export const SITE = process.env.SITE_URL || "https://unbroken40.com";

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function unsubToken(userId) {
  return crypto.createHmac("sha256", process.env.CRON_SECRET || "").update(String(userId)).digest("hex").slice(0, 32);
}
export const unsubUrl = (userId) => `${SITE}/api/unsubscribe?u=${encodeURIComponent(userId)}&t=${unsubToken(userId)}`;

export function layout({ lang, heading, blocks, cta, userId }) {
  const de = lang === "de";
  const foot = de
    ? `Du bekommst diese Mail, weil du sie in Mein Bereich eingeschaltet hast. <a href="${unsubUrl(userId)}" style="color:#77756F;">Abmelden</a>`
    : `You get this email because you turned it on in My Area. <a href="${unsubUrl(userId)}" style="color:#77756F;">Unsubscribe</a>`;
  return `
  <div style="background:#0A0A0A;padding:40px 16px;font-family:Inter,Arial,sans-serif;">
    <div style="max-width:520px;margin:0 auto;background:#151515;border:1px solid rgba(255,255,255,0.14);border-radius:16px;padding:32px;">
      <div style="font-family:'JetBrains Mono',monospace;font-size:11px;letter-spacing:0.16em;color:#77756F;">UNBROKEN</div>
      <div style="font-weight:700;font-size:28px;line-height:1.1;color:#F4F2EE;margin:12px 0 20px;">${esc(heading)}</div>
      ${blocks.join("\n")}
      ${cta ? `<a href="${SITE}${cta.href}" style="display:inline-block;margin-top:24px;padding:12px 20px;border-radius:24px;background:#F4F2EE;color:#0A0A0A;font-weight:600;text-decoration:none;">${esc(cta.label)}</a>` : ""}
      <p style="font-size:12px;line-height:1.6;color:#77756F;margin:28px 0 0;">${foot}</p>
    </div>
  </div>`;
}
// **fett** aus den Inhalten als <strong>, Zeilenumbrüche als <br> (statt roher Sternchen in der Mail)
const mdHtml = (txt) => esc(txt).replace(/\*\*([^*\n]+?)\*\*/g, '<strong style="color:#F4F2EE;">$1</strong>').replace(/\n/g, "<br>");
export const mdPlain = (txt) => String(txt ?? "").replace(/\*\*([^*\n]+?)\*\*/g, "$1");
export const para = (txt) => `<p style="font-size:15px;line-height:1.7;color:#C9C7C1;margin:0 0 14px;">${mdHtml(txt)}</p>`;
export const label = (txt) => `<div style="font-family:'JetBrains Mono',monospace;font-size:11px;letter-spacing:0.16em;color:#77756F;margin:22px 0 8px;text-transform:uppercase;">${esc(txt)}</div>`;

export async function sendMail({ to, subject, html, text }) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM_ADDRESS, to: [to], subject, html, text }),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`);
  return r.json();
}
