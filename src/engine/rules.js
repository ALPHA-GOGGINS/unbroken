// Regel-Engine für regeln.json (Content v4).
// Wertet Bedingungen datengetrieben aus. Unbekannte Kennzahlen gelten als "nicht erfüllt",
// eine Regel feuert dann einfach nicht.

import { diffDays } from "./dates.js";

const OPS = {
  "==": (a, b) => a === b,
  "!=": (a, b) => a !== b,
  ">=": (a, b) => a >= b,
  ">": (a, b) => a > b,
  "<=": (a, b) => a <= b,
  "<": (a, b) => a < b,
  in: (a, b) => Array.isArray(b) && b.includes(a),
  zwischen: (a, b) => Array.isArray(b) && a >= b[0] && a <= b[1],
};

export function evalCond(cond, m) {
  if (!cond) return false;
  if (cond.alle) return cond.alle.every((c) => evalCond(c, m));
  if (cond.eines) return cond.eines.some((c) => evalCond(c, m));
  if (cond.metrik) {
    const v = m[cond.metrik];
    const op = OPS[cond.op];
    return v !== undefined && v !== null && !!op && op(v, cond.wert);
  }
  return false;
}

const usesExercise = (cond) => JSON.stringify(cond || {}).includes('"uebung.');

// Bedingung mit Übungsbezug wird je Übung geprüft; eine Übung reicht.
export function matches(rule, metrics) {
  if (!usesExercise(rule.bedingung)) return evalCond(rule.bedingung, metrics);
  return (metrics._uebungen || []).some((u) => evalCond(rule.bedingung, { ...metrics, ...u }));
}

// Feuernde Regeln für einen Auslöser, nach Priorität, mit Cooldown und Unterdrückung.
// log: { R01: { datum, key } }  key verhindert, dass dasselbe Ereignis zweimal zählt.
export function runRules({ regeln, ausloeser, metrics, today, log = {}, key }) {
  const fired = [];
  const suppressed = new Set();
  const list = regeln.filter((r) => r.ausloeser === ausloeser).sort((a, b) => a.prioritaet - b.prioritaet);
  for (const r of list) {
    if (suppressed.has(r.regel_id)) continue;
    const prev = log[r.regel_id];
    if (prev && key && prev.key === key) continue;
    if (prev && r.cooldown_tage && diffDays(today, prev.datum) < r.cooldown_tage) continue;
    if (!matches(r, metrics)) continue;
    fired.push(r);
    (r.aktion?.unterdrueckt || []).forEach((id) => suppressed.add(id));
  }
  return fired;
}
