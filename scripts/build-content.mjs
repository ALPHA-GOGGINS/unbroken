// Erzeugt aus content/v4 zwei Dateien:
//   sql/03_import_content_v4.sql  – Import aller Pläne und Inhalte nach Supabase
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
console.log("ok:", plans.length, "Pläne,", docs.length, "Dokumente");
