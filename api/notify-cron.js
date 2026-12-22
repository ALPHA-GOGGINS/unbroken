// GET /api/notify-cron  (Vercel Cron, täglich, siehe vercel.json)
// 1) Montags: wöchentliche Mail mit neuen Mental-Modulen, Vorschlag und Wochenrückblick (ab Tier 2).
//    Ging die Montagsmail nicht raus (Cron ausgefallen, Mail-Dienst-Fehler), wird sie bis Mittwoch nachgeholt.
// 2) Täglich: eine Erinnerung, wenn Mein Bereich 5 Tage nicht geöffnet wurde (Regel R23, Tier 3, 14 Tage Ruhe danach).
// Nur für Personen, die die Mail in Mein Bereich eingeschaltet haben.
// Schutz: Vercel schickt "Authorization: Bearer <CRON_SECRET>". ?dry=1 zeigt nur, was verschickt würde.
// ?test=1 mit Supabase-Login eines Admins: Wochenmail sofort an die eigene Adresse (Knopf im Konto).
// Fehler landen in den Vercel-Logs (Functions → notify-cron).

import { createClient } from "@supabase/supabase-js";
import { addDays, diffDays, weekdayIdx, weekStart, dayNrOf } from "../src/engine/dates.js";
import { computeMetrics } from "../src/engine/metrics.js";
import { moduleStatus, weeklySuggestion } from "../src/engine/mental.js";
import { layout, para, label, stats, card, plain, sendMail, mdPlain, SITE, motto, mottoPlain } from "./_mail.js";
import { buildEmail as waitlistMail } from "./send-confirmation.js";
import { buildFeedbackMail } from "./send-feedback.js";
export { weeklyMail, reminderMail }; // für scripts/mail-preview.mjs

const tx = (v, l) => (v && typeof v === "object" ? v[l] ?? v.de ?? "" : v ?? "");
const berlinToday = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });

const fmtDay = (iso, l) => new Date(`${iso}T12:00:00Z`).toLocaleDateString(l === "de" ? "de-DE" : "en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

function weeklyMail({ l, userId, mods, status, metrics, sugg, week, mottoText }) {
  const de = l === "de";
  const neu = status.filter((s) => s.neu && s.id !== sugg?.id);
  const done = Number(metrics["woche.erledigt"]) || 0;
  const plan = Number(metrics["woche.geplant"]) || 0;
  const streak = Number(metrics.streak_tage) || 0;
  const offen = Math.max(0, plan - done);
  const blocks = [];
  blocks.push(para(offen === 0
    ? (de ? "Plan erfüllt. Diese Woche dasselbe." : "Plan done. Same again this week.")
    : (de ? (offen === 1 ? "1 Einheit ist offen geblieben. Sie rückt nach, diese Woche holst du sie dir." : `${offen} Einheiten sind offen geblieben. Sie rücken nach, diese Woche holst du sie dir.`)
      : (offen === 1 ? "1 session left open. It moves up, this week you take it." : `${offen} sessions left open. They move up, this week you take them.`))));
  blocks.push(stats([
    { caption: de ? "Einheiten" : "Sessions", value: `${done}/${plan}`, bar: plan ? done / plan : 0 },
    { caption: de ? "Serie" : "Streak", value: String(streak), unit: de ? (streak === 1 ? "Tag" : "Tage") : (streak === 1 ? "day" : "days") },
  ]));
  const mottoHtml = motto({ text: mottoText, lang: l });
  blocks.push(mottoHtml);
  if (sugg) {
    blocks.push(label(de ? "Dein Vorschlag" : "Your pick"));
    blocks.push(card({
      accent: true, badge: de ? "Mental Modul" : "Mental module",
      title: tx(sugg.modul.anzeige?.titel, l), sub: tx(sugg.modul.anzeige?.untertitel, l),
      meta: sugg.modul.lesezeit_min ? `${tx(sugg.modul.lesezeit_min, l)} ${de ? "Min lesen" : "min read"}` : "",
    }));
  }
  if (neu.length) {
    blocks.push(label(de ? "Neu freigeschaltet" : "Newly unlocked"));
    neu.forEach((s) => blocks.push(card({ badge: de ? "Neu" : "New", title: tx(s.modul.anzeige?.titel, l), sub: tx(s.modul.anzeige?.untertitel, l) })));
  }
  const heading = de ? "Deine Woche." : "Your week.";
  const subject = sugg
    ? (de ? `Diese Woche: ${tx(sugg.modul.anzeige?.titel, l)}` : `This week: ${tx(sugg.modul.anzeige?.titel, l)}`)
    : (de ? "Dein Wochenrückblick" : "Your weekly review");
  const range = week ? `${fmtDay(week, l)} – ${fmtDay(addDays(week, 6), l)}` : "";
  const preheader = de ? `${done} von ${plan} Einheiten, Serie ${streak} ${streak === 1 ? "Tag" : "Tage"}.` : `${done} of ${plan} sessions, streak ${streak} ${streak === 1 ? "day" : "days"}.`;
  const cta = { href: "/plan", label: de ? "Mein Bereich öffnen" : "Open My Area" };
  const html = layout({ lang: l, heading, eyebrow: range, tag: de ? "Wochenrückblick" : "Weekly review", preheader, blocks, cta, userId });
  const text = plain(heading, range, ...blocks.filter((b) => b !== mottoHtml), mottoPlain({ text: mottoText, lang: l }), `${cta.label}: ${SITE}${cta.href}`);
  return { subject, html, text, mods: mods.length };
}

// Erinnerung nach 5 Tagen ohne Öffnen (Text aus dem Textbaustein)
function reminderMail({ l, userId, body, away, mottoText }) {
  const de = l === "de";
  const heading = de ? "Dein Plan wartet." : "Your plan is waiting.";
  const cta = { href: "/plan", label: de ? "Weitermachen" : "Pick it back up" };
  const blocks = [para(body), stats([{ caption: de ? "Seit dem letzten Besuch" : "Since your last visit", value: String(away), unit: de ? "Tage" : "days" }]), motto({ text: mottoText, lang: l })];
  const html = layout({ lang: l, heading, eyebrow: de ? "Erinnerung" : "Reminder", tag: de ? "Mein Bereich" : "My Area", preheader: mdPlain(body), blocks, cta, userId });
  return { subject: heading, html, text: plain(heading, mdPlain(body), mottoPlain({ text: mottoText, lang: l }), `${cta.label}: ${SITE}${cta.href}`) };
}

// Montag verpasst (Cron ausgefallen, Resend-Fehler)? Bis Mittwoch nachholen, solange die Mail dieser Woche fehlt.
const NACHHOLEN_BIS = 2; // 0 = Montag, 2 = Mittwoch

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.authorization || "";
  const missing = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "RESEND_API_KEY"].filter((k) => !process.env[k]);
  // Testmail: eingeloggter Admin schickt sich die Wochenmail selbst (Knopf im Konto). Geht nur an die eigene Adresse.
  const test = req.query?.test === "1";
  if (test) {
    if (missing.length) return res.status(500).json({ error: "env", missing });
    return testMail(req, res, auth.replace(/^Bearer\s+/i, ""));
  }
  if (!secret) {
    console.error("notify-cron: CRON_SECRET fehlt in Vercel, es wird keine Mail verschickt");
    return res.status(401).json({ error: "unauthorized" });
  }
  if (auth !== `Bearer ${secret}`) {
    console.error("notify-cron: Aufruf ohne passendes CRON_SECRET abgelehnt");
    return res.status(401).json({ error: "unauthorized" });
  }
  if (missing.length) {
    console.error("notify-cron: Vercel-Umgebungsvariablen fehlen:", missing.join(", "));
    return res.status(500).json({ error: "env", missing });
  }
  const dry = req.query?.dry === "1";
  const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  const today = berlinToday();
  const isMonday = weekdayIdx(today) === 0;

  const [{ data: users, error }, { data: docs, error: docErr }] = await Promise.all([
    db.from("user_progress").select("*").eq("mail_woechentlich", true),
    db.from("content_docs").select("doc_id, daten").in("doc_id", ["mental_module", "textbausteine"]),
  ]);
  if (error || docErr) {
    console.error("notify-cron: Supabase", (error || docErr).message);
    return res.status(500).json({ error: (error || docErr).message });
  }
  const mods = docs?.find((d) => d.doc_id === "mental_module")?.daten?.module || [];
  const bausteine = docs?.find((d) => d.doc_id === "textbausteine")?.daten?.bausteine || [];
  const report = [];

  for (const p of users || []) report.push(await processUser({ db, p, today, mods, bausteine, dry }));
  const fails = report.filter((r) => r.error);
  console.log(`notify-cron ${today}: ${(users || []).length} mit Wochenmail an, ${report.filter((r) => r.mail).length} verschickt, ${fails.length} Fehler`);
  fails.forEach((r) => console.error("notify-cron Fehler", r.user, r.error));
  return res.status(200).json({ today, dry, monday: isMonday, users: (users || []).length, report });
}

// Eine Person: Wochenmail (Montag, bis Mittwoch nachholen) und Erinnerung nach 5 Tagen Pause.
// force: Testmail, unabhängig von Wochentag, Schalter und bisherigem Versand; schreibt kein mail_log.
async function processUser({ db, p, today, mods, bausteine, dry = false, force = false, lang, mottoText }) {
  try {
    const { data: profile, error: profErr } = await db.from("profiles").select("tier, is_admin, tone").eq("id", p.user_id).maybeSingle();
    if (profErr) throw new Error(`profiles: ${profErr.message}`);
    // Wie in der App (MeinBereich sessionTier): Admin ohne Tier zählt als 3
    const tier = profile?.tier || (profile?.is_admin ? 3 : 0);
    if (tier < 2 && !force) return { user: p.user_id, skip: "tier" };
    const l = lang || (p.sprache === "en" ? "en" : "de");
    const log = p.mail_log || {};
    const mot = mottoText !== undefined ? mottoText : p.konto?.motto || "";
    const wahl = p.plan_wahl || {};
    const { data: planRow } = wahl.modus === "eigen" && p.eigener_plan ? { data: { daten: p.eigener_plan } }
      : await db.from("training_plans").select("daten")
        .eq("equipment", wahl.equipment || "gym").eq("level", wahl.level || "anfaenger").eq("tage", Number(wahl.tage) || 4).maybeSingle();
    const { data: sessions } = await db.from("training_sessions").select("*").eq("user_id", p.user_id).gte("datum", addDays(today, -60));
    const ctx = { start: p.start_datum, today, muster: planRow?.daten?.wochenmuster || [], sessions: sessions || [], mentalDone: p.mental_erledigt || [] };
    const { data: authUser, error: authErr } = await db.auth.admin.getUserById(p.user_id);
    if (authErr) throw new Error(`auth: ${authErr.message}`);
    const email = authUser?.user?.email;
    if (!email) return { user: p.user_id, skip: "email" };
    const patch = {};
    const out = { user: p.user_id };

    const week = weekStart(today);
    if (force || (weekdayIdx(today) <= NACHHOLEN_BIS && log.woche !== week)) {
      const metrics = computeMetrics(ctx, { typ: "woche_endet", woche: addDays(week, -7) });
      const status = moduleStatus({ mods, dayNr: dayNrOf(p.start_datum, today), start: p.start_datum, today, events: p.module_freigeschaltet || {}, gelesen: p.module_gelesen || {} });
      const sugg = weeklySuggestion(status);
      const mail = weeklyMail({ l, userId: p.user_id, mods, status, metrics, sugg, week: addDays(week, -7), mottoText: mot });
      if (!dry) {
        await sendMail({ to: email, subject: mail.subject, html: mail.html, text: mail.text });
        if (sugg && !force) {
          const { error: nErr } = await db.from("notifications").insert({
            user_id: p.user_id, art: "woche", modul_id: sugg.id,
            titel: { de: "Diese Woche für dich", en: "This week for you" },
            text: { de: `Vorschlag: „${tx(sugg.modul.anzeige?.titel, "de")}“.`, en: `Suggestion: "${tx(sugg.modul.anzeige?.titel, "en")}".` },
          });
          if (nErr) console.error("notify-cron notifications", p.user_id, nErr.message);
        }
      }
      if (!force) patch.woche = week;
      out.mail = "woche";
      out.subject = mail.subject;
    }

    const away = p.letzte_oeffnung ? diffDays(today, p.letzte_oeffnung.slice(0, 10)) : 0;
    if (!force && !patch.woche && tier >= 3 && away >= 5 && (!log.r23 || diffDays(today, log.r23) >= 14)) {
      const b = bausteine.find((x) => x.baustein_id === "DH04");
      const v = b && (b[profile?.tone === "knallhart" ? "knallhart" : "standard"] || b.standard);
      if (v) {
        const mail = reminderMail({ l, userId: p.user_id, body: v[l], away, mottoText: mot });
        if (!dry) await sendMail({ to: email, subject: mail.subject, html: mail.html, text: mail.text });
        patch.r23 = today;
        out.mail = out.mail || "erinnerung";
      }
    }

    if (!dry && Object.keys(patch).length) {
      const { error: upErr } = await db.from("user_progress").update({ mail_log: { ...log, ...patch } }).eq("user_id", p.user_id);
      if (upErr) console.error("notify-cron mail_log", p.user_id, upErr.message);
    }
    return out;
  } catch (err) {
    console.error("notify-cron", p.user_id, err);
    return { user: p.user_id, error: String(err.message || err) };
  }
}

// GET /api/notify-cron?test=1&mail=<art>&lang=de|en mit "Authorization: Bearer <Supabase-Login-Token>": nur für Admins.
// Schickt eine Mail sofort an die eigene Adresse (nie an andere) und sagt, was fehlt oder was Resend antwortet.
// motto=mit|ohne (nur woche/erinnerung): Mail mit oder ohne Motto ansehen.
// Arten: woche (Wochenmail mit echten Daten), erinnerung (5 Tage Pause), warteliste (Bestätigung), kontakt (Weiterleitung).
// Neue Mail = neue Art hier + Knopf in src/MailTest.jsx (Regel in CLAUDE.md).
export const TEST_MAILS = ["woche", "erinnerung", "warteliste", "kontakt"];

async function testMail(req, res, token) {
  const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  const { data: who, error: whoErr } = await db.auth.getUser(token);
  if (whoErr || !who?.user) return res.status(401).json({ error: "unauthorized" });
  const uid = who.user.id;
  const to = who.user.email;
  const { data: prof } = await db.from("profiles").select("is_admin, tone").eq("id", uid).maybeSingle();
  if (!prof?.is_admin) return res.status(403).json({ error: "forbidden" });
  const art = TEST_MAILS.includes(req.query?.mail) ? req.query.mail : "woche";
  const qLang = req.query?.lang === "en" ? "en" : req.query?.lang === "de" ? "de" : null;
  const [{ data: p, error }, { data: docs }] = await Promise.all([
    db.from("user_progress").select("*").eq("user_id", uid).maybeSingle(),
    db.from("content_docs").select("doc_id, daten").in("doc_id", ["mental_module", "textbausteine"]),
  ]);
  const l = qLang || (p?.sprache === "en" ? "en" : "de");
  // motto=mit|ohne: beide Fälle ansehen. "mit" nimmt dein Motto, sonst ein Beispiel. Ohne Angabe: wie im Konto.
  const eigenes = p?.konto?.motto || "";
  const mottoText = req.query?.motto === "ohne" ? "" : req.query?.motto === "mit" ? (eigenes || (l === "de" ? "Kein Puder. Keine Ausreden." : "No sugarcoat. No excuses.")) : eigenes;

  if (art === "woche") {
    if (error || !p) return res.status(500).json({ error: error?.message || "user_progress" });
    const mods = docs?.find((d) => d.doc_id === "mental_module")?.daten?.module || [];
    const r = await processUser({ db, p, today: berlinToday(), mods, bausteine: [], force: true, lang: l, mottoText });
    return res.status(r.error ? 502 : 200).json({
      ok: !r.error && r.mail === "woche", art, error: r.error, to,
      schalter: !!p.mail_woechentlich, cronSecret: !!process.env.CRON_SECRET, mailLog: p.mail_log || {},
    });
  }

  let mail;
  if (art === "erinnerung") {
    const bausteine = docs?.find((d) => d.doc_id === "textbausteine")?.daten?.bausteine || [];
    const b = bausteine.find((x) => x.baustein_id === "DH04");
    const v = b && (b[prof?.tone === "knallhart" ? "knallhart" : "standard"] || b.standard);
    if (!v) return res.status(500).json({ error: "content" });
    const away = p?.letzte_oeffnung ? Math.max(5, diffDays(berlinToday(), p.letzte_oeffnung.slice(0, 10))) : 5;
    mail = reminderMail({ l, userId: uid, body: v[l], away, mottoText });
  } else if (art === "warteliste") {
    const { data: pos } = await db.rpc("waitlist_position", { p_email: to });
    mail = waitlistMail(l, typeof pos === "number" && pos > 0 ? pos : 128);
  } else {
    const text = l === "de" ? "Testnachricht aus dem Kontaktformular.\nSo sieht eine weitergeleitete Nachricht in deinem Postfach aus." : "Test message from the contact form.\nThis is how a forwarded message looks in your inbox.";
    const rows = [["Art", "Support"], ["Von", to], ["Sprache", l === "de" ? "Deutsch" : "Englisch"], ["Seite", "/kontakt"], ["Konto", uid]];
    mail = {
      subject: `[Test · Support] ${text.split("\n")[0]}`,
      html: buildFeedbackMail({ label: "Support", rows, text, mail: to }),
      text: `${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${text}`,
    };
  }
  try {
    await sendMail({ to, subject: art === "kontakt" ? mail.subject : `[Test] ${mail.subject}`, html: mail.html, text: mail.text });
    return res.status(200).json({ ok: true, art, to });
  } catch (err) {
    console.error("notify-cron test", art, err);
    return res.status(502).json({ ok: false, art, error: String(err.message || err), to });
  }
}
