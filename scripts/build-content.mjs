// Erzeugt aus content/v4 drei Dateien:
//   sql/03_import_content_v4.sql  – Import aller Pläne und Inhalte nach Supabase
//   sql/05_flexibler_plan.sql     – Spalte für den flexiblen Plan + Tauschdaten (Rotation, Übungsnamen)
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

// ---------- Vorschau ----------
const plan = read("02_trainingsplaene/fertige_plaene/gym/anfaenger_4tage.json");
const challenge = read("02_trainingsplaene/challenge_40_tage/challenge_40_tage.json");
const mental = read("03_mental_module/mental_module.json");
// Vorschau zeigt Donnerstag (4. Tag im Wochenmuster) als "heute"
const HEUTE = 3;
const tag = plan.trainingstage[plan.wochenmuster[HEUTE].vorlage];
const preview = {
  heuteIndex: HEUTE,
  plan: { titel: plan.anzeige.titel, split: plan.anzeige.split },
  heute: {
    name: tag.anzeige,
    dauer: tag.dauer_min_geschaetzt,
    uebungen: tag.uebungen.map((u) => ({ name: u.anzeige.uebung, saetze: u.anzeige.saetze_wdh, pause: u.pause.anzeige })),
  },
  woche: plan.wochenmuster.map((w) => ({ typ: w.typ, name: w.anzeige })),
  aufgabe: challenge.tage[HEUTE].mental_aufgabe.text,
  modul: [...mental.module].sort((a, b) => a.reihenfolge - b.reihenfolge)[0].anzeige,
};
writeFileSync(join(ROOT, "src/previewData.js"),
  "// Automatisch erzeugt mit: node scripts/build-content.mjs (Quelle: content/v4). Nicht von Hand bearbeiten.\n" +
  "export default " + JSON.stringify(preview, null, 2) + ";\n");
console.log("ok:", plans.length, "Pläne,", docs.length, "Dokumente,", Object.keys(tausch.uebungen).length, "Tauschübungen");
