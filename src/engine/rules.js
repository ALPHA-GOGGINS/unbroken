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

// Ein Vergleichswert als Text kann auf eine andere Kennzahl zeigen (z. B. "unteres_ende").
const ref = (w, m) => (typeof w === "string" && m[w] !== undefined && m[w] !== null ? m[w] : w);

export function evalCond(cond, m) {
  if (!cond) return false;
  if (cond.alle) return cond.alle.every((c) => evalCond(c, m));
  if (cond.eines) return cond.eines.some((c) => evalCond(c, m));
  if (cond.metrik) {
    const v = m[cond.metrik];
    const op = OPS[cond.op];
    const w = ref(cond.wert, m);
    if (typeof w === "string" && typeof v === "number") return false;
    return v !== undefined && v !== null && !!op && op(v, w);
  }
  return false;
}

const usesExercise = (cond) => JSON.stringify(cond || {}).includes('"uebung.');

// Treffer einer Regel: null = feuert nicht, [] = feuert ohne Übungsbezug,
// sonst die Übungen (Kennzahlen je Übung), für die die Bedingung gilt.
export function hits(rule, metrics) {
  if (!usesExercise(rule.bedingung)) return evalCond(rule.bedingung, metrics) ? [] : null;
  const list = (metrics._uebungen || []).filter((u) => evalCond(rule.bedingung, { ...metrics, ...u }));
  return list.length ? list : null;
}

// Bedingung mit Übungsbezug wird je Übung geprüft; eine Übung reicht.
export const matches = (rule, metrics) => hits(rule, metrics) !== null;

// Feuernde Regeln für einen Auslöser, nach Priorität, mit Cooldown und Unterdrückung.
// log: { R01: { datum, key } }  key verhindert, dass dasselbe Ereignis zweimal zählt.
// Regeln mit Übungsbezug bekommen ihre Treffer als _treffer mit.
export function runRules({ regeln, ausloeser, metrics, today, log = {}, key }) {
  const fired = [];
  const suppressed = new Set();
  const list = regeln.filter((r) => r.ausloeser === ausloeser).sort((a, b) => a.prioritaet - b.prioritaet);
  for (const r of list) {
    if (suppressed.has(r.regel_id)) continue;
    const prev = log[r.regel_id];
    if (prev && key && prev.key === key) continue;
    if (prev && r.cooldown_tage && diffDays(today, prev.datum) < r.cooldown_tage) continue;
    const h = hits(r, metrics);
    if (h === null) continue;
    fired.push(h.length ? { ...r, _treffer: h } : r);
    (r.aktion?.unterdrueckt || []).forEach((id) => suppressed.add(id));
  }
  return fired;
}
