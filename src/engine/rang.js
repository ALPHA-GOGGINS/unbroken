// Rang, Punkte und Abzeichen für das Konto (src/Konto.jsx).
// Reine Funktionen auf Basis von Einheiten, Flamme und Kopf. Keine eigene Tabelle: alles wird aus den
// vorhandenen Daten berechnet, damit sich Rang und Abzeichen nie von Training und Flamme unterscheiden.

import { milestones, personalRecords } from "./stats.js";
import { normFlamme } from "./flamme.js";

// Punkte je Handlung
export const PUNKTE = {
  einheit: 100,
  perfekte_woche: 250,
  rekord: 25,
  flammentag: 20,
  modul: 40,
  kopf: 20,
};

// Acht Ränge, geschmiedet vom Rohling bis Unzerbrechlich. `ab` = Punkte, ab denen der Rang gilt.
export const RAENGE = [
  { id: "rohling", ab: 0, farbe: ["#8C8A84", "#3A3936"],
    name: { de: "Rohling", en: "Raw" },
    satz: { de: "Noch nicht geschmiedet. Jede Einheit ist ein Hammerschlag.", en: "Not forged yet. Every session is a hammer blow." } },
  { id: "funke", ab: 500, farbe: ["#FFD36B", "#FF7A1F"],
    name: { de: "Funke", en: "Spark" },
    satz: { de: "Es hat gezündet. Jetzt nicht ausgehen lassen.", en: "It caught. Don't let it die." } },
  { id: "glut", ab: 1500, farbe: ["#FF9A3D", "#E2321F"],
    name: { de: "Glut", en: "Ember" },
    satz: { de: "Brennt auch ohne Motivation.", en: "Burns without motivation." } },
  { id: "eisen", ab: 3500, farbe: ["#B9C1CA", "#4E5660"],
    name: { de: "Eisen", en: "Iron" },
    satz: { de: "Hart genug, um nicht mehr zu verhandeln.", en: "Hard enough to stop negotiating." } },
  { id: "stahl", ab: 7000, farbe: ["#D8ECFF", "#4C77A8"],
    name: { de: "Stahl", en: "Steel" },
    satz: { de: "Gehärtet durch Wiederholung.", en: "Hardened by repetition." } },
  { id: "klinge", ab: 12000, farbe: ["#FFFFFF", "#7F93AA"],
    name: { de: "Klinge", en: "Blade" },
    satz: { de: "Scharf. Präzise. Jede Woche.", en: "Sharp. Precise. Every week." } },
  { id: "titan", ab: 20000, farbe: ["#D4C8FF", "#6544F0"],
    name: { de: "Titan", en: "Titan" },
    satz: { de: "Trägt, was andere fallen lassen.", en: "Carries what others drop." } },
  { id: "unzerbrechlich", ab: 32000, farbe: ["#FFE27A", "#FF4B3A"],
    name: { de: "Unzerbrechlich", en: "Unbreakable" },
    satz: { de: "Nichts mehr zu beweisen. Trotzdem jeden Tag da.", en: "Nothing left to prove. Still here every day." } },
];

// Rang zu einer Punktzahl: aktueller Rang, nächster Rang, Anteil bis dahin.
export function rangVon(punkte) {
  const idx = RAENGE.reduce((a, r, i) => (punkte >= r.ab ? i : a), 0);
  const rang = RAENGE[idx];
  const naechster = RAENGE[idx + 1] || null;
  const anteil = naechster ? (punkte - rang.ab) / (naechster.ab - rang.ab) : 1;
  return { idx, rang, naechster, anteil: Math.max(0, Math.min(1, anteil)), fehlen: naechster ? naechster.ab - punkte : 0 };
}

// Zusätzliche Abzeichen außerhalb der Trainings-Meilensteine: Flamme und Kopf.
function extraAbzeichen({ flamme, gelesen, kopf, modulAnzahl }) {
  const f = normFlamme(flamme);
  const leseTage = Object.values(gelesen || {}).sort();
  const at = (list, n) => (list.length >= n ? list[n - 1] : null);
  // Datum, an dem die Flamme zum ersten Mal n Tage in Folge erreichte
  const flammeAm = (n) => {
    const tage = [...f.tage].sort();
    let lauf = 0;
    for (let i = 0; i < tage.length; i++) {
      lauf = i && Math.round((new Date(tage[i]) - new Date(tage[i - 1])) / 86400000) === 1 ? lauf + 1 : 1;
      if (lauf >= n) return tage[i];
    }
    return null;
  };
  const kopfTage = [...(kopf || [])].sort();
  return [
    ...[7, 30, 100].map((z) => ({ id: `flamme_${z}`, gruppe: "flamme", ziel: z, wert: f.rekord, datum: f.rekord >= z ? flammeAm(z) || f.letzter_tag : null })),
    { id: "modul_1", gruppe: "modul", ziel: 1, wert: leseTage.length, datum: at(leseTage, 1) },
    ...(modulAnzahl ? [{ id: "modul_alle", gruppe: "modul", ziel: modulAnzahl, wert: leseTage.length, datum: at(leseTage, modulAnzahl) }] : []),
    { id: "kopf_10", gruppe: "kopf", ziel: 10, wert: kopfTage.length, datum: at(kopfTage, 10) },
  ];
}

// Alles fürs Konto in einem Rutsch: Punkte mit Herkunft, Rang, Abzeichen, Kennzahlen.
export function konto({ sessions = [], muster = [], start, today, withKg = true, flamme, progress = {}, modulAnzahl = 0 }) {
  const ms = milestones({ sessions, muster, start, today, withKg });
  const einheiten = sessions.filter((s) => s.abgeschlossen).length;
  const rekorde = personalRecords(sessions).events.length;
  const perfekt = ms.all.find((d) => d.id === "perfekte_woche")?.wert || 0;
  const f = normFlamme(flamme);
  const gelesen = Object.keys(progress.module_gelesen || {}).length;
  const kopf = (progress.mental_erledigt || []).length;
  const quellen = [
    { id: "einheit", anzahl: einheiten },
    { id: "perfekte_woche", anzahl: perfekt },
    { id: "rekord", anzahl: rekorde },
    { id: "flammentag", anzahl: f.gesamt || f.tage.length },
    { id: "modul", anzahl: gelesen },
    { id: "kopf", anzahl: kopf },
  ].map((q) => ({ ...q, je: PUNKTE[q.id], punkte: q.anzahl * PUNKTE[q.id] }));
  const punkte = quellen.reduce((a, q) => a + q.punkte, 0);
  const abzeichen = [...ms.all, ...extraAbzeichen({ flamme: f, gelesen: progress.module_gelesen, kopf: progress.mental_erledigt, modulAnzahl })]
    .map((a) => ({ ...a, erreicht: !!a.datum, anteil: a.datum ? 1 : Math.max(0, Math.min(1, a.wert / a.ziel)) }));
  return {
    punkte, quellen, ...rangVon(punkte), abzeichen,
    zahlen: { einheiten, rekorde, flammeRekord: f.rekord, flammeTage: f.gesamt || f.tage.length, serie: ms.streak.laengste },
  };
}
