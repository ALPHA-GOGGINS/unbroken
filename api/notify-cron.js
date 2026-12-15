// GET /api/notify-cron  (Vercel Cron, täglich, siehe vercel.json)
// 1) Montags: wöchentliche Mail mit neuen Mental-Modulen, Vorschlag und Wochenrückblick (ab Tier 2).
// 2) Täglich: eine Erinnerung, wenn Mein Bereich 5 Tage nicht geöffnet wurde (Regel R23, Tier 3, 14 Tage Ruhe danach).
// Nur für Personen, die die Mail in Mein Bereich eingeschaltet haben.
// Schutz: Vercel schickt "Authorization: Bearer <CRON_SECRET>". ?dry=1 zeigt nur, was verschickt würde.

import { createClient } from "@supabase/supabase-js";
import { addDays, diffDays, weekdayIdx, weekStart, dayNrOf } from "../src/engine/dates.js";
import { computeMetrics } from "../src/engine/metrics.js";
import { moduleStatus, weeklySuggestion } from "../src/engine/mental.js";
import { layout, para, label, sendMail, mdPlain } from "./_mail.js";

const tx = (v, l) => (v && typeof v === "object" ? v[l] ?? v.de ?? "" : v ?? "");
const berlinToday = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });

function weeklyMail({ l, userId, mods, status, metrics, sugg }) {
  const de = l === "de";
  const neu = status.filter((s) => s.neu && s.grund !== "sicherheit");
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

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ error: "unauthorized" });
  const dry = req.query?.dry === "1";
  const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  const today = berlinToday();
  const isMonday = weekdayIdx(today) === 0;
  const lastWeek = addDays(weekStart(today), -7);

  const [{ data: users, error }, { data: docs }] = await Promise.all([
    db.from("user_progress").select("*").eq("mail_woechentlich", true),
    db.from("content_docs").select("doc_id, daten").in("doc_id", ["mental_module", "textbausteine"]),
  ]);
  if (error) return res.status(500).json({ error: error.message });
  const mods = docs?.find((d) => d.doc_id === "mental_module")?.daten?.module || [];
  const bausteine = docs?.find((d) => d.doc_id === "textbausteine")?.daten?.bausteine || [];
  const report = [];

  for (const p of users || []) {
    try {
      const { data: profile } = await db.from("profiles").select("tier, is_admin, tone").eq("id", p.user_id).maybeSingle();
      const tier = profile?.tier || (profile?.is_admin ? 3 : 0);
      if (tier < 2) { report.push({ user: p.user_id, skip: "tier" }); continue; }
      const l = p.sprache === "en" ? "en" : "de";
      const log = p.mail_log || {};
      const wahl = p.plan_wahl || {};
      // Selbst gebauter Plan (sql/06) oder Vorlage
      const { data: planRow } = wahl.modus === "eigen" && p.eigener_plan ? { data: { daten: p.eigener_plan } }
        : await db.from("training_plans").select("daten")
          .eq("equipment", wahl.equipment || "gym").eq("level", wahl.level || "anfaenger").eq("tage", Number(wahl.tage) || 4).maybeSingle();
      const { data: sessions } = await db.from("training_sessions").select("*").eq("user_id", p.user_id).gte("datum", addDays(today, -60));
      const ctx = { start: p.start_datum, today, muster: planRow?.daten?.wochenmuster || [], sessions: sessions || [], mentalDone: p.mental_erledigt || [] };
      const { data: authUser } = await db.auth.admin.getUserById(p.user_id);
      const email = authUser?.user?.email;
      if (!email) { report.push({ user: p.user_id, skip: "email" }); continue; }
      const patch = {};

      if (isMonday && log.woche !== weekStart(today)) {
        const metrics = computeMetrics(ctx, { typ: "woche_endet", woche: lastWeek });
        const status = moduleStatus({ mods, dayNr: dayNrOf(p.start_datum, today), start: p.start_datum, today, events: p.module_freigeschaltet || {}, gelesen: p.module_gelesen || {} });
        const sugg = weeklySuggestion(status);
        const mail = weeklyMail({ l, userId: p.user_id, mods, status, metrics, sugg });
        if (!dry) {
          await sendMail({ to: email, subject: mail.subject, html: mail.html, text: mail.text });
          if (sugg) {
            await db.from("notifications").insert({
              user_id: p.user_id, art: "woche", modul_id: sugg.id,
              titel: { de: "Diese Woche für dich", en: "This week for you" },
              text: { de: `Vorschlag: „${tx(sugg.modul.anzeige?.titel, "de")}“.`, en: `Suggestion: "${tx(sugg.modul.anzeige?.titel, "en")}".` },
            });
          }
        }
        patch.woche = weekStart(today);
        report.push({ user: p.user_id, mail: "woche", subject: mail.subject });
      }

      const away = p.letzte_oeffnung ? diffDays(today, p.letzte_oeffnung.slice(0, 10)) : 0;
      if (!patch.woche && tier >= 3 && away >= 5 && (!log.r23 || diffDays(today, log.r23) >= 14)) {
        const b = bausteine.find((x) => x.baustein_id === "DH04");
        const v = b && (b[profile?.tone === "knallhart" ? "knallhart" : "standard"] || b.standard);
        if (v) {
          const de = l === "de";
          const heading = de ? "Dein Plan wartet." : "Your plan is waiting.";
          const html = layout({ lang: l, heading, blocks: [para(v[l])], cta: { href: "/plan", label: de ? "Weitermachen" : "Pick it back up" }, userId: p.user_id });
          if (!dry) await sendMail({ to: email, subject: heading, html, text: `${heading}\n\n${mdPlain(v[l])}` });
          patch.r23 = today;
          report.push({ user: p.user_id, mail: "erinnerung" });
        }
      }

      if (!dry && Object.keys(patch).length) {
        await db.from("user_progress").update({ mail_log: { ...log, ...patch } }).eq("user_id", p.user_id);
      }
    } catch (err) {
      console.error("notify-cron", p.user_id, err);
      report.push({ user: p.user_id, error: String(err.message || err) });
    }
  }
  return res.status(200).json({ today, dry, monday: isMonday, users: (users || []).length, report });
}
