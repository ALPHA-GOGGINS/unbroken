// Kennzahlen für die Regel-Engine (siehe content/v4/04_regeln/benoetigte_tracking_daten.md).
// Reine Funktionen, laufen im Browser und im Cron-Job.
//
// sessions: [{ datum, vorlage, abgeschlossen, saetze_geplant, saetze_erledigt,
//              uebungen: [{ nr, slot, uebung_id, basis, rolle, wdh, saetze: [{ done, wdh, kg }], feedback, stelle }] }]
// basis = Übung im Originalplan (bleibt gleich, wenn der flexible Plan tauscht oder die Stufe ändert).

import { addDays, diffDays, weekdayIdx, weekStart } from "./dates.js";
import { isWarmup, isWork } from "./bibliothek.js";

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
  // Leistung = Arbeitssätze. Aufwärm-, Drop- und Back-off-Sätze verfälschen den Vergleich sonst
  // (ein zusätzlicher Dropsatz wäre sonst schon eine "Steigerung").
  const ok = (s) => s && s.done && Number(s.wdh) > 0;
  let sets = (u.saetze || []).filter((s) => ok(s) && isWork(s));
  if (!sets.length) sets = (u.saetze || []).filter((s) => ok(s) && !isWarmup(s));
  if (!sets.length) return null;
  return { kg: Math.max(0, ...sets.map((s) => Number(s.kg) || 0)), reps: sets.reduce((a, s) => a + Number(s.wdh), 0) };
}
const exKey = (u) => u.uebung_id || `${u.slot}_${u.nr}`;

// "8-10" -> [8, 10], "12" -> [12, 12]
export function parseWdh(w) {
  const s = String(w ?? "");
  const r = s.match(/(\d+)\s*[-–]\s*(\d+)/);
  if (r) return [Number(r[1]), Number(r[2])];
  const n = s.match(/\d+/);
  return n ? [Number(n[0]), Number(n[0])] : null;
}

// Wie oft in Folge zuletzt dasselbe Feedback für diese Übung kam (neueste Einheit zuerst).
function feedbackInFolge(sessions, uebungId, fb) {
  let n = 0;
  for (const s of [...sessions].sort((a, b) => (a.datum < b.datum ? 1 : -1))) {
    const u = (s.uebungen || []).find((x) => x.uebung_id === uebungId);
    if (!u || !u.feedback) continue;
    if (u.feedback !== fb) break;
    n++;
  }
  return n;
}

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

export const improvedEntry = (prev, cur) => improved(prev, cur);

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
  // Der Plan läuft als Reihenfolge (engine/folge.js): Eine verpasste Einheit kann an einem anderen Tag
  // erledigt werden. Gezählt werden deshalb erledigte Tage der Woche, höchstens so viele wie geplant.
  const erledigtTage = wkDays.filter((t) => t.erledigt).length;
  const erledigt = Math.min(geplant, erledigtTage);
  const geplantGesamt = timeline({ muster, sessions, from: wk, to: wkEnd }).filter((t) => t.geplant).length;
  m["woche.geplant"] = geplantGesamt;
  m["woche.erledigt"] = erledigt;
  m["woche.erledigt_anteil"] = geplant ? erledigt / geplant : 1;
  m["woche.abgeschlossen"] = wkEnd < today;
  // Offen = geplante Einheiten der Woche, die noch nicht erledigt sind (egal an welchem Tag)
  const erledigtWoche = timeline({ muster, sessions, from: wk < start ? start : wk, to: wkEnd }).filter((t) => t.erledigt).length;
  m["woche.offene_einheiten"] = Math.max(0, geplantGesamt - erledigtWoche);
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

  m.block_woche = ctx.deload ? "deload_woche" : ctx.blockWeek;
  m.profil = ctx.equipment;
  m.app_nicht_geoeffnet_tage = ctx.letzteOeffnung ? diffDays(today, ctx.letzteOeffnung.slice(0, 10)) : 0;

  // Übungen
  const hist = exerciseHistory(sessions);
  const stagn = Object.values(hist).map(exerciseMetrics).filter((x) => (x["uebung.einheiten_ohne_steigerung"] ?? 0) >= 3).length;
  m.anzahl_uebungen_stagnierend = stagn;

  // Anteil der Übungen, die in den letzten 14 Tagen besser geworden sind
  const c14 = addDays(today, -13);
  let mitDaten = 0, besser = 0;
  for (const e of Object.values(hist)) {
    const recent = e.filter((x) => x.datum >= c14);
    if (!recent.length) continue;
    const prev = e.filter((x) => x.datum < c14).pop() || recent[0];
    const last = recent[recent.length - 1];
    if (prev === last) continue;
    mitDaten++;
    if (improved(prev, last)) besser++;
  }
  if (mitDaten) m.anteil_uebungen_mit_progression_14t = besser / mitDaten;

  // Schmerzmeldungen der letzten 14 Tage (beim Feedback nur dieselbe Körperstelle)
  const pains = sessions.filter((s) => s.datum >= c14).flatMap((s) => s.uebungen || []).filter((u) => u.feedback === "schmerz");
  m.schmerzmeldungen_14t = pains.length;

  // Wochentag, der in den letzten 4 Wochen am häufigsten ausgefallen ist (nur wenn sonst trainiert wird)
  const from28 = [addDays(today, -28), start].sort().pop();
  if (from28 <= yesterday) {
    const t28 = timeline({ muster, sessions, from: from28, to: yesterday });
    const cnt = Array(7).fill(0);
    t28.forEach((t) => { if (t.geplant && !t.erledigt) cnt[weekdayIdx(t.datum)]++; });
    if (t28.filter((t) => t.erledigt).length >= 3) {
      const max = Math.max(...cnt);
      m.wochentag_verpasst_anzahl_4wochen = max;
      m._wochentag = cnt.indexOf(max);
    }
  }

  // Tage ohne eingetragene Wiederholungen oder Gewichte, obwohl abgehakt wird
  if (last && diffDays(today, last) <= 7) {
    const logged = sessions.filter((s) => (s.uebungen || []).some((u) => (u.saetze || []).some((x) => Number(x?.wdh) > 0 || Number(x?.kg) > 0)))
      .map((s) => s.datum).sort().pop();
    m.tage_ohne_leistungslog = diffDays(today, logged || start);
  }

  const exIndex = ctx.exIndex || {};
  const refOf = (u) => ({ nr: u.nr, slot: u.slot, uebung_id: u.uebung_id, basis: u.basis || u.uebung_id });

  if (event.session) {
    const s = event.session;
    m["einheit.saetze_anteil"] = s.saetze_geplant ? (s.saetze_erledigt || 0) / s.saetze_geplant : 1;
    const ue = (s.uebungen || []).map((u) => {
      const x = exerciseMetrics(hist[exKey(u)]);
      const ex = exIndex[u.basis || u.uebung_id];
      const r = parseWdh(u.wdh || ex?.wdh);
      // Für "alle Sätze oben" nur Arbeitssätze: Aufwärm-, Drop- und Back-off-Sätze bremsen die Steigerung nicht
      const sets = (u.saetze || []).filter(isWork);
      const done = sets.filter((z) => z?.done && Number(z.wdh) > 0);
      x._ref = refOf(u);
      if (r) {
        x["uebung.alle_saetze_oberes_ende"] = sets.length > 0 && done.length === sets.length && done.every((z) => Number(z.wdh) >= r[1]);
        x.unteres_ende = r[0];
        x.oberes_ende_plus_5 = r[1] + 5;
      }
      if (ex?.stufen?.length && !ex.getauscht) {
        x["uebung.hat_naechste_stufe"] = (ex.start_stufe || 1) < ex.stufen.length;
        if ((hist[exKey(u)] || []).length === 1 && done.length) x["uebung.erste_einheit_wdh"] = Math.round(done.reduce((a, z) => a + Number(z.wdh), 0) / done.length);
      } else if (ex) {
        x["uebung.ist_max_gewicht"] = false;
      }
      return x;
    });
    m["einheit.uebungen_mit_einbruch"] = ue.filter((x) => (x._letzter_einbruch ?? 0) >= 20).length;
    m._uebungen = ue;
  }

  // Feedback
  if (event.typ === "feedback_uebung") {
    const u = event.uebung || {};
    m._uebungen = [{
      "uebung.feedback": event.feedback,
      "uebung.feedback_zu_leicht_in_folge": u.uebung_id ? feedbackInFolge(sessions, u.uebung_id, "zu_leicht") : undefined,
      "uebung.feedback_zu_schwer_in_folge": u.uebung_id ? feedbackInFolge(sessions, u.uebung_id, "zu_schwer") : undefined,
      _ref: u.uebung_id ? refOf(u) : undefined,
      _stelle: event.stelle || null,
    }];
    if (event.stelle) m.schmerzmeldungen_14t = pains.filter((x) => x.stelle === event.stelle).length;
  }
  return m;
}
