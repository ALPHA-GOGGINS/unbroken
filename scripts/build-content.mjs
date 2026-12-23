// Erzeugt aus content/v4 drei Dateien:
//   sql/03_import_content_v4.sql  – Import aller Pläne und Inhalte nach Supabase
//   sql/05_flexibler_plan.sql     – Spalte für den flexiblen Plan + Tauschdaten (Rotation, Übungsnamen)
//   sql/07_eigene_plaene.sql      – Spalte für eigene Pläne + Übungsbibliothek (426 Übungen)
//   sql/07_eigene_plaene_kompakt.sql – dasselbe ohne Kommentare und Leerzeilen (für den Supabase-Editor)
//   sql/08_ausstattung.sql        – Korrektur Ausstattung: Bibliothek, Tausch, Vorlagen Gym/Körpergewicht (kompakt)
//   sql/10_muskelgruppen.sql      – Übungsbibliothek mit feineren Muskelgruppen (Lat, Rhomboiden, Bauch, Obliquen …)
//   sql/11_muskeln_sekundaer.sql  – Übungsbibliothek mit mitarbeitenden Muskeln je Übung (sek)
//   sql/14_muskelzuordnung.sql    – Übungsbibliothek v1.3: Haupt- und Nebenmuskeln für alle Übungen überarbeitet
//   src/engine/uebungsnamen.js   – Namen aller Übungen der Bibliothek für das Dashboard
//   src/previewData.js            – kleine Auswahl echter Inhalte für die Handy-Vorschau
// Aufruf: node scripts/build-content.mjs
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const C = join(ROOT, "content/v4");
const read = (p) => JSON.parse(readFileSync(join(C, p), "utf8"));
const dollar = (obj, tag) => {
  const s = JSON.stringify(obj);
  if (s.includes(`$${tag}$`)) throw new Error(`Trennzeichen $${tag}$ kommt im Inhalt vor`);
  return `$${tag}$${s}$${tag}$::jsonb`;
};

// ---------- SQL ----------
const plans = [];
for (const eq of ["bodyweight", "gym", "homegym"]) {
  for (const f of readdirSync(join(C, "02_trainingsplaene/fertige_plaene", eq)).sort()) {
    const d = read(`02_trainingsplaene/fertige_plaene/${eq}/${f}`);
    plans.push(`  ('${eq}', '${d.level}', ${d.tage_pro_woche}, ${d.tier ?? 1}, ${dollar(d, "pl")})`);
  }
}
const docs = [
  ["mental_module",     2, "03_mental_module/mental_module.json"],
  ["regeln",            1, "04_regeln/regeln.json"],
  ["textbausteine",     1, "05_textbausteine/textbausteine.json"],
  ["ton_varianten",     1, "06_ui_texte/ton_varianten.json"],
  ["ui_labels",         1, "06_ui_texte/ui_labels.json"],
  ["challenge_40_tage", 1, "02_trainingsplaene/challenge_40_tage/challenge_40_tage.json"],
].map(([id, tier, p]) => `  ('${id}', ${tier}, ${dollar(read(p), "cd")})`);

const sql = `-- UNBROKEN: Content-Paket v4 nach Supabase importieren (ersetzt v3).
-- Automatisch erzeugt mit: node scripts/build-content.mjs  (Quelle: content/v4)
-- Im Supabase SQL-Editor komplett ausfuehren. Idempotent: mehrfaches Ausfuehren aktualisiert nur die Daten.
-- Voraussetzung: Tabellen training_plans und content_docs aus 01_sicherheit_und_content.sql.

INSERT INTO training_plans (plan_id, equipment, level, tage, tier_min, daten)
SELECT equipment || '_' || level || '_' || tage || 'tage', equipment, level, tage, tier_min, daten
FROM (VALUES
${plans.join(",\n")}
) AS v(equipment, level, tage, tier_min, daten)
ON CONFLICT (plan_id)
DO UPDATE SET daten = EXCLUDED.daten, tier_min = EXCLUDED.tier_min, updated_at = now();

-- Kontrolle: muss 30 ergeben
SELECT count(*) AS plaene FROM training_plans;

INSERT INTO content_docs (doc_id, tier_min, daten)
SELECT doc_id, tier_min, daten
FROM (VALUES
${docs.join(",\n")}
) AS v(doc_id, tier_min, daten)
ON CONFLICT (doc_id)
DO UPDATE SET daten = EXCLUDED.daten, tier_min = EXCLUDED.tier_min, updated_at = now();

-- Kontrolle: muss 6 ergeben
SELECT count(*) AS inhalte FROM content_docs;
`;
writeFileSync(join(ROOT, "sql/03_import_content_v4.sql"), sql);

// ---------- Flexibler Plan ----------
// Kompakte Tauschdaten: Rotationspool je Slot und Profil + Anzeige der Übungen.
const slots = read("02_trainingsplaene/daten/slots.json").slots;
const db = read("02_trainingsplaene/daten/uebungsdatenbank.json").uebungen;
// fortgeschritten: Varianten, die nur für Fortgeschrittene und Grundübungen gedacht sind.
const tausch = { slots: {}, fortgeschritten: [], uebungen: {} };
const adv = new Set();
for (const [id, sl] of Object.entries(slots)) {
  tausch.slots[id] = {};
  for (const [prof, v] of Object.entries(sl.profile || {})) {
    if (v.rotation?.length) tausch.slots[id][prof] = v.rotation;
    (v.fortgeschritten || []).forEach((x) => x.id && adv.add(x.id));
  }
}
tausch.fortgeschritten = [...adv].sort();
const used = new Set(Object.values(tausch.slots).flatMap((p) => Object.values(p).flat()));
for (const id of [...used].sort()) {
  const u = db[id];
  if (!u) throw new Error(`Übung ${id} aus der Rotation fehlt in der Übungsdatenbank`);
  tausch.uebungen[id] = { anzeige: u.anzeige, hinweis: u.hinweis || null, einheit: u.einheit, pro_seite: !!u.pro_seite };
}
const sql05 = `-- UNBROKEN: Flexibler Plan (Regel-Engine passt den Trainingsplan an).
-- Automatisch erzeugt mit: node scripts/build-content.mjs  (Quelle: content/v4)
-- Einmal komplett im Supabase SQL-Editor ausfuehren. Mehrfaches Ausfuehren schadet nicht.
-- Voraussetzung: sql/04_mental_engine.sql wurde schon ausgefuehrt.

-- 1) Anpassungen je Nutzer (getauschte Uebungen, Saetze, Gewichte, Stufen, verschobene Tage, Vorschlaege)
alter table public.user_progress add column if not exists plan_anpassungen jsonb not null default '{}'::jsonb;

-- 2) Tauschdaten: Rotationspool je Slot und Ausstattung, Namen und Hinweise der Uebungen
INSERT INTO content_docs (doc_id, tier_min, daten)
VALUES ('plan_tausch', 1, ${dollar(tausch, "cd").replace(/[\u007f-\uffff]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"))})
ON CONFLICT (doc_id)
DO UPDATE SET daten = EXCLUDED.daten, tier_min = EXCLUDED.tier_min, updated_at = now();

-- Kontrolle: sollte eine Zeile mit plan_anpassungen und eine mit plan_tausch liefern
select column_name from information_schema.columns where table_name = 'user_progress' and column_name = 'plan_anpassungen'
union all
select doc_id from content_docs where doc_id = 'plan_tausch';
`;
writeFileSync(join(ROOT, "sql/05_flexibler_plan.sql"), sql05);

// ---------- Eigene Pläne: Übungsbibliothek ----------
// Quelle: content/uebungsbibliothek (v1.0, Obermenge der 146 Übungen aus v4). Abgeleitete
// Anzeige-Felder (muster_anzeige, level_anzeige …) fallen weg, der Code liest sie aus den Wörterbüchern.
const ascii = (s) => s.replace(/[\u007f-￿]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
const bibSrc = JSON.parse(readFileSync(join(ROOT, "content/uebungsbibliothek/uebungsbibliothek.json"), "utf8"));
const bib = {
  version: bibSrc.version,
  muskelgruppen: bibSrc.muskelgruppen,
  bewegungsmuster: bibSrc.bewegungsmuster,
  level: bibSrc.level,
  einheiten: bibSrc.einheiten,
  equipment: bibSrc.equipment,
  profile: Object.fromEntries(Object.entries(bibSrc.profile).map(([k, v]) => [k, { anzeige: v.anzeige, equipment: v.equipment }])),
  uebungen: {},
};
for (const u of Object.values(bibSrc.uebungen)) {
  bib.uebungen[u.uebung_id] = {
    anzeige: u.anzeige, hinweis: u.hinweis, muskeln: u.muskeln_anzeige,
    mg: u.muskelgruppe, ...(u.muskeln_sekundaer?.length ? { sek: u.muskeln_sekundaer } : {}), muster: u.muster, level: u.level, einheit: u.einheit, pro_seite: !!u.pro_seite,
    equipment: u.equipment, profile: u.profile,
  };
}
const fehlt = Object.keys(db).filter((id) => !bib.uebungen[id]);
if (fehlt.length) throw new Error(`Übungen aus v4 fehlen in der Bibliothek: ${fehlt.join(", ")}`);
if (JSON.stringify(bib).includes("$cd$")) throw new Error("Trennzeichen $cd$ kommt im Inhalt vor");
const n06 = Object.keys(bib.uebungen).length;
const sql06 = `-- UNBROKEN: Eigene Plaene bauen, Uebungen tauschen, Satzarten.
-- Automatisch erzeugt mit: node scripts/build-content.mjs  (Quelle: content/uebungsbibliothek)
-- Einmal komplett im Supabase SQL-Editor ausfuehren. Mehrfaches Ausfuehren schadet nicht.
-- Voraussetzung: sql/05_flexibler_plan.sql und sql/06_flamme.sql wurden schon ausgefuehrt.
-- Wenn der Editor beim Einfuegen Leerzeilen kaputt macht: sql/07_eigene_plaene_kompakt.sql nehmen.

-- 1) Selbst gebauter Plan je Nutzer (gleiches Format wie die fertigen Plaene)
alter table public.user_progress add column if not exists eigener_plan jsonb;

-- 2) Uebungsbibliothek v${bib.version}: ${n06} Uebungen mit Namen, Hinweisen, Muskelgruppe, Bewegungsmuster, Ausstattung
INSERT INTO content_docs (doc_id, tier_min, daten)
VALUES ('uebungsbibliothek', 1, $cd$${ascii(JSON.stringify(bib))}$cd$::jsonb)
ON CONFLICT (doc_id)
DO UPDATE SET daten = EXCLUDED.daten, tier_min = EXCLUDED.tier_min, updated_at = now();

-- Kontrolle: sollte zwei Zeilen liefern, "eigener_plan" und "uebungsbibliothek ${n06}"
select column_name as ergebnis from information_schema.columns where table_name = 'user_progress' and column_name = 'eigener_plan'
union all
select doc_id || ' ' || (select count(*) from jsonb_object_keys(daten->'uebungen')) from content_docs where doc_id = 'uebungsbibliothek';
`;
writeFileSync(join(ROOT, "sql/07_eigene_plaene.sql"), sql06);
// Kompakt: keine Kommentare, keine Leerzeilen, jede Anweisung auf einer Zeile.
const kompakt = sql06.split("\n").filter((z) => z.trim() && !z.trim().startsWith("--")).join("\n")
  .replace(/\n(?!(alter|INSERT|select) )/g, " ") + "\n";
writeFileSync(join(ROOT, "sql/07_eigene_plaene_kompakt.sql"), kompakt);

// Gerät für die Rekord-Ansicht: lh = Langhantel (Scheiben werden gezeichnet), th = Trap-Bar,
// kh = Kurzhanteln, kb = Kettlebell, leer = sonstiges/Körpergewicht.
const geraetOf = (u) => {
  const eq = u.equipment || [];
  return eq.includes("langhantel") ? "lh" : eq.includes("trap_bar") ? "th" : eq.includes("kurzhanteln") ? "kh" : eq.includes("kettlebell") ? "kb" : "";
};
const namen = Object.entries(bib.uebungen)
  .sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true }))
  .map(([id, u]) => `  ${JSON.stringify(id)}: [${JSON.stringify(u.anzeige.de)}, ${JSON.stringify(u.anzeige.en)}, ${JSON.stringify(u.einheit)}, ${JSON.stringify(geraetOf(u))}],`);
writeFileSync(join(ROOT, "src/engine/uebungsnamen.js"),
`// Automatisch erzeugt mit: node scripts/build-content.mjs (Quelle: content/uebungsbibliothek)
// uebung_id: [Name DE, Name EN, Einheit (wdh | sek | min), Gerät (lh | th | kh | kb | leer)]. IDs nie anzeigen, nur die Namen.
export const UEBUNGEN = {
${namen.join("\n")}
};
`);

// ---------- Ausstattung prüfen ----------
// Regeln (Entscheidung 15.12.): Im Studio keine Möbel und keine Haushaltsgegenstände, bei
// "Nur Körpergewicht" kein Zusatzgewicht (Rucksack, Wasserflaschen, Bücher). Bricht den Build ab,
// wenn Bibliothek, Vorlagen oder Tauschdaten dagegen verstoßen.
const NICHT_GYM = ["tuer", "sofa", "bett", "stuehle", "stabiler_tisch", "buecher", "rucksack", "glatter_boden"];
const NICHT_BW = ["rucksack", "buecher"];
const verbot = { gym: NICHT_GYM, bodyweight: NICHT_BW, homegym: [] };
const fehler = [];
for (const [id, u] of Object.entries(bib.uebungen)) {
  for (const prof of u.profile) if (u.equipment.some((t) => verbot[prof].includes(t))) fehler.push(`${id} im Profil ${prof}`);
}
const imProfil = (id, prof) => bib.uebungen[id]?.profile.includes(prof);
for (const eq of ["bodyweight", "gym", "homegym"]) {
  for (const f of readdirSync(join(C, "02_trainingsplaene/fertige_plaene", eq))) {
    const d = read(`02_trainingsplaene/fertige_plaene/${eq}/${f}`);
    for (const t of Object.values(d.trainingstage)) for (const e of t.uebungen) {
      [e.uebung_id, ...(e.stufen || []).map((s) => s.uebung_id)].forEach((id) => { if (!imProfil(id, eq)) fehler.push(`${id} in Vorlage ${eq}/${f}`); });
    }
  }
}
for (const [sid, p] of Object.entries(tausch.slots)) for (const [prof, ids] of Object.entries(p)) ids.forEach((id) => { if (!imProfil(id, prof)) fehler.push(`${id} im Tausch ${sid}/${prof}`); });
if (fehler.length) throw new Error(`Ausstattung passt nicht zum Profil:\n${fehler.join("\n")}`);

// ---------- Korrektur Ausstattung (sql/08) ----------
// Eine Anweisung je Zeile, keine Kommentare, nur ASCII: aktualisiert Bibliothek und die Vorlagen
// für Gym und Körpergewicht (die Tauschdaten aus sql/05 ändern sich dadurch nicht). Mehrfaches Ausführen schadet nicht.
const plan08 = [];
// Körpergewicht: ganze Vorlage (Übungen getauscht). Gym: nur die Ausstattungsliste der Vorlage.
for (const eq of ["bodyweight", "gym"]) {
  for (const f of readdirSync(join(C, "02_trainingsplaene/fertige_plaene", eq)).sort()) {
    const d = read(`02_trainingsplaene/fertige_plaene/${eq}/${f}`);
    if (eq === "gym") {
      plan08.push(`UPDATE training_plans SET daten = jsonb_set(daten, '{equipment_annahme}', $pl$${ascii(JSON.stringify(d.equipment_annahme))}$pl$::jsonb), updated_at = now() WHERE equipment = 'gym' AND level = '${d.level}' AND tage = ${d.tage_pro_woche};`);
      continue;
    }
    plan08.push(`UPDATE training_plans SET daten = $pl$${ascii(JSON.stringify(d))}$pl$::jsonb, updated_at = now() WHERE equipment = '${eq}' AND level = '${d.level}' AND tage = ${d.tage_pro_woche};`);
  }
}
const doc08 = (id, obj) => `INSERT INTO content_docs (doc_id, tier_min, daten) VALUES ('${id}', 1, $cd$${ascii(JSON.stringify(obj))}$cd$::jsonb) ON CONFLICT (doc_id) DO UPDATE SET daten = EXCLUDED.daten, tier_min = EXCLUDED.tier_min, updated_at = now();`;
const sql08 = [
  doc08("uebungsbibliothek", bib),
  ...plan08,
  "select 'bibliothek ' || (daten->>'version') as ergebnis from content_docs where doc_id = 'uebungsbibliothek' union all select 'vorlagen ' || count(*) from training_plans where equipment in ('bodyweight', 'gym') and updated_at > now() - interval '10 minutes';",
].join("\n") + "\n";
if (sql08.split("\n").some((z) => (z.match(/\$(cd|pl)\$/g) || []).length > 2)) throw new Error("Trennzeichen kommt im Inhalt vor");
writeFileSync(join(ROOT, "sql/08_ausstattung.sql"), sql08);

// ---------- Feinere Muskelgruppen (sql/10) ----------
// Nur die Übungsbibliothek: Rücken -> Lat/Rhomboiden, Rumpf -> Bauch/Obliquen, dazu Rotatoren, Abduktoren, Schienbein.
const sql10 = [
  doc08("uebungsbibliothek", bib),
  "select 'bibliothek ' || (daten->>'version') || ', lat: ' || (select count(*) from jsonb_each(daten->'uebungen') e where e.value->>'mg' = 'lat') as ergebnis from content_docs where doc_id = 'uebungsbibliothek';",
].join("\n") + "\n";
writeFileSync(join(ROOT, "sql/10_muskelgruppen.sql"), sql10);

// ---------- Mitarbeitende Muskeln je Übung (sql/11) ----------
// Übungsbibliothek mit "sek" (sekundäre Muskelgruppen) für die Figur in den Übungsdetails.
const sql11 = [
  doc08("uebungsbibliothek", bib),
  "select 'bibliothek ' || (daten->>'version') || ', mit sek: ' || (select count(*) from jsonb_each(daten->'uebungen') e where e.value ? 'sek') as ergebnis from content_docs where doc_id = 'uebungsbibliothek';",
].join("\n") + "\n";
writeFileSync(join(ROOT, "sql/11_muskeln_sekundaer.sql"), sql11);

// ---------- Muskelzuordnung v1.3 (sql/14) ----------
// Nebenmuskeln für alle Übungen überarbeitet (Rudern mit Lat und hinterer Schulter, Klimmzüge mit Rhomboiden …).
const sql14 = [
  doc08("uebungsbibliothek", bib),
  "select 'bibliothek ' || (daten->>'version') || ', mit sek: ' || (select count(*) from jsonb_each(daten->'uebungen') e where e.value ? 'sek') as ergebnis from content_docs where doc_id = 'uebungsbibliothek';",
].join("\n") + "\n";
writeFileSync(join(ROOT, "sql/14_muskelzuordnung.sql"), sql14);

// ---------- Vorschau ----------
// Klickbare Handy-Vorschau von "Mein Bereich" (src/PhonePreview.jsx) auf der Startseite und der Warteliste.
// Wichtig: Wenn sich "Mein Bereich" ändert, die Vorschau mitziehen (siehe CLAUDE.md).
const { moduleStatus } = await import("../src/engine/mental.js");
const plan = read("02_trainingsplaene/fertige_plaene/gym/anfaenger_4tage.json");
const challenge = read("02_trainingsplaene/challenge_40_tage/challenge_40_tage.json");
const mental = read("03_mental_module/mental_module.json");
// Vorschau zeigt Donnerstag (4. Tag im Wochenmuster) der 2. Woche als "heute", also Tag 11.
const HEUTE = 3;
const TAG_NR = 7 + HEUTE + 1;
const WOCHE = 2;
const tag = plan.trainingstage[plan.wochenmuster[HEUTE].vorlage];
const status = moduleStatus({ mods: mental.module, dayNr: TAG_NR, start: "2026-01-05", today: "2026-01-15" });
const erstes = status[0].modul;
// Auszug mit Fettdruck (Markdown), damit die Vorschau zeigt, wie Modultexte aussehen
const absaetze = (l) => erstes.text[l].split(/\n\n+/);
const auszug = (l) => { const a = absaetze(l); const i = a.findIndex((x) => x.startsWith("**")); return a.slice(Math.max(0, i), Math.max(0, i) + 2).join("\n\n"); };
const preview = {
  heuteIndex: HEUTE,
  tagNr: TAG_NR,
  woche: WOCHE,
  plan: {
    titel: plan.anzeige.titel,
    split: plan.anzeige.split,
    begruendung: plan.anzeige.begruendung,
    wochen: plan.block.wochen,
    deload: plan.block.deload_woche,
    hinweis: plan.block.wochen_modifikatoren.find((w) => w.woche === WOCHE)?.hinweis || null,
  },
  heute: {
    name: tag.anzeige,
    dauer: tag.dauer_min_geschaetzt,
    uebungen: tag.uebungen.map((u) => ({ name: u.anzeige.uebung, saetze: u.anzeige.saetze_wdh, anzahl: u.saetze, pause: u.pause.anzeige,
      mg: bib.uebungen[u.uebung_id]?.mg || null, sek: bib.uebungen[u.uebung_id]?.sek || [] })),
  },
  wochenplan: plan.wochenmuster.map((w) => ({ typ: w.typ, name: w.anzeige, dauer: w.typ === "training" ? plan.trainingstage[w.vorlage]?.dauer_min_geschaetzt ?? null : null })),
  aufgabe: challenge.tage[TAG_NR - 1].mental_aufgabe.text,
  module: status.slice(0, 7).map((s) => ({ titel: s.modul.anzeige.titel, untertitel: s.modul.anzeige.untertitel, lesezeit: s.modul.lesezeit_min, tag: s.tag, offen: s.open })),
  modulAuszug: { de: auszug("de"), en: auszug("en") },
  modulAnzahl: mental.module.length,
  // Muskel-Figur im Plan-Reiter: Muskelgruppen, Anzahl passender Übungen (Gym) und ein paar Beispiele je Gruppe
  muskeln: (() => {
    const gym = Object.values(bib.uebungen).filter((u) => (u.profile || []).includes("gym"))
      .sort((a, b) => a.level - b.level || a.anzeige.de.localeCompare(b.anzeige.de, "de"));
    const anzahl = {}, beispiele = {};
    for (const u of gym) {
      anzahl[u.mg] = (anzahl[u.mg] || 0) + 1;
      if ((beispiele[u.mg] ||= []).length < 4) beispiele[u.mg].push(u.anzeige);
    }
    return { gruppen: bib.muskelgruppen, anzahl, beispiele };
  })(),
};
writeFileSync(join(ROOT, "src/previewData.js"),
  "// Automatisch erzeugt mit: node scripts/build-content.mjs (Quelle: content/v4). Nicht von Hand bearbeiten.\n" +
  "export default " + JSON.stringify(preview, null, 2) + ";\n");
console.log("ok:", plans.length, "Pläne,", docs.length, "Dokumente,", Object.keys(tausch.uebungen).length, "Tauschübungen,", n06, "Übungen in der Bibliothek");
