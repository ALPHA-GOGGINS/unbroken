// Bündelt Kennzahlen, Regeln und Wirkungen. Wird im Browser (Mein Bereich) und im Cron-Job genutzt.

import { addDays, weekStart } from "./dates.js";
import { computeMetrics } from "./metrics.js";
import { runRules } from "./rules.js";
import { effectsFor } from "./effects.js";
import { moduleStatus } from "./mental.js";
import { dayNrOf } from "./dates.js";
import { planOps, normAnp } from "./plan.js";

// Auslöser, die beim Öffnen von Mein Bereich anstehen, inklusive verpasster Tages- und Wochenenden
// seit dem letzten Lauf (höchstens 14 Tage bzw. 4 Wochen rückwirkend).
export function pendingTriggers({ today, start, letzterLauf }) {
  const out = [
    { typ: "plan_geladen", key: today },
    { typ: "taeglich", key: today },
    { typ: "tag_beginnt", key: today },
    { typ: "woche_beginnt", key: weekStart(today) },
  ];
  const from = [letzterLauf || addDays(today, -1), addDays(today, -14), start].sort().pop();
  for (let d = from; d < today; d = addDays(d, 1)) out.push({ typ: "tag_endet", key: d, datum: d });
  const wks = new Set();
  for (let d = from; d < today; d = addDays(d, 1)) {
    const ws = weekStart(d);
    if (addDays(ws, 6) < today && ws >= weekStart(start)) wks.add(ws);
  }
  [...wks].slice(-4).forEach((w) => out.push({ typ: "woche_endet", key: w, woche: w }));
  return out;
}

// state: { start, today, muster, sessions, mentalDone, equipment, blockWeek, deload, letzteOeffnung,
//          regeln, bausteine, mods, events, regelLog, tier, tone,
//          anpassungen, planCtx: { plan, db, level, tage, blockStart, exIndex } }
// Mit planCtx setzt der flexible Plan die planändernden Aktionen um (src/engine/plan.js).
// triggers: [{ typ, key, ...event }]
export function evaluate(state, triggers) {
  const log = { ...(state.regelLog || {}) };
  const events = { ...(state.events || {}) };
  const notes = [];
  const fired = [];
  const modulTitel = Object.fromEntries((state.mods || []).map((m) => [m.modul_id, m.anzeige?.titel || {}]));
  const dayNr = dayNrOf(state.start, state.today);
  let anp = normAnp(state.anpassungen);

  for (const trg of triggers) {
    const metrics = computeMetrics(state, trg);
    const rules = runRules({ regeln: state.regeln || [], ausloeser: trg.typ, metrics, today: state.today, log, key: `${trg.typ}:${trg.key}` });
    if (!rules.length) continue;
    const offen = new Set(moduleStatus({ mods: state.mods || [], dayNr, start: state.start, today: state.today, events }).filter((s) => s.open).map((s) => s.id));
    const eff = effectsFor(rules, metrics, { tier: state.tier, tone: state.tone, today: state.today, offen, modulTitel, bausteine: state.bausteine || [] });
    Object.assign(events, eff.unlocks);
    if (state.planCtx?.plan) {
      const p = planOps(rules, metrics, anp, {
        ...state.planCtx, today: state.today, sessions: state.sessions || [], equipment: state.equipment,
        tier: state.tier, tone: state.tone, bausteine: state.bausteine || [],
      });
      anp = p.anp;
      eff.notes.push(...p.notes);
    }
    // Hinweistexte nur für gestern bzw. die letzte Woche, sonst stimmt "gestern" im Text nicht.
    const stale = (trg.typ === "tag_endet" && trg.datum !== addDays(state.today, -1))
      || (trg.typ === "woche_endet" && trg.woche !== addDays(weekStart(state.today), -7));
    eff.notes.forEach((n) => {
      if (n.art === "hinweis" && stale) return;
      if (!notes.some((x) => x.regel_id === n.regel_id && x.art === n.art)) notes.push({ ...n, _prio: rules.find((r) => r.regel_id === n.regel_id)?.prioritaet ?? 9 });
    });
    rules.forEach((r) => { log[r.regel_id] = { datum: state.today, key: `${trg.typ}:${trg.key}` }; fired.push({ regel_id: r.regel_id, ausloeser: trg.typ, datum: state.today }); });
  }
  // Höchstens ein Hinweistext pro Lauf (wichtigster zuerst), Module und Sicherheit immer.
  const hints = notes.filter((n) => n.art === "hinweis").sort((a, b) => a._prio - b._prio);
  const out = notes.filter((n) => n.art !== "hinweis" || n === hints[0]).map(({ _prio, ...n }) => n);
  return { events, log, notes: out, fired, anpassungen: anp };
}
