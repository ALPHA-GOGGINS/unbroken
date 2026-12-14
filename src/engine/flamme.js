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

// Neuere von zwei Ständen nehmen (Supabase und lokale Kopie).
export function neuere(a, b) {
  const x = normFlamme(a), y = normFlamme(b);
  if (!x.letzter_tag) return y;
  if (!y.letzter_tag) return x;
  if (x.letzter_tag !== y.letzter_tag) return x.letzter_tag > y.letzter_tag ? x : y;
  return x.aktuell >= y.aktuell ? x : y;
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
    tage: [...x.tage.filter((d) => d < today), today].slice(-120),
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
