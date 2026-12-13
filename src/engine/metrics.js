// Kennzahlen für die Regel-Engine (siehe content/v4/04_regeln/benoetigte_tracking_daten.md).
// Reine Funktionen, laufen im Browser und im Cron-Job.
//
// sessions: [{ datum, vorlage, abgeschlossen, saetze_geplant, saetze_erledigt,
//              uebungen: [{ nr, slot, uebung_id, saetze: [{ done, wdh, kg }], feedback, stelle }] }]

import { addDays, diffDays, weekdayIdx, weekStart } from "./dates.js";

const plannedOn = (muster, iso) => muster?.[weekdayIdx(iso)]?.vorlage || null;

export function doneDates(sessions) {
  return new Set(sessions.filter((s) => s.abgeschlossen).map((s) => s.datum));
}

// Tage zwischen from und to (inklusive) mit Plan- und Erledigt-Status.
export function timeline({ muster, sessions, from, to }) {
  const done = doneDates(sessions);
  const out = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push({ datum: d, geplant: plannedOn(muster, d), erledigt: done.has(d) });
  return out;
}

function perfOf(u) {
  const sets = (u.saetze || []).filter((s) => s && s.done && Number(s.wdh) > 0);
  if (!sets.length) return null;
  return { kg: Math.max(0, ...sets.map((s) => Number(s.kg) || 0)), reps: sets.reduce((a, s) => a + Number(s.wdh), 0) };
}
const exKey = (u) => u.uebung_id || `${u.slot}_${u.nr}`;

// Leistungsverlauf je Übung aus abgeschlossenen Einheiten, älteste zuerst.
export function exerciseHistory(sessions) {
  const hist = {};
  [...sessions].filter((s) => s.abgeschlossen).sort((a, b) => (a.datum < b.datum ? -1 : 1)).forEach((s) => {
    (s.uebungen || []).forEach((u) => {
      const p = perfOf(u);
      if (!p) return;
      (hist[exKey(u)] ||= []).push({ datum: s.datum, ...p });
    });
  });
  return hist;
}
const improved = (prev, cur) => cur.kg > prev.kg || (cur.kg === prev.kg && cur.reps > prev.reps);
const dropPct = (prev, cur) => (cur.kg === prev.kg && prev.reps > 0 ? ((prev.reps - cur.reps) / prev.reps) * 100 : null);

export function exerciseMetrics(entries = []) {
  let ohne = 0;
  for (let i = entries.length - 1; i > 0 && !improved(entries[i - 1], entries[i]); i--) ohne++;
  const n = entries.length;
  const d2 = n >= 2 ? dropPct(entries[n - 2], entries[n - 1]) : null;
  const d1 = n >= 3 ? dropPct(entries[n - 3], entries[n - 2]) : null;
  return {
    "uebung.einheiten_ohne_steigerung": n >= 2 ? ohne : undefined,
    "uebung.wdh_einbruch_prozent_in_folge": d1 != null && d2 != null ? Math.min(d1, d2) : undefined,
    _letzter_einbruch: d2,
  };
}

// ctx: { start, today, muster, sessions, mentalDone: string[], equipment, blockWeek, letzteOeffnung }
// event: { typ, datum, woche, session, uebung, feedback, stelle }
export function computeMetrics(ctx, event = {}) {
  const { start, today, muster = [], sessions = [], mentalDone = [] } = ctx;
  const m = {};
  const done = doneDates(sessions);
  const yesterday = addDays(today, -1);
  const past = start <= yesterday ? timeline({ muster, sessions, from: start, to: yesterday }) : [];

  // Letzte Einheit, Pause
  const doneSorted = [...done].sort();
  const before = doneSorted.filter((d) => d < today);
  const last = before[before.length - 1];
  m.tage_seit_letzter_einheit = last ? diffDays(today, last) : diffDays(today, start);
  if (event.typ === "einheit_abgeschlossen") {
    const prev = doneSorted.filter((d) => d < event.datum).pop();
    m.letzte_pause_tage = prev ? diffDays(event.datum, prev) : 0;
  }

  // Verpasste Einheiten in Folge (rückwärts ab gestern)
  let verpasst = 0;
  for (let i = past.length - 1; i >= 0; i--) {
    const t = past[i];
    if (t.erledigt) break;
    if (t.geplant) verpasst++;
  }
  m.einheiten_verpasst_in_folge = verpasst;

  // Streak: Plantage ohne Ausfall, Ruhetage zählen mit, heute nur wenn erledigt
  let streak = done.has(today) ? 1 : 0;
  for (let i = past.length - 1; i >= 0; i--) {
    const t = past[i];
    if (t.geplant && !t.erledigt) break;
    streak++;
  }
  m.streak_tage = streak;

  // Mental-Aufgaben in Folge offen (bis gestern)
  const md = new Set(mentalDone);
  let mo = 0;
  for (let d = yesterday; d >= start && !md.has(d); d = addDays(d, -1)) mo++;
  m.mental_offen_in_folge = mo;

  // Woche (bei woche_endet die beendete Woche, sonst die laufende)
  const wk = event.woche || weekStart(today);
  const wkEnd = addDays(wk, 6);
  const wkDays = timeline({ muster, sessions, from: wk < start ? start : wk, to: wkEnd < today ? wkEnd : today });
  const geplant = wkDays.filter((t) => t.geplant).length;
  const erledigt = wkDays.filter((t) => t.geplant && t.erledigt).length;
  const geplantGesamt = timeline({ muster, sessions, from: wk, to: wkEnd }).filter((t) => t.geplant).length;
  m["woche.geplant"] = geplantGesamt;
  m["woche.erledigt"] = erledigt;
  m["woche.erledigt_anteil"] = geplant ? erledigt / geplant : 1;
  m["woche.abgeschlossen"] = wkEnd < today;
  m["woche.offene_einheiten"] = timeline({ muster, sessions, from: today, to: wkEnd }).filter((t) => t.geplant && !t.erledigt).length;
  m["woche.tag_index"] = weekdayIdx(today) + 1;

  // Challenge (40 Tage ab Start)
  const cTag = diffDays(today, start) + 1;
  m["challenge.aktiv"] = cTag >= 1 && cTag <= 41;
  m["challenge.tag"] = cTag;
  if (event.typ === "tag_endet" && event.datum) {
    const t = timeline({ muster, sessions, from: event.datum, to: event.datum })[0];
    m["challenge.aktiv"] = diffDays(event.datum, start) + 1 <= 40;
    m["challenge.tag_offen_am_tagesende"] = !!(t.geplant && !t.erledigt);
  }

  m.block_woche = ctx.blockWeek;
  m.profil = ctx.equipment;
  m.app_nicht_geoeffnet_tage = ctx.letzteOeffnung ? diffDays(today, ctx.letzteOeffnung.slice(0, 10)) : 0;

  // Übungen
  const hist = exerciseHistory(sessions);
  const stagn = Object.values(hist).map(exerciseMetrics).filter((x) => (x["uebung.einheiten_ohne_steigerung"] ?? 0) >= 3).length;
  m.anzahl_uebungen_stagnierend = stagn;

  if (event.session) {
    const s = event.session;
    m["einheit.saetze_anteil"] = s.saetze_geplant ? (s.saetze_erledigt || 0) / s.saetze_geplant : 1;
    const ue = (s.uebungen || []).map((u) => exerciseMetrics(hist[exKey(u)]));
    m["einheit.uebungen_mit_einbruch"] = ue.filter((x) => (x._letzter_einbruch ?? 0) >= 20).length;
    m._uebungen = ue;
  }

  // Feedback
  if (event.typ === "feedback_uebung") {
    m._uebungen = [{ "uebung.feedback": event.feedback }];
    const cutoff = addDays(today, -13);
    m.schmerzmeldungen_14t = sessions.filter((s) => s.datum >= cutoff)
      .flatMap((s) => s.uebungen || []).filter((u) => u.feedback === "schmerz" && (!event.stelle || u.stelle === event.stelle)).length;
  }
  return m;
}
