// Plan als Reihenfolge: Die Trainingstage einer Woche bilden eine Folge (z. B. Oberkörper A, Unterkörper A,
// Oberkörper B, Unterkörper B). Wer einen Trainingstag verpasst, verliert die Einheit nicht: Sie bleibt offen
// und kommt am nächsten Trainingstag dran, die Woche rückt nach. Pro Tag gibt es höchstens eine Einheit.
// Wer jeden Plantag trainiert, sieht genau das Wochenmuster. Reine Funktionen, kein Speicher nötig:
// alles wird aus den abgeschlossenen Einheiten seit dem Blockstart berechnet.

import { addDays, weekdayIdx } from "./dates.js";

// Trainingstage des Wochenmusters in Reihenfolge: [{ wd, vorlage }]
export function cycleOf(muster, isTraining = () => true) {
  return (muster || []).map((w, wd) => ({ wd, vorlage: w?.vorlage || null })).filter((c) => c.vorlage && isTraining(c.vorlage));
}

export const isPlanned = (cycle, iso) => cycle.some((c) => c.wd === weekdayIdx(iso));

// Erster Plantag ab from (inklusive), höchstens eine Woche voraus
function firstPlanned(cycle, from) {
  for (let k = 0; k < 7; k++) { const d = addDays(from, k); if (isPlanned(cycle, d)) return d; }
  return null;
}

// Nächste Position nach einer erledigten Einheit. Passt die Einheit nicht zur erwarteten Stelle
// (Plan geändert, Einheit doppelt gemacht), wird sie in der Folge gesucht statt blind weitergezählt.
function advance(cycle, p, vorlage) {
  const n = cycle.length;
  if (cycle[p].vorlage === vorlage) return (p + 1) % n;
  if (cycle[(p - 1 + n) % n].vorlage === vorlage) return p;
  for (let k = 1; k < n; k++) if (cycle[(p + k) % n].vorlage === vorlage) return (p + k + 1) % n;
  return (p + 1) % n;
}

const finishedBetween = (sessions, from, before) => {
  // Höchstens eine Einheit pro Tag zählt (falls ältere Daten zwei an einem Tag haben)
  const byDay = new Map();
  (sessions || []).forEach((s) => { if (s.abgeschlossen && s.datum >= from && s.datum < before && !byDay.has(s.datum)) byDay.set(s.datum, s); });
  return [...byDay.values()].sort((a, b) => (a.datum < b.datum ? -1 : 1));
};

// Offene Einheit vor dem Tag before.
// from: Blockstart (Startdatum oder Neustart nach langer Pause); ab da beginnt die Folge mit dem Plantag,
// der als Erstes kommt. Rückgabe: { idx, vorlage, seit, letzte } oder null ohne Trainingstage.
// seit = erster Plantag nach der letzten erledigten Einheit, an dem diese Einheit dran war.
export function openUnit({ cycle, sessions, from, before }) {
  if (!cycle.length) return null;
  const first = firstPlanned(cycle, from);
  let p = first ? cycle.findIndex((c) => c.wd === weekdayIdx(first)) : 0;
  const done = finishedBetween(sessions, from, before);
  done.forEach((s) => { p = advance(cycle, p, s.vorlage); });
  const letzte = done.length ? done[done.length - 1].datum : null;
  const seit = firstPlanned(cycle, letzte ? addDays(letzte, 1) : from);
  return { idx: p, vorlage: cycle[p].vorlage, seit: seit && seit < before ? seit : null, letzte };
}

// Kommende Plantage ab from bis to (inklusive) mit der Einheit, die dort dran ist.
// startIdx: Position der ersten offenen Einheit.
export function upcoming({ cycle, startIdx, from, to }) {
  const out = [];
  let p = startIdx;
  for (let d = from; d <= to; d = addDays(d, 1)) {
    if (!isPlanned(cycle, d)) continue;
    out.push({ datum: d, vorlage: cycle[p].vorlage, verschoben: cycle[p].wd !== weekdayIdx(d) });
    p = (p + 1) % cycle.length;
  }
  return out;
}

// Tage, an denen sich eine Einheit nachtragen lässt: nach der letzten erledigten Einheit, vor heute,
// höchstens maxTage zurück und nicht vor dem Startdatum. Neueste zuerst.
export function gapDays({ letzte, start, today, maxTage = 7 }) {
  const out = [];
  const min = [addDays(today, -maxTage), start, letzte ? addDays(letzte, 1) : start].sort().pop();
  for (let d = addDays(today, -1); d >= min; d = addDays(d, -1)) out.push(d);
  return out;
}
