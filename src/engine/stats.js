// Kennzahlen für das Fortschritts-Dashboard in "Mein Bereich".
// Reine Funktionen auf Basis der geloggten Einheiten (training_sessions), keine eigene Tabelle.
// Gezählt werden nur abgeschlossene Einheiten und davon nur erledigte Sätze.

import { addDays, diffDays, weekStart } from "./dates.js";
import { timeline } from "./metrics.js";
import { UEBUNGEN } from "./uebungsnamen.js";
import { countsSet } from "./bibliothek.js";

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
// Aufwärmsätze zählen nicht für Sätze, Volumen und Rekorde.
const doneSets = (u) => (u.saetze || []).filter((s) => s && s.done && countsSet(s));
const unitOf = (u) => UEBUNGEN[u.uebung_id]?.[2] || "wdh";

// Summen einer Einheit: Sätze, Wiederholungen (nur Wdh-Übungen), Volumen (kg × Wdh).
export function sessionTotals(s) {
  let saetze = 0, wdh = 0, volumen = 0;
  (s.uebungen || []).forEach((u) => {
    const sets = doneSets(u);
    saetze += sets.length;
    if (unitOf(u) !== "wdh") return;
    sets.forEach((x) => { wdh += num(x.wdh); volumen += num(x.wdh) * num(x.kg); });
  });
  return { saetze, wdh, volumen };
}

const finished = (sessions) => sessions.filter((s) => s.abgeschlossen);

function sumRange(sessions, from, to) {
  const out = { einheiten: 0, saetze: 0, wdh: 0, volumen: 0 };
  finished(sessions).forEach((s) => {
    if (s.datum < from || s.datum > to) return;
    const t = sessionTotals(s);
    out.einheiten++; out.saetze += t.saetze; out.wdh += t.wdh; out.volumen += t.volumen;
  });
  return out;
}

// Geplante Einheiten im Zeitraum, frühestens ab Startdatum.
function plannedIn(muster, start, from, to) {
  const f = from < start ? start : from;
  if (f > to) return 0;
  return timeline({ muster, sessions: [], from: f, to }).filter((t) => t.geplant).length;
}

const monthStart = (iso) => `${iso.slice(0, 7)}-01`;
const monthEnd = (iso) => addDays(monthStart(addMonths(iso, 1)), -1);
function addMonths(iso, n) {
  const [y, m] = iso.split("-").map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}

// Zeitraum "woche" oder "monat": aktueller Wert, Vorperiode und Verlauf für das Diagramm.
export function periodStats({ sessions, muster, start, today, period, count }) {
  const isWeek = period === "woche";
  const n = count || (isWeek ? 8 : 6);
  const curFrom = isWeek ? weekStart(today) : monthStart(today);
  const bucket = (i) => {
    const from = isWeek ? addDays(curFrom, -7 * i) : addMonths(curFrom, -i);
    const to = isWeek ? addDays(from, 6) : monthEnd(from);
    const sum = sumRange(sessions, from, to);
    return { from, to, ...sum, geplant: plannedIn(muster, start, from, to), laufend: i === 0 };
  };
  const series = Array.from({ length: n }, (_, i) => bucket(n - 1 - i));
  const cur = series[series.length - 1];
  // Vorperiode nur bis zum selben Tag vergleichen, damit eine halbe Woche nicht schlecht aussieht
  const prevFrom = isWeek ? addDays(curFrom, -7) : addMonths(curFrom, -1);
  const elapsed = diffDays(today, curFrom);
  const prevTo = isWeek ? addDays(prevFrom, elapsed) : (() => { const e = addDays(prevFrom, elapsed); const end = monthEnd(prevFrom); return e > end ? end : e; })();
  const prev = sumRange(sessions, prevFrom, prevTo);
  const geplantBisHeute = plannedIn(muster, start, curFrom, today);
  return { series, cur, prev, geplantBisHeute, hasHistory: finished(sessions).some((s) => s.datum < curFrom) };
}

// Persönliche Rekorde je Übung (nur Wiederholungsübungen).
// Ein Rekord zählt erst, wenn er einen früheren Wert schlägt; die erste Einheit setzt nur den Startwert.
export function personalRecords(sessions) {
  const best = {};
  const events = [];
  [...finished(sessions)].sort((a, b) => (a.datum < b.datum ? -1 : 1)).forEach((s) => {
    (s.uebungen || []).forEach((u) => {
      if (!u.uebung_id || unitOf(u) !== "wdh") return;
      const sets = doneSets(u).filter((x) => num(x.wdh) > 0);
      if (!sets.length) return;
      const top = sets.reduce((a, x) => (num(x.kg) > num(a.kg) || (num(x.kg) === num(a.kg) && num(x.wdh) > num(a.wdh)) ? x : a));
      const maxReps = Math.max(...sets.map((x) => num(x.wdh)));
      const kg = num(top.kg);
      const b = best[u.uebung_id];
      if (!b) {
        best[u.uebung_id] = { id: u.uebung_id, kg, kgWdh: num(top.wdh), kgDatum: s.datum, wdh: maxReps, wdhDatum: s.datum, start: { kg, wdh: maxReps, datum: s.datum }, rekorde: 0 };
        return;
      }
      if (kg > b.kg) {
        events.push({ id: u.uebung_id, art: "kg", datum: s.datum, alt: b.kg, neu: kg, wdh: num(top.wdh) });
        Object.assign(b, { kg, kgWdh: num(top.wdh), kgDatum: s.datum }); b.rekorde++;
      } else if (kg === b.kg && kg > 0 && num(top.wdh) > b.kgWdh) {
        events.push({ id: u.uebung_id, art: "kgwdh", datum: s.datum, alt: b.kgWdh, neu: num(top.wdh), kg });
        Object.assign(b, { kgWdh: num(top.wdh), kgDatum: s.datum }); b.rekorde++;
      }
      if (maxReps > b.wdh) {
        if (kg === 0) { events.push({ id: u.uebung_id, art: "wdh", datum: s.datum, alt: b.wdh, neu: maxReps }); b.rekorde++; }
        Object.assign(b, { wdh: maxReps, wdhDatum: s.datum });
      }
    });
  });
  const lastEvent = {};
  events.forEach((e) => { lastEvent[e.id] = e.datum; });
  const list = Object.values(best).map((b) => ({ ...b, zuletzt: lastEvent[b.id] || b.start.datum }));
  return { list: list.sort((a, b) => (a.zuletzt < b.zuletzt ? 1 : a.zuletzt > b.zuletzt ? -1 : b.rekorde - a.rekorde)), events: events.reverse() };
}

// Serien über die ganze Zeit: aktuelle und längste, mit Datum, an dem eine Länge erreicht wurde.
// Beginnt mit einer erledigten Einheit, Ruhetage zählen mit, ein verpasster Plantag bricht die Serie,
// heute bricht sie noch nicht.
export function streaks({ sessions, muster, start, today }) {
  if (start > today) return { aktuell: 0, laengste: 0, erreicht: {} };
  const days = timeline({ muster, sessions, from: start, to: today });
  let cur = 0, best = 0;
  const erreicht = {};
  days.forEach((t) => {
    if (t.datum === today && t.geplant && !t.erledigt) return;
    if (t.geplant && !t.erledigt) { cur = 0; return; }
    if (!cur && !t.erledigt) return; // Serie beginnt mit der ersten erledigten Einheit
    cur++;
    if (cur > best) { best = cur; erreicht[best] = t.datum; }
  });
  return { aktuell: cur, laengste: best, erreicht };
}

// Wochen, in denen jede geplante Einheit erledigt wurde (nur beendete Wochen ab Startwoche).
function perfectWeeks({ sessions, muster, start, today }) {
  const out = [];
  for (let wk = weekStart(start); addDays(wk, 6) < today; wk = addDays(wk, 7)) {
    const days = timeline({ muster, sessions, from: wk < start ? start : wk, to: addDays(wk, 6) });
    // Eine verpasste Einheit, die an einem anderen Tag der Woche erledigt wurde, zählt mit (engine/folge.js)
    const geplant = days.filter((t) => t.geplant).length;
    if (geplant && days.filter((t) => t.erledigt).length >= geplant) out.push(addDays(wk, 6));
  }
  return out;
}

// Laufende Summen, um das Datum eines Meilensteins zu finden.
function cumulative(sessions) {
  let e = 0, sa = 0, v = 0;
  return [...finished(sessions)].sort((a, b) => (a.datum < b.datum ? -1 : 1)).map((s) => {
    const t = sessionTotals(s);
    e++; sa += t.saetze; v += t.volumen;
    return { datum: s.datum, einheiten: e, saetze: sa, volumen: v };
  });
}

// Meilensteine: erreichte mit Datum, offene mit Fortschritt.
export function milestones({ sessions, muster, start, today, withKg }) {
  const cum = cumulative(sessions);
  const last = cum[cum.length - 1] || { einheiten: 0, saetze: 0, volumen: 0 };
  const st = streaks({ sessions, muster, start, today });
  const pw = perfectWeeks({ sessions, muster, start, today });
  const pr = personalRecords(sessions).events.slice().reverse();
  const at = (key, target) => cum.find((c) => c[key] >= target)?.datum || null;
  const defs = [
    { id: "erste_einheit", gruppe: "einheiten", ziel: 1, wert: last.einheiten, datum: at("einheiten", 1) },
    ...[10, 25, 50, 100].map((z) => ({ id: `einheiten_${z}`, gruppe: "einheiten", ziel: z, wert: last.einheiten, datum: at("einheiten", z) })),
    ...[7, 14, 40].map((z) => ({ id: `serie_${z}`, gruppe: "serie", ziel: z, wert: st.laengste, datum: st.erreicht[z] || null })),
    { id: "perfekte_woche", gruppe: "woche", ziel: 1, wert: pw.length, datum: pw[0] || null },
    { id: "perfekte_wochen_4", gruppe: "woche", ziel: 4, wert: pw.length, datum: pw[3] || null },
    { id: "erster_rekord", gruppe: "rekord", ziel: 1, wert: pr.length, datum: pr[0]?.datum || null },
    { id: "rekorde_10", gruppe: "rekord", ziel: 10, wert: pr.length, datum: pr[9]?.datum || null },
    ...[250, 1000].map((z) => ({ id: `saetze_${z}`, gruppe: "saetze", ziel: z, wert: last.saetze, datum: at("saetze", z) })),
    ...(withKg ? [10000, 50000, 100000].map((z) => ({ id: `volumen_${z}`, gruppe: "volumen", ziel: z, wert: Math.round(last.volumen), datum: at("volumen", z) })) : []),
  ];
  const done = defs.filter((d) => d.datum).sort((a, b) => (a.datum < b.datum ? 1 : -1));
  // Je Gruppe nur das nächste offene Ziel zeigen, sortiert nach Nähe
  const seen = new Set();
  const next = defs.filter((d) => !d.datum && !seen.has(d.gruppe) && seen.add(d.gruppe))
    .sort((a, b) => b.wert / b.ziel - a.wert / a.ziel);
  return { done, next, streak: st, all: defs };
}

// Raster der letzten Wochen (Montag bis Sonntag) für die Übersicht der Beständigkeit.
export function consistencyGrid({ sessions, muster, start, today, weeks = 12 }) {
  const from = addDays(weekStart(today), -7 * (weeks - 1));
  const done = new Map(finished(sessions).map((s) => [s.datum, sessionTotals(s).saetze]));
  const cols = [];
  for (let w = 0; w < weeks; w++) {
    const wk = addDays(from, 7 * w);
    cols.push(Array.from({ length: 7 }, (_, i) => {
      const d = addDays(wk, i);
      if (d > today) return { datum: d, art: "zukunft" };
      if (d < start) return { datum: d, art: "vor_start" };
      if (done.has(d)) return { datum: d, art: "erledigt", saetze: done.get(d) };
      const geplant = timeline({ muster, sessions: [], from: d, to: d })[0].geplant;
      if (!geplant) return { datum: d, art: "ruhe" };
      return { datum: d, art: d === today ? "offen" : "verpasst" };
    }));
  }
  return cols;
}
