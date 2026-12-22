// Gemeinsame Helfer für Mails (Resend) und Abmelde-Links.
// Ein Layout für alle Mails im Mattschwarz-Stil der Website. Tabellen statt Flexbox und Inline-Styles,
// weil Gmail, Outlook und Apple Mail kein modernes CSS zuverlässig darstellen.
import crypto from "node:crypto";

export const FROM_ADDRESS = process.env.RESEND_FROM || "UNBROKEN <hello@unbroken40.com>";
export const SITE = process.env.SITE_URL || "https://unbroken40.com";

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function unsubToken(userId) {
  return crypto.createHmac("sha256", process.env.CRON_SECRET || "").update(String(userId)).digest("hex").slice(0, 32);
}
export const unsubUrl = (userId) => `${SITE}/api/unsubscribe?u=${encodeURIComponent(userId)}&t=${unsubToken(userId)}`;

// Farben und Schriften wie in src/styles.css (Mattschwarz). Flammen-Verlauf wie in flamme.css.
export const C = {
  bg: "#0A0A0A", card: "#111111", raised: "#161616", line: "#232323", lineStrong: "#333333",
  text: "#F4F2EE", text2: "#B4B2AD", muted: "#77756F", flameA: "#FF7A1F", flameB: "#FFC247", signal: "#FF4B3A",
};
const DISPLAY = "'Inter Tight',Inter,'Helvetica Neue',Arial,sans-serif";
const BODY = "Inter,'Helvetica Neue',Arial,sans-serif";
const MONO = "'JetBrains Mono',ui-monospace,Menlo,Consolas,monospace";

const TAGLINE = { de: "Disziplin. Kein Puder.", en: "Discipline. No Sugarcoat." };

// layout: ganze Mail. eyebrow = kleine Zeile über der Überschrift, preheader = Vorschautext im Posteingang.
// footer: eigener Hinweis unten; ohne footer, aber mit userId, steht dort der Abmelde-Link.
export function layout({ lang, heading, blocks = [], cta, userId, eyebrow, preheader, footer, tag }) {
  const de = lang === "de";
  const foot = footer ?? (userId
    ? (de
      ? `Du bekommst diese Mail, weil du sie in Mein Bereich eingeschaltet hast. <a href="${unsubUrl(userId)}" style="color:${C.text2};text-decoration:underline;">Abmelden</a>`
      : `You get this email because you turned it on in My Area. <a href="${unsubUrl(userId)}" style="color:${C.text2};text-decoration:underline;">Unsubscribe</a>`)
    : "");
  const pre = preheader ? esc(preheader) : "";
  return `<!DOCTYPE html>
<html lang="${de ? "de" : "en"}" style="background:${C.bg};">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>${esc(heading)}</title>
<style>
  @media (max-width:600px){
    .ub-pad{padding-left:22px!important;padding-right:22px!important;}
    .ub-h1{font-size:32px!important;}
    .ub-big{font-size:64px!important;}
    .ub-stat{display:block!important;width:auto!important;border-left:0!important;border-top:1px solid ${C.line}!important;}
    .ub-stat-first{border-top:0!important;}
  }
  a{color:${C.text};}
</style>
</head>
<body style="margin:0;padding:0;background:${C.bg};-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.bg};">${pre}${"&#8199;&#65279;&#847; ".repeat(40)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.bg}" style="background:${C.bg};">
<tr><td align="center" style="padding:32px 12px 40px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
    <tr><td class="ub-pad" style="padding:0 4px 18px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
        <td style="font-family:${DISPLAY};font-weight:800;font-size:15px;letter-spacing:0.22em;color:${C.text};">UNBROKEN</td>
        <td align="right" style="font-family:${MONO};font-size:10px;letter-spacing:0.16em;color:${C.muted};text-transform:uppercase;">${esc(tag || "")}</td>
      </tr></table>
    </td></tr>
    <tr><td bgcolor="${C.card}" style="background:${C.card};border:1px solid ${C.line};border-radius:6px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td height="3" bgcolor="${C.flameA}" style="height:3px;line-height:3px;font-size:0;border-radius:6px 6px 0 0;background:${C.flameA};background-image:linear-gradient(90deg,${C.signal},${C.flameA} 45%,${C.flameB});">&nbsp;</td></tr>
        <tr><td class="ub-pad" style="padding:36px 40px 40px;">
          ${eyebrow ? `<div style="font-family:${MONO};font-size:11px;letter-spacing:0.18em;color:${C.muted};text-transform:uppercase;margin:0 0 14px;">${esc(eyebrow)}</div>` : ""}
          <h1 class="ub-h1" style="margin:0 0 22px;font-family:${DISPLAY};font-weight:800;font-size:38px;line-height:1.02;letter-spacing:-0.02em;color:${C.text};">${esc(heading)}</h1>
          ${blocks.join("\n")}
          ${cta ? button(cta) : ""}
        </td></tr>
      </table>
    </td></tr>
    <tr><td class="ub-pad" style="padding:22px 4px 0;">
      <div style="font-family:${DISPLAY};font-weight:700;font-size:13px;letter-spacing:0.02em;color:${C.text2};margin:0 0 8px;">${esc(TAGLINE[de ? "de" : "en"])}</div>
      ${foot ? `<div style="font-family:${BODY};font-size:12px;line-height:1.6;color:${C.muted};margin:0 0 6px;">${foot}</div>` : ""}
      <div style="font-family:${BODY};font-size:12px;line-height:1.6;color:${C.muted};"><a href="${SITE}" style="color:${C.muted};text-decoration:none;">unbroken40.com</a></div>
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;
}

// Knopf, der auch in Outlook als Fläche erscheint (Tabelle mit bgcolor statt nur Link-Styling)
export function button({ href, label: txt }) {
  const url = /^(https?:|\{\{)/.test(href) ? href : `${SITE}${href}`; // {{ … }} = Platzhalter in Supabase-Vorlagen
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:30px 0 0;"><tr>
    <td bgcolor="${C.text}" style="background:${C.text};border-radius:999px;">
      <a href="${esc(url)}" style="display:inline-block;padding:15px 28px;font-family:${BODY};font-weight:700;font-size:15px;letter-spacing:0.01em;color:${C.bg};text-decoration:none;border-radius:999px;">${esc(txt)}&nbsp;&nbsp;&rarr;</a>
    </td></tr></table>`;
}

// **fett** aus den Inhalten als <strong>, Zeilenumbrüche als <br> (statt roher Sternchen in der Mail)
const mdHtml = (txt) => esc(txt).replace(/\*\*([^*\n]+?)\*\*/g, `<strong style="color:${C.text};font-weight:600;">$1</strong>`).replace(/\n/g, "<br>");
export const mdPlain = (txt) => String(txt ?? "").replace(/\*\*([^*\n]+?)\*\*/g, "$1");
export const para = (txt) => `<p style="font-family:${BODY};font-size:16px;line-height:1.65;color:${C.text2};margin:0 0 14px;">${mdHtml(txt)}</p>`;
export const label = (txt) => `<div style="font-family:${MONO};font-size:11px;letter-spacing:0.18em;color:${C.muted};margin:30px 0 12px;text-transform:uppercase;">${esc(txt)}</div>`;
export const rule = () => `<div style="height:1px;line-height:1px;font-size:0;background:${C.line};margin:28px 0 0;">&nbsp;</div>`;

// Große Zahl (z. B. Warteliste-Position) mit kleiner Beschriftung darunter
export const bigNumber = (value, caption) => `<div style="margin:4px 0 22px;">
  <div class="ub-big" style="font-family:${DISPLAY};font-weight:800;font-size:84px;line-height:0.9;letter-spacing:-0.04em;color:${C.text};">${esc(value)}</div>
  <div style="font-family:${MONO};font-size:11px;letter-spacing:0.18em;color:${C.flameA};text-transform:uppercase;margin-top:10px;">${esc(caption)}</div>
</div>`;

// Kennzahlen nebeneinander (auf dem Handy untereinander). items: [{ value, unit, caption, bar }] — bar 0..1 zeigt einen Balken.
export function stats(items) {
  const cells = items.map((it, i) => `<td class="ub-stat${i === 0 ? " ub-stat-first" : ""}" valign="top" width="${Math.floor(100 / items.length)}%" style="padding:20px 20px 18px;${i ? `border-left:1px solid ${C.line};` : ""}">
      <div style="font-family:${MONO};font-size:10px;letter-spacing:0.18em;color:${C.muted};text-transform:uppercase;margin:0 0 10px;">${esc(it.caption)}</div>
      <div style="font-family:${DISPLAY};font-weight:800;font-size:36px;line-height:1;letter-spacing:-0.03em;color:${C.text};">${esc(it.value)}${it.unit ? `<span style="font-size:15px;font-weight:600;letter-spacing:0;color:${C.muted};">&nbsp;${esc(it.unit)}</span>` : ""}</div>
      ${typeof it.bar === "number" ? meter(it.bar) : ""}
    </td>`).join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.raised}" style="background:${C.raised};border:1px solid ${C.line};border-radius:6px;margin:8px 0 6px;"><tr>${cells}</tr></table>`;
}
function meter(v) {
  const pct = Math.max(0, Math.min(100, Math.round(v * 100)));
  if (!pct) return `<div style="height:4px;background:${C.lineStrong};border-radius:4px;margin-top:14px;font-size:0;line-height:0;">&nbsp;</div>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:14px;"><tr>
    <td width="${pct}%" height="4" bgcolor="${C.flameA}" style="height:4px;font-size:0;line-height:0;background:${C.flameA};background-image:linear-gradient(90deg,${C.flameA},${C.flameB});border-radius:4px 0 0 4px;">&nbsp;</td>
    ${pct < 100 ? `<td height="4" bgcolor="${C.lineStrong}" style="height:4px;font-size:0;line-height:0;background:${C.lineStrong};border-radius:0 4px 4px 0;">&nbsp;</td>` : ""}
  </tr></table>`;
}

// Karte mit Titel und Unterzeile, optional mit kleiner Marke (z. B. „Neu“) und Meta-Zeile (Lesezeit)
export const card = ({ title, sub, badge, meta, accent }) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 10px;border:1px solid ${accent ? "#4A2E1A" : C.line};border-radius:6px;" bgcolor="${accent ? "#17110C" : C.raised}"><tr>
  <td style="padding:18px 20px;${accent ? `border-left:3px solid ${C.flameA};border-radius:6px 0 0 6px;` : ""}">
    ${badge ? `<div style="font-family:${MONO};font-size:10px;letter-spacing:0.18em;color:${accent ? C.flameB : C.muted};text-transform:uppercase;margin:0 0 8px;">${esc(badge)}</div>` : ""}
    <div style="font-family:${DISPLAY};font-weight:700;font-size:18px;line-height:1.25;letter-spacing:-0.01em;color:${C.text};">${esc(title)}</div>
    ${sub ? `<div style="font-family:${BODY};font-size:14px;line-height:1.55;color:${C.text2};margin-top:6px;">${esc(sub)}</div>` : ""}
    ${meta ? `<div style="font-family:${MONO};font-size:11px;letter-spacing:0.08em;color:${C.muted};margin-top:12px;">${esc(meta)}</div>` : ""}
  </td></tr></table>`;

// Motto aus dem Konto (user_progress.konto.motto, Nutzereingabe → maskiert). Ohne Motto: Anregung mit Link ins Konto.
export const KONTO_HREF = "/plan?ansicht=konto";
export function motto({ text, lang }) {
  const de = lang === "de";
  const m = String(text ?? "").trim().slice(0, 140);
  if (m) {
    const q = de ? `„${m}“` : `“${m}”`;
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 6px;"><tr>
      <td width="3" bgcolor="${C.flameA}" style="width:3px;background:${C.flameA};background-image:linear-gradient(180deg,${C.flameB},${C.flameA});font-size:0;line-height:0;">&nbsp;</td>
      <td style="padding:4px 0 4px 18px;">
        <div style="font-family:${MONO};font-size:10px;letter-spacing:0.18em;color:${C.muted};text-transform:uppercase;margin:0 0 8px;">${de ? "Dein Motto" : "Your motto"}</div>
        <div style="font-family:${DISPLAY};font-weight:700;font-size:22px;line-height:1.3;letter-spacing:-0.01em;color:${C.text};">${esc(q)}</div>
      </td></tr></table>`;
  }
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 6px;border:1px dashed ${C.lineStrong};border-radius:6px;"><tr>
    <td style="padding:16px 20px;">
      <div style="font-family:${MONO};font-size:10px;letter-spacing:0.18em;color:${C.muted};text-transform:uppercase;margin:0 0 8px;">${de ? "Dein Motto" : "Your motto"}</div>
      <div style="font-family:${BODY};font-size:15px;line-height:1.55;color:${C.text2};margin:0 0 10px;">${de ? "Noch kein Motto. Schreib eins, das du jeden Tag lesen musst. Es steht dann in deinen Mails." : "No motto yet. Write one you have to read every day. It then shows up in your emails."}</div>
      <a href="${esc(SITE + KONTO_HREF)}" style="font-family:${BODY};font-weight:600;font-size:14px;color:${C.flameB};text-decoration:none;">${de ? "Motto festlegen" : "Set your motto"}&nbsp;&rarr;</a>
    </td></tr></table>`;
}
export const mottoPlain = ({ text, lang }) => {
  const m = String(text ?? "").trim().slice(0, 140);
  const de = lang === "de";
  if (m) return `${de ? "Dein Motto" : "Your motto"}: ${de ? `„${m}“` : `“${m}”`}`;
  return de ? `Noch kein Motto. Leg eins fest: ${SITE}${KONTO_HREF}` : `No motto yet. Set one: ${SITE}${KONTO_HREF}`;
};

// Liste mit nummerierten Punkten (01, 02, …)
export const steps = (items) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 4px;">${items.map((t, i) => `<tr>
  <td valign="top" width="40" style="padding:12px 0;border-top:1px solid ${C.line};font-family:${MONO};font-size:11px;letter-spacing:0.1em;color:${C.flameA};">${String(i + 1).padStart(2, "0")}</td>
  <td valign="top" style="padding:10px 0;border-top:1px solid ${C.line};font-family:${BODY};font-size:15px;line-height:1.55;color:${C.text2};">${mdHtml(t)}</td>
</tr>`).join("")}</table>`;

// Nur-Text-Version aus den Bausteinen ableiten (für Postfächer ohne HTML)
export const plain = (...parts) => parts.filter(Boolean).map((p) => String(p).replace(/<br\s*\/?>/g, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&rarr;/g, "→").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim()).join("\n\n");

export async function sendMail({ to, subject, html, text, reply_to }) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM_ADDRESS, to: [to], subject, html, text, ...(reply_to ? { reply_to } : {}) }),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`);
  return r.json();
}
