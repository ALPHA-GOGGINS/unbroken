// Kalorienbedarf: Grundumsatz × Alltag + Training, dann Ziel.
//
// Formeln (alle in kcal/Tag):
// - Erwachsene: Mifflin-St Jeor (1990). In der Übersichtsarbeit von Frankenfield u. a. (2005)
//   die genaueste Schätzformel für gesunde Erwachsene, normal- wie übergewichtig.
//     Mann:  10·kg + 6,25·cm − 5·Alter + 5      Frau: 10·kg + 6,25·cm − 5·Alter − 161
// - Erwachsene mit Körperfettanteil: Katch-McArdle, rechnet mit der fettfreien Masse:
//     370 + 21,6 · fettfreie Masse (kg)
// - Unter 18: Schofield (1985, Grundlage der FAO/WHO/UNU-Werte), Altersgruppe 10–18 Jahre:
//     Junge: 17,686·kg + 658,2                  Mädchen: 13,384·kg + 692,6
//   Unter 18 gibt es kein Defizit: wer noch wächst, braucht die Energie. Statt "Abnehmen" gibt es "Lean werden":
//   Kalorien auf Erhaltung, mehr Eiweiß. Gewicht halten und hineinwachsen senkt den Körperfettanteil.
//
// Alltag = PAL-Faktor ohne Sport (DGE-Stufen). Training kommt einzeln dazu:
// Krafttraining ≈ 5 MET (Compendium of Physical Activities), netto (MET − 1) · kg · Stunden.

export const ALTER = { min: 12, max: 90 };
export const GEWICHT = { min: 30, max: 250 };
export const GROESSE = { min: 120, max: 230 };
export const KFA = { min: 3, max: 60 };

export const ALLTAG = [
  { id: "sitzend", pal: 1.3 },
  { id: "etwas", pal: 1.45 },
  { id: "aktiv", pal: 1.6 },
  { id: "stehend", pal: 1.8 },
  { id: "koerperlich", pal: 2.0 },
];

export const DAUER = [30, 45, 60, 75, 90];
const MET_KRAFT = 5;

// Defizit moderat: 20 % vom Bedarf, höchstens 600 kcal. Nie unter Grundumsatz, nie unter 1500 (Mann) / 1200 (Frau).
const DEFIZIT_ANTEIL = 0.2;
const DEFIZIT_MAX = 600;
const UNTERGRENZE = { m: 1500, w: 1200 };
// Aufbau: +10 %, höchstens 350 kcal (sauberer Aufbau statt Fettpolster).
const PLUS_ANTEIL = 0.1;
const PLUS_MAX = 350;

export const EIWEISS = { abnehmen: 2.2, lean: 2.0, halten: 1.8, aufbauen: 2.0 };

export function istJugendlich(alter) {
  return Number(alter) < 18;
}

// Ziele, die für dieses Alter erlaubt sind
export function ziele(alter) {
  return istJugendlich(alter) ? ["lean", "halten", "aufbauen"] : ["abnehmen", "halten", "aufbauen"];
}

const num = (v) => (v === "" || v == null ? NaN : Number(String(v).replace(",", ".")));
const inRange = (v, r) => Number.isFinite(v) && v >= r.min && v <= r.max;

export function pruefe(e) {
  const fehler = {};
  if (e.geschlecht !== "m" && e.geschlecht !== "w") fehler.geschlecht = true;
  if (!inRange(num(e.alter), ALTER)) fehler.alter = true;
  if (!inRange(num(e.gewicht), GEWICHT)) fehler.gewicht = true;
  if (!inRange(num(e.groesse), GROESSE)) fehler.groesse = true;
  // Unter 18 zählt der Körperfettanteil nicht (Schofield rechnet nur mit dem Gewicht)
  if (!istJugendlich(num(e.alter)) && e.kfa !== "" && e.kfa != null && !inRange(num(e.kfa), KFA)) fehler.kfa = true;
  return fehler;
}

export function berechne(e) {
  if (Object.keys(pruefe(e)).length) return null;
  const alter = Math.floor(num(e.alter));
  const kg = num(e.gewicht);
  const cm = num(e.groesse);
  const kfa = e.kfa === "" || e.kfa == null ? null : num(e.kfa);
  const m = e.geschlecht === "m";
  const jung = istJugendlich(alter);

  let grund, formel;
  if (jung) {
    grund = m ? 17.686 * kg + 658.2 : 13.384 * kg + 692.6;
    formel = "schofield";
  } else if (kfa != null) {
    grund = 370 + 21.6 * kg * (1 - kfa / 100);
    formel = "katch";
  } else {
    grund = 10 * kg + 6.25 * cm - 5 * alter + (m ? 5 : -161);
    formel = "mifflin";
  }

  const pal = (ALLTAG.find((a) => a.id === e.alltag) || ALLTAG[1]).pal;
  const alltag = grund * pal;
  const einheiten = Math.min(7, Math.max(0, Math.round(num(e.einheiten) || 0)));
  const dauer = DAUER.includes(Number(e.dauer)) ? Number(e.dauer) : 60;
  const proEinheit = (MET_KRAFT - 1) * kg * (dauer / 60);
  const trainingTag = (proEinheit * einheiten) / 7;
  const bedarf = alltag + trainingTag;

  const erlaubt = ziele(alter);
  const ziel = erlaubt.includes(e.ziel) ? e.ziel : e.ziel === "abnehmen" && jung ? "lean" : "halten";
  let anpassung = 0;
  let untergrenzeGreift = false;
  if (ziel === "abnehmen") {
    anpassung = -Math.min(DEFIZIT_MAX, bedarf * DEFIZIT_ANTEIL);
    const boden = Math.max(grund, UNTERGRENZE[m ? "m" : "w"]);
    if (bedarf + anpassung < boden) { anpassung = Math.min(0, boden - bedarf); untergrenzeGreift = true; }
  } else if (ziel === "aufbauen") {
    anpassung = Math.min(PLUS_MAX, bedarf * PLUS_ANTEIL);
  }
  const tagesziel = bedarf + anpassung;

  // Trainingstag vs. Ruhetag: gleicher Wochenschnitt, Training an seinem Tag
  const ruhetag = alltag + anpassung;
  const trainingstag = einheiten ? ruhetag + proEinheit : null;

  // Makros: Eiweiß nach Körpergewicht (im Defizit mehr), Fett 25 %, Rest Kohlenhydrate
  // "lean" (nur unter 18) bleibt bei anpassung = 0: Tagesziel = Erhaltung, nur mehr Eiweiß
  const eiweissProKg = EIWEISS[ziel];
  const bezug = kfa != null && !jung ? Math.max(kg * (1 - kfa / 100) * 1.25, kg * 0.75) : kg;
  const eiweiss = Math.round(Math.min(bezug, kg) * eiweissProKg);
  const fett = Math.round((tagesziel * 0.25) / 9);
  const kh = Math.max(0, Math.round((tagesziel - eiweiss * 4 - fett * 9) / 4));

  const r10 = (x) => Math.round(x / 10) * 10;
  return {
    formel, jung, ziel, erlaubt, untergrenzeGreift,
    grund: r10(grund),
    alltag: r10(alltag - grund),
    training: r10(trainingTag),
    proEinheit: r10(proEinheit),
    bedarf: r10(bedarf),
    anpassung: r10(anpassung),
    tagesziel: r10(tagesziel),
    trainingstag: trainingstag ? r10(trainingstag) : null,
    ruhetag: r10(ruhetag),
    einheiten, dauer,
    makros: { eiweiss, fett, kh },
  };
}
