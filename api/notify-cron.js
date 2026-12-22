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
import { layout, para, label, sendMail, mdPlain } from "./_mail.js";

const tx = (v, l) => (v && typeof v === "object" ? v[l] ?? v.de ?? "" : v ?? "");
const berlinToday = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });

function weeklyMail({ l, userId, mods, status, metrics, sugg }) {
  const de = l === "de";
  const neu = status.filter((s) => s.neu);
  const blocks = [];
  blocks.push(para(de
    ? `Letzte Woche: ${metrics["woche.erledigt"]} von ${metrics["woche.geplant"]} Einheiten. Streak: ${metrics.streak_tage} Tage.`
    : `Last week: ${metrics["woche.erledigt"]} of ${metrics["woche.geplant"]} sessions. Streak: ${metrics.streak_tage} days.`));
  if (neu.length) {
    blocks.push(label(de ? "Neu diese Woche" : "New this week"));
    neu.forEach((s) => blocks.push(para(`${tx(s.modul.anzeige?.titel, l)}. ${tx(s.modul.anzeige?.untertitel, l)}`)));
  }
  if (sugg) {
    blocks.push(label(de ? "Dein Vorschlag" : "Your suggestion"));
    blocks.push(para(`${tx(sugg.modul.anzeige?.titel, l)} · ${tx(sugg.modul.lesezeit_min, l)} ${de ? "Min lesen" : "min read"}`));
  }
  const heading = de ? "Deine Woche." : "Your week.";
  const subject = sugg
    ? (de ? `Diese Woche: ${tx(sugg.modul.anzeige?.titel, l)}` : `This week: ${tx(sugg.modul.anzeige?.titel, l)}`)
    : (de ? "Dein Wochenrückblick" : "Your weekly review");
  const html = layout({ lang: l, heading, blocks, cta: { href: "/plan", label: de ? "Mein Bereich öffnen" : "Open My Area" }, userId });
  const text = [heading, ...blocks.map((b) => b.replace(/<[^>]+>/g, ""))].join("\n\n");
  return { subject, html, text, mods: mods.length };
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
async function processUser({ db, p, today, mods, bausteine, dry = false, force = false }) {
  try {
    const { data: profile, error: profErr } = await db.from("profiles").select("tier, is_admin, tone").eq("id", p.user_id).maybeSingle();
    if (profErr) throw new Error(`profiles: ${profErr.message}`);
    // Wie in der App (MeinBereich sessionTier): Admin ohne Tier zählt als 3
    const tier = profile?.tier || (profile?.is_admin ? 3 : 0);
    if (tier < 2 && !force) return { user: p.user_id, skip: "tier" };
    const l = p.sprache === "en" ? "en" : "de";
    const log = p.mail_log || {};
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
      const mail = weeklyMail({ l, userId: p.user_id, mods, status, metrics, sugg });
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
        const de = l === "de";
        const heading = de ? "Dein Plan wartet." : "Your plan is waiting.";
        const html = layout({ lang: l, heading, blocks: [para(v[l])], cta: { href: "/plan", label: de ? "Weitermachen" : "Pick it back up" }, userId: p.user_id });
        if (!dry) await sendMail({ to: email, subject: heading, html, text: `${heading}\n\n${mdPlain(v[l])}` });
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

// GET /api/notify-cron?test=1 mit "Authorization: Bearer <Supabase-Login-Token>": nur für Admins,
// schickt die Wochenmail sofort an die eigene Adresse und sagt, was fehlt oder was Resend antwortet.
async function testMail(req, res, token) {
  const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  const { data: who, error: whoErr } = await db.auth.getUser(token);
  if (whoErr || !who?.user) return res.status(401).json({ error: "unauthorized" });
  const uid = who.user.id;
  const { data: prof } = await db.from("profiles").select("is_admin").eq("id", uid).maybeSingle();
  if (!prof?.is_admin) return res.status(403).json({ error: "forbidden" });
  const [{ data: p, error }, { data: docs }] = await Promise.all([
    db.from("user_progress").select("*").eq("user_id", uid).maybeSingle(),
    db.from("content_docs").select("doc_id, daten").in("doc_id", ["mental_module", "textbausteine"]),
  ]);
  if (error || !p) return res.status(500).json({ error: error?.message || "user_progress" });
  const mods = docs?.find((d) => d.doc_id === "mental_module")?.daten?.module || [];
  const r = await processUser({ db, p, today: berlinToday(), mods, bausteine: [], force: true });
  return res.status(r.error ? 502 : 200).json({
    ok: !r.error && r.mail === "woche", error: r.error, to: who.user.email,
    schalter: !!p.mail_woechentlich, cronSecret: !!process.env.CRON_SECRET, mailLog: p.mail_log || {},
  });
}
