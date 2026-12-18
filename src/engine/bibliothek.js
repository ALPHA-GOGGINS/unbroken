// Übungsbibliothek (content/uebungsbibliothek, in Supabase als content_docs 'uebungsbibliothek').
// Reine Funktionen: Tausch-Pool, Ausstattungsfilter, Übungen für selbst gebaute Pläne, Satzarten.
// IDs (uebung_id, muster, mg, equipment) sind Datenfelder und werden nie angezeigt.

// ---------- Satzarten ----------
// art fehlt oder "normal" = Arbeitssatz. Aufwärmsätze zählen nicht für Volumen, Rekorde und Regeln.
export const SATZARTEN = ["normal", "aufwaermen", "drop", "backoff"];
export const SATZART_TEXT = {
  normal: { de: "Arbeitssatz", en: "Working set" },
  aufwaermen: { de: "Aufwärmsatz", en: "Warm-up set" },
  drop: { de: "Dropsatz", en: "Drop set" },
  backoff: { de: "Back-off-Satz", en: "Back-off set" },
};
// Kurze Namen für die Auswahl beim Loggen
export const SATZART_OPTION = {
  normal: { de: "Normal", en: "Normal" },
  aufwaermen: { de: "Aufwärmen", en: "Warm-up" },
  drop: { de: "Drop", en: "Drop" },
  backoff: { de: "Back-off", en: "Back-off" },
};
// Ein Buchstabe für die Satz-Chips (A = Aufwärmen, D = Drop, B = Back-off)
export const SATZART_KURZ = {
  aufwaermen: { de: "A", en: "W" },
  drop: { de: "D", en: "D" },
  backoff: { de: "B", en: "B" },
};
export const FAILURE_TEXT = { de: "Bis zum Muskelversagen", en: "To failure" };

export const isWarmup = (s) => s?.art === "aufwaermen";
export const isWork = (s) => !s?.art || s.art === "normal";
// Sätze, die für Fortschritt zählen (alles außer Aufwärmen)
export const countsSet = (s) => !!s && !isWarmup(s);

// ---------- Datenbank ----------
// Tauschdaten aus v4 (Rotation je Slot) + Bibliothek. Die Bibliothek liefert Namen und Hinweise
// für alle 426 Übungen; bei gleichen IDs gewinnt sie (präzisere Namen, z. B. „(Gürtel)“).
export function mergeDb(tausch, bib) {
  if (!tausch && !bib) return null;
  const uebungen = { ...(tausch?.uebungen || {}) };
  Object.entries(bib?.uebungen || {}).forEach(([id, u]) => {
    uebungen[id] = { ...(uebungen[id] || {}), anzeige: u.anzeige, hinweis: u.hinweis, einheit: u.einheit, pro_seite: u.pro_seite, muskeln: u.muskeln };
  });
  return { slots: tausch?.slots || {}, fortgeschritten: tausch?.fortgeschritten || [], uebungen, bib: bib || null };
}

// Profil des Plans -> Profil der Bibliothek
export const PROFIL = { gym: "gym", homegym: "homegym", bodyweight: "bodyweight" };

// Was am Trainingsort selbstverständlich da ist und deshalb nicht abgefragt wird.
// Im Studio gibt es Wand, Handtuch und Stufen; zu Hause hat jeder eine Wand und ein Handtuch.
export const IMMER_DA = { gym: ["wand", "handtuch", "stufe"], homegym: ["wand", "handtuch"], bodyweight: ["wand", "handtuch"] };
// Dinge aus der Wohnung (keine Trainingsgeräte). Im Studio kommen sie nicht vor (Bibliothek v1.1).
export const HAUSHALT = ["tuer", "sofa", "bett", "stuehle", "stabiler_tisch", "glatter_boden", "stufe", "buecher", "rucksack", "handtuch", "wand"];

// Home-Gym reicht von "Bank und Hanteln" bis zum voll ausgestatteten Raum. Solange die Person nichts
// ausgewählt hat, gilt diese Grundausstattung (ohne Langhantel, Rack, Maschinen, Trap-Bar, Sprungbox).
export const GROSSGERAETE = ["langhantel", "rack", "gym", "trap_bar", "box"];
export const standardAusstattung = (bib, profil) =>
  profil === "homegym" ? profilEquipment(bib, profil).filter((t) => !GROSSGERAETE.includes(t)) : null;

// Passt die Übung zur Ausstattung? ausstattung: Liste der vorhandenen Tags oder null (= Standard des Profils:
// Gym und Körpergewicht alles, Home-Gym die Grundausstattung).
export function fits(u, profil, ausstattung) {
  if (!u) return false;
  if (profil && !(u.profile || []).includes(profil)) return false;
  if (!Array.isArray(ausstattung) && profil === "homegym") return !(u.equipment || []).some((t) => GROSSGERAETE.includes(t));
  if (Array.isArray(ausstattung)) {
    const immer = IMMER_DA[profil] || [];
    return (u.equipment || []).every((t) => ausstattung.includes(t) || immer.includes(t));
  }
  return true;
}

const byLevelName = (l) => (a, b) => (a.u.level - b.u.level) || String(a.u.anzeige?.[l] || "").localeCompare(String(b.u.anzeige?.[l] || ""), l);

// Gleichwertige Alternativen: gleiches Bewegungsmuster und gleiche Muskelgruppe, passende Ausstattung.
// breit = alle Übungen der Muskelgruppe.
export function swapPool(bib, id, { profil, ausstattung, breit = false, l = "de", ohne = [] } = {}) {
  const base = bib?.uebungen?.[id];
  if (!base) return [];
  const skip = new Set([id, ...ohne]);
  // Ähnlichste zuerst: gleiches Muster, gemeinsame Ausstattung, ähnliches Level, dann Name
  const eq = new Set(base.equipment || []);
  const score = (u) => (u.muster === base.muster ? 0 : 100) - 10 * (u.equipment || []).filter((t) => eq.has(t)).length
    + (!eq.size && (u.equipment || []).length ? 5 : 0) + 12 * Math.abs((u.level || 1) - (base.level || 1));
  return Object.entries(bib.uebungen)
    .filter(([k, u]) => !skip.has(k) && u.mg === base.mg && (breit || u.muster === base.muster) && fits(u, profil, ausstattung))
    .map(([k, u]) => ({ id: k, u, s: score(u) }))
    .sort((a, b) => a.s - b.s || byLevelName(l)(a, b));
}

// Suche für den Plan-Baukasten
export function search(bib, { q = "", mg = null, profil, ausstattung, l = "de" } = {}) {
  const s = q.trim().toLowerCase();
  return Object.entries(bib?.uebungen || {})
    .filter(([, u]) => (!mg || u.mg === mg) && fits(u, profil, ausstattung)
      && (!s || `${u.anzeige?.de} ${u.anzeige?.en} ${u.muskeln?.[l] || ""}`.toLowerCase().includes(s)))
    .map(([id, u]) => ({ id, u }))
    .sort(byLevelName(l));
}

// Ausstattung, die im Profil vorkommt und abgefragt wird (für die Auswahl „Was hast du?“).
// Ohne das, was ohnehin da ist (IMMER_DA). Reihenfolge: erst Trainingsgeräte, dann Dinge aus der Wohnung.
export function profilEquipment(bib, profil) {
  const used = new Set();
  Object.values(bib?.uebungen || {}).forEach((u) => { if ((u.profile || []).includes(profil)) (u.equipment || []).forEach((t) => used.add(t)); });
  const immer = IMMER_DA[profil] || [];
  return Object.keys(bib?.equipment || {}).filter((t) => used.has(t) && !immer.includes(t));
}
// Dieselbe Liste, getrennt in Trainingsgeräte und Dinge aus der Wohnung
export function profilEquipmentGruppen(bib, profil) {
  const tags = profilEquipment(bib, profil);
  return { geraete: tags.filter((t) => !HAUSHALT.includes(t)), zuhause: tags.filter((t) => HAUSHALT.includes(t)) };
}

// ---------- Selbst gebaute Pläne ----------
const GRUND = new Set(["HPUSH", "IPUSH", "VPUSH", "VPULL", "HROW", "SQ", "HINGE", "DIP", "LUNGE", "QUAD2", "GLUTE"]);
const DEFAULT_WDH = { wdh: "8-12", sek: "30-45", min: "5-10" };
const UNIT_TXT = { wdh: { de: "", en: "" }, sek: { de: " Sek.", en: " sec" }, min: { de: " Min.", en: " min" } };
const PAUSEN = { 60: { de: "1 Min", en: "1 min" }, 90: { de: "1–2 Min", en: "1–2 min" }, 120: { de: "2 Min", en: "2 min" }, 150: { de: "2–3 Min", en: "2–3 min" }, 180: { de: "3 Min", en: "3 min" } };
export const PAUSE_OPTIONEN = [60, 90, 120, 150, 180];
export const pauseTxt = (sek) => PAUSEN[sek] || { de: `${Math.round(sek / 60)} Min`, en: `${Math.round(sek / 60)} min` };

export function saetzeWdhTxt(ex) {
  const u = UNIT_TXT[ex.einheit] || UNIT_TXT.wdh;
  const seite = ex.pro_seite ? { de: " je Seite", en: " per side" } : { de: "", en: "" };
  const auf = ex.aufwaermen ? { de: ` + ${ex.aufwaermen} Aufwärm`, en: ` + ${ex.aufwaermen} warm-up` } : { de: "", en: "" };
  return { de: `${ex.saetze} × ${ex.wdh}${u.de}${seite.de}${auf.de}`, en: `${ex.saetze} × ${ex.wdh}${u.en}${seite.en}${auf.en}` };
}

// Neue Übung aus der Bibliothek für einen eigenen Trainingstag
export function libExercise(bib, id, nr) {
  const u = bib.uebungen[id];
  const ex = {
    nr, uebung_id: id, slot: u.muster, rolle: "acc", eigen: true,
    saetze: 3, wdh: DEFAULT_WDH[u.einheit] || "8-12", einheit: u.einheit, pro_seite: !!u.pro_seite, aufwaermen: 0,
    pause: { sekunden: 90, anzeige: pauseTxt(90) },
    hinweis: u.hinweis, technik: null,
    anzeige: { uebung: u.anzeige, muskeln: u.muskeln, slot: bib.bewegungsmuster?.[u.muster] },
  };
  ex.anzeige.saetze_wdh = saetzeWdhTxt(ex);
  return ex;
}

// Rollen, Nummern, Anzeige und Dauer neu berechnen (nach jeder Änderung im Baukasten)
export function normalizeDay(tag) {
  // Erste Grundübung des Tages = Hauptübung, weitere Grundübungen = sekundär, Rest = Zusatz.
  // Übungen aus einer Vorlage behalten ihre Rolle.
  let hatMain = false;
  const uebungen = (tag.uebungen || []).map((e, i) => {
    let rolle = e.rolle;
    if (e.eigen) rolle = GRUND.has(e.slot) ? (hatMain ? "sec" : "main") : "acc";
    if (rolle === "main") hatMain = true;
    // Anzeige der Pause aus der Vorlage behalten (z. B. „90–120 Sek“), nur bei neuer Pausenwahl neu setzen
    const sek = e.pause?.sekunden || 90;
    const ex = { ...e, nr: i + 1, rolle, pause: { sekunden: sek, anzeige: e.pause?.anzeige || pauseTxt(sek) } };
    ex.anzeige = { ...(e.anzeige || {}), saetze_wdh: saetzeWdhTxt(ex) };
    return ex;
  });
  const sek = uebungen.reduce((a, e) => a + (e.saetze + (e.aufwaermen || 0)) * ((e.pause?.sekunden || 90) + 40), 0);
  return { ...tag, uebungen, dauer_min_geschaetzt: Math.max(10, Math.round((sek / 60 + 5) / 5) * 5) };
}

const REST = { typ: "ruhe", vorlage: null, anzeige: { de: "Ruhetag", en: "Rest day" } };

// Wochenmuster aus der Zuordnung Wochentag -> Trainingstag-ID (oder null)
export function buildMuster(plan, zuordnung) {
  return Array.from({ length: 7 }, (_, i) => {
    const id = zuordnung[i];
    const tag = id && plan.trainingstage[id];
    return tag ? { position: i + 1, vorlage: id, typ: "training", anzeige: tag.anzeige } : { position: i + 1, ...REST };
  });
}

export function emptyOwnPlan(name) {
  return {
    plan_id: "eigen", eigen: true, version: 1,
    anzeige: { titel: name, split: name, begruendung: null },
    block: { wochen: 8, deload_woche: 8, wochen_modifikatoren: [] },
    trainingstage: {},
    wochenmuster: Array.from({ length: 7 }, (_, i) => ({ position: i + 1, ...REST })),
  };
}

// Vorlage als Startpunkt kopieren
export function fromTemplate(plan, name) {
  const p = emptyOwnPlan(name);
  p.trainingstage = JSON.parse(JSON.stringify(plan.trainingstage || {}));
  p.wochenmuster = (plan.wochenmuster || []).map((w, i) => ({ ...w, position: i + 1 }));
  p.block = { ...(plan.block || p.block) };
  p.vorlage = plan.plan_id;
  return p;
}

// Neue ID für einen Trainingstag: T1, T2, …
export function nextDayId(plan) {
  let n = 1;
  while (plan.trainingstage[`T${n}`]) n++;
  return `T${n}`;
}

// ---------- Plan direkt bearbeiten (Plan-Reiter) ----------
// Wochenmuster nach einer Änderung auffrischen: Namen der Trainingstage übernehmen,
// Tage, die es nicht mehr gibt, werden Ruhetage. Aktive Erholung aus Vorlagen bleibt erhalten.
export function syncMuster(plan) {
  const wochenmuster = Array.from({ length: 7 }, (_, i) => {
    const w = plan.wochenmuster?.[i] || { position: i + 1, ...REST };
    const tag = w.vorlage && plan.trainingstage[w.vorlage];
    if (tag) return { position: i + 1, vorlage: w.vorlage, typ: "training", anzeige: tag.anzeige };
    return w.typ && w.typ !== "training" ? { ...w, position: i + 1, vorlage: null } : { position: i + 1, ...REST };
  });
  return { ...plan, wochenmuster };
}

// Wochentag i einem Trainingstag zuordnen (id) oder zum Ruhetag machen (null)
export function setWeekday(plan, i, id) {
  const wochenmuster = (plan.wochenmuster || []).map((w, k) => (k !== i ? w : id ? { ...w, vorlage: id, typ: "training" } : { position: i + 1, ...REST }));
  return syncMuster({ ...plan, wochenmuster });
}

// Zwei Wochentage tauschen (Drag-and-drop in der Woche): Einheit bzw. Ruhetag wandern mit.
export function swapWeekdays(plan, a, b) {
  if (a === b) return plan;
  const wochenmuster = Array.from({ length: 7 }, (_, i) => plan.wochenmuster?.[i] || { position: i + 1, ...REST });
  [wochenmuster[a], wochenmuster[b]] = [wochenmuster[b], wochenmuster[a]];
  return syncMuster({ ...plan, wochenmuster });
}

// Neuer, leerer Trainingstag
export function addTrainingDay(plan, name) {
  const id = nextDayId(plan);
  return { plan: { ...plan, trainingstage: { ...plan.trainingstage, [id]: { id, anzeige: name, uebungen: [], dauer_min_geschaetzt: 10 } } }, id };
}

// Vorlage in einen eigenen, bearbeitbaren Plan kopieren. Titel und Beschreibung der Vorlage bleiben.
export function editableCopy(tpl) {
  const p = fromTemplate(tpl, tpl.anzeige?.titel || "");
  p.anzeige = { ...p.anzeige, titel: tpl.anzeige?.titel, split: tpl.anzeige?.split, begruendung: tpl.anzeige?.begruendung, level_beschreibung: tpl.anzeige?.level_beschreibung };
  return p;
}
