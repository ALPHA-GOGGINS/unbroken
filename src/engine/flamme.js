import { addDays, diffDays } from "./dates.js";

// Tägliche Flamme (Besuchs-Streak). Jeder Kalendertag, an dem "Mein Bereich" geöffnet wird, zündet die Flamme an.
// Gestern da gewesen -> Zahl wächst. Einen Tag verpasst -> neue Flamme ab 1, der Rekord bleibt (Comeback statt Strafe).
// Unabhängig von der Trainings-Serie im Fortschritt (die zählt erledigte Einheiten).

export const MEILENSTEINE = [3, 7, 14, 30, 50, 100, 200, 365, 500, 1000];

export function normFlamme(f) {
  const x = f && typeof f === "object" ? f : {};
  return {
    aktuell: Number(x.aktuell) || 0,
    rekord: Number(x.rekord) || 0,
    letzter_tag: x.letzter_tag || null,
    gesamt: Number(x.gesamt) || 0,
    tage: Array.isArray(x.tage) ? x.tage : [],
  };
}

// Ab diesem Tag gibt es die Flamme (PR 18). Frühere Spuren zählen nicht.
export const FLAMME_SEIT = "2026-12-14";
const MAX_TAGE = 400;

// Aus einer Liste von Besuchstagen den Stand berechnen. `mind` sind gespeicherte Werte, die nie unterschritten werden.
export function ausTagen(tage, mind = {}) {
  const liste = [...new Set(tage.filter((d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)))].sort();
  if (!liste.length) return normFlamme({});
  let lauf = 1, laengster = 1;
  for (let i = 1; i < liste.length; i++) {
    lauf = diffDays(liste[i], liste[i - 1]) === 1 ? lauf + 1 : 1;
    laengster = Math.max(laengster, lauf);
  }
  const letzter_tag = liste[liste.length - 1];
  // Gespeicherte Zahl gilt weiter, wenn sie zum selben letzten Tag gehört (ältere Tage können abgeschnitten sein).
  const aktuell = Math.max(lauf, mind.letzter_tag === letzter_tag ? Number(mind.aktuell) || 0 : 0);
  return {
    aktuell,
    rekord: Math.max(Number(mind.rekord) || 0, laengster, aktuell),
    letzter_tag,
    gesamt: Math.max(Number(mind.gesamt) || 0, liste.length),
    tage: liste.slice(-MAX_TAGE),
  };
}

// Alle Stände zusammenführen (Supabase, lokale Kopie, Spuren aus Training und Kopf).
// Kein Tag geht verloren: es zählt die Vereinigung aller Besuchstage, nie nur der neuere Stand.
export function vereinen(staende, extraTage = []) {
  const xs = staende.map(normFlamme);
  const tage = [...xs.flatMap((x) => [...x.tage, ...(x.letzter_tag ? [x.letzter_tag] : [])]), ...extraTage];
  const letzter = tage.filter(Boolean).sort().pop() || null;
  const mitLetztem = xs.filter((x) => x.letzter_tag === letzter);
  return ausTagen(tage, {
    letzter_tag: letzter,
    aktuell: Math.max(0, ...mitLetztem.map((x) => x.aktuell)),
    rekord: Math.max(0, ...xs.map((x) => x.rekord)),
    gesamt: Math.max(0, ...xs.map((x) => x.gesamt)),
  });
}

// Alte Schnittstelle: zwei Stände vereinen.
export const neuere = (a, b) => vereinen([a, b]);

// Tage, an denen nachweislich jemand in "Mein Bereich" war: Training eingetragen, Kopf-Aufgabe erledigt,
// Modul gelesen, Mitteilung erzeugt. Damit lässt sich ein Besuch wiederherstellen, der nicht gespeichert wurde.
export function spurenTage({ progress, sessions = [], notes = [], today, lokalerTag }) {
  const p = progress || {};
  const out = [
    ...(p.mental_erledigt || []),
    ...Object.values(p.module_gelesen || {}),
    ...sessions.flatMap((s) => [s.created_at, s.updated_at].filter(Boolean).map(lokalerTag)),
    ...notes.map((n) => n.created_at).filter(Boolean).map(lokalerTag),
  ];
  return out.filter((d) => typeof d === "string" && d >= FLAMME_SEIT && d <= today);
}

// Besuch am Tag `today` eintragen. Gibt den neuen Stand zurück und ob heute neu angezündet wurde.
export function besuch(f, today) {
  const x = normFlamme(f);
  if (x.letzter_tag && diffDays(today, x.letzter_tag) <= 0) return { flamme: x, neu: false };
  const weiter = x.letzter_tag && diffDays(today, x.letzter_tag) === 1;
  const aktuell = weiter ? x.aktuell + 1 : 1;
  const flamme = {
    aktuell,
    rekord: Math.max(x.rekord, aktuell),
    letzter_tag: today,
    gesamt: x.gesamt + 1,
    tage: [...x.tage.filter((d) => d < today), today].slice(-MAX_TAGE),
  };
  return {
    flamme,
    neu: true,
    meilenstein: MEILENSTEINE.includes(aktuell) ? aktuell : null,
    neuerRekord: aktuell > x.rekord && x.rekord > 0,
    comeback: !weiter && x.aktuell > 1 ? x.aktuell : 0,
  };
}

// Anzeige: brennt die Flamme heute, wie viele Tage, nächster Meilenstein.
export function flammenStatus(f, today) {
  const x = normFlamme(f);
  const gap = x.letzter_tag ? diffDays(today, x.letzter_tag) : Infinity;
  const aktuell = gap <= 1 ? x.aktuell : 0;
  const naechster = MEILENSTEINE.find((m) => m > aktuell) || null;
  const vorher = [...MEILENSTEINE].reverse().find((m) => m <= aktuell) || 0;
  const tageSet = new Set(x.tage);
  const letzte = Array.from({ length: 14 }, (_, i) => {
    const d = addDays(today, i - 13);
    return { datum: d, an: tageSet.has(d) };
  });
  return {
    aktuell,
    heuteAn: gap === 0,
    rekord: x.rekord,
    gesamt: x.gesamt,
    naechster,
    anteil: naechster ? (aktuell - vorher) / (naechster - vorher) : 1,
    erreicht: MEILENSTEINE.filter((m) => m <= x.rekord),
    letzte,
  };
}

// Stufe der Flamme: wird mit der Zahl größer und heller.
export const flammenStufe = (n) => (n >= 100 ? 4 : n >= 30 ? 3 : n >= 7 ? 2 : n >= 1 ? 1 : 0);
