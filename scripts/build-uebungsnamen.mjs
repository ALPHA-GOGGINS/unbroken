// Erzeugt src/engine/uebungsnamen.js aus der Übungsdatenbank (content/v4).
// Das Fortschritts-Dashboard braucht die Anzeigenamen auch für Übungen aus früheren Plänen.
// Aufruf: node scripts/build-uebungsnamen.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const db = JSON.parse(readFileSync(join(ROOT, "content/v4/02_trainingsplaene/daten/uebungsdatenbank.json"), "utf8"));
const rows = Object.values(db.uebungen)
  .map((u) => `  ${JSON.stringify(u.uebung_id)}: [${JSON.stringify(u.anzeige.de)}, ${JSON.stringify(u.anzeige.en)}, ${JSON.stringify(u.einheit)}],`);
writeFileSync(join(ROOT, "src/engine/uebungsnamen.js"),
`// Automatisch erzeugt mit: node scripts/build-uebungsnamen.mjs (Quelle: content/v4 Übungsdatenbank)
// uebung_id: [Name DE, Name EN, Einheit (wdh | sek | min)]. IDs nie anzeigen, nur die Namen.
export const UEBUNGEN = {
${rows.join("\n")}
};
`);
console.log(rows.length, "Übungen");
