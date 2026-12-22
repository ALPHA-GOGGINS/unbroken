// Eine Trainingseinheit (Zeile in training_sessions): Sätze anlegen, zählen, bearbeiten.
// Genutzt von "Heute" (Training live, src/Workout.jsx) und vom Nachtragen vergangener Tage.
import { isWarmup } from "./bibliothek.js";

// Geplante Sätze einer Übung: Aufwärmsätze (eigene Pläne) vor den Arbeitssätzen.
// Satz: { done, wdh, kg, art?: "aufwaermen" | "drop" | "backoff", failure?: true, extra?: true, t?: Zeitpunkt abgehakt }
export const plannedSets = (e) => [
  ...Array.from({ length: e.aufwaermen || 0 }, () => ({ done: false, art: "aufwaermen" })),
  ...Array.from({ length: e.saetze || 1 }, () => ({ done: false })),
];
export const logEntry = (e) => ({ nr: e.nr, slot: e.slot, uebung_id: e.uebung_id, basis: e.basis || e.uebung_id, rolle: e.rolle, wdh: e.wdh, saetze: plannedSets(e), feedback: null, stelle: null });
// Aufwärmsätze zählen nicht für Fortschritt und Abschluss
export const countDone = (sess) => sess.uebungen.reduce((a, u) => a + u.saetze.filter((x) => x?.done && !isWarmup(x)).length, 0);
export const countPlanned = (sess) => sess.uebungen.reduce((a, u) => a + u.saetze.filter((x) => !isWarmup(x)).length, 0);

// Log zu einer Übung des Tages. Der Plan kann sich nach dem Loggen ändern (Reihenfolge, neue Übung),
// deshalb zählt die Übung selbst, nicht nur ihre Nummer.
export const sameEx = (u, ex) => (u.basis || u.uebung_id) === (ex.basis || ex.uebung_id) || u.uebung_id === ex.uebung_id;
export const logFor = (sess, ex) => sess.uebungen.find((u) => u.nr === ex.nr && sameEx(u, ex)) || sess.uebungen.find((u) => sameEx(u, ex));

// Sätze einer Übung ändern (fn bekommt die Satzliste). Legt den Log an, falls die Übung erst nach dem Start dazukam.
export function editSets(sess, tag, nr, fn) {
  const ex = tag.uebungen.find((e) => e.nr === nr);
  const log = logFor(sess, ex);
  const neu = log ? null : { ...logEntry(ex) };
  const base = log ? sess.uebungen : [...sess.uebungen, neu];
  const target = log || neu;
  const uebungen = base.map((u) => (u !== target ? u : { ...u, nr: ex.nr, saetze: fn(u.saetze) }));
  const next = { ...sess, uebungen };
  return { ...next, saetze_erledigt: countDone(next), saetze_geplant: countPlanned(next) };
}

// Neuer Satz: Aufwärmsätze vor den ersten Arbeitssatz, alles andere ans Ende
export function addSet(sets, art) {
  const neu = { done: false, extra: true, ...(art !== "normal" ? { art } : {}) };
  if (art !== "aufwaermen") return [...sets, neu];
  const k = sets.findIndex((x) => !isWarmup(x));
  return k < 0 ? [...sets, neu] : [...sets.slice(0, k), neu, ...sets.slice(k)];
}

// Volumen (kg × Wiederholungen) der erledigten Arbeitssätze
export const volumeOf = (sess) => sess.uebungen.reduce((a, u) => a + u.saetze.reduce((b, x) => b + (x?.done && !isWarmup(x) && x.kg && x.wdh ? x.kg * x.wdh : 0), 0), 0);

// Dauer in Sekunden (nur bei live gestarteten Einheiten bekannt)
export function durationOf(sess, now = Date.now()) {
  if (!sess?.gestartet) return null;
  // Abgeschlossen ohne Endzeit (z. B. ältere Einheit): keine Zeit hochzählen lassen
  if (sess.abgeschlossen && !sess.beendet) return null;
  const end = sess.beendet ? Date.parse(sess.beendet) : now;
  return Math.max(0, Math.round((end - Date.parse(sess.gestartet)) / 1000));
}

// Letztes Mal: jüngste frühere Einheit mit erledigten Arbeitssätzen dieser Übung
export function lastPerformance(sessions, datum, ex) {
  for (let k = sessions.length - 1; k >= 0; k--) {
    const s = sessions[k];
    if (!s || s.datum >= datum) continue;
    const u = s.uebungen?.find((x) => x.uebung_id === ex.uebung_id);
    const sets = (u?.saetze || []).filter((x) => x?.done && !isWarmup(x) && (x.wdh || x.kg));
    if (sets.length) return { datum: s.datum, sets };
  }
  return null;
}

// Bestes Gewicht einer Übung vor einem Datum (für Rekorde in der Zusammenfassung)
export function bestKgBefore(sessions, datum, uebungId) {
  let best = 0;
  for (const s of sessions) {
    if (s.datum >= datum) continue;
    const u = s.uebungen?.find((x) => x.uebung_id === uebungId);
    for (const x of u?.saetze || []) if (x?.done && !isWarmup(x) && x.kg > best) best = x.kg;
  }
  return best;
}

// Ziel-Wiederholungen aus der Vorgabe ("8-10" -> 8, "30" -> 30, "AMRAP" -> null)
export const targetReps = (w) => { const m = String(w ?? "").match(/\d+/); return m ? Number(m[0]) : null; };

// Sekunden als m:ss bzw. h:mm:ss
export function clock(sec) {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${m}:${String(r).padStart(2, "0")}`;
}
