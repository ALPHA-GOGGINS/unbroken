# Neue Icons aktiv schalten

Fertige Dateien im Look der Website (Mattschwarz, Off-White, Signal-Rot, harte Ecken).
Sie liegen nur hier und sind noch **nicht** in der App aktiv. Stand der Vorlage: Commit `492b39b`.

## Schritte

1. Alles aus `design/icons/public/` nach `public/` kopieren (gleiche Namen, überschreibt die alten;
   `favicon.ico` ist neu).
2. `design/icons/src/Icons.jsx` nach `src/Icons.jsx` kopieren. Icon-Namen, `Icon` und `FlameIcon`
   sind unverändert, an den Aufrufen ändert sich nichts. Wurde `src/Icons.jsx` seit `492b39b`
   geändert, nur das Objekt `P`, `VOLL` und die Strich-Attribute in `Icon` übernehmen.
3. In `index.html` vor der Zeile mit `/favicon.svg` ergänzen:
   `<link rel="icon" href="/favicon.ico" sizes="32x32" />`
4. `npm run build`, dann Startseite, Mein Bereich und Konto ansehen. Die Handy-Vorschau
   (`src/PhonePreview.jsx`) nutzt dieselbe `Icons.jsx` und zieht automatisch mit.

`manifest.json` passt schon (Namen und Größen sind gleich).

## Gut zu wissen

- Wer UNBROKEN schon auf dem iPhone-Homescreen hat, sieht das neue App-Icon meist erst nach
  Entfernen und erneutem Hinzufügen.
- WhatsApp, Discord usw. speichern das Link-Vorschaubild zwischen; es kann etwas dauern.
- Die Flamme und die Rang-Schilde sind bewusst unverändert.
- Einzelne Pfeile und Haken stehen direkt in den Seiten (z. B. `PageStart.jsx`, `WaitlistFinale.jsx`,
  `PricingShowcase.jsx`, `LanguagePrompt.jsx`) und haben noch runde Enden. Optional angleichen:
  `strokeLinecap="butt"`, `strokeLinejoin="miter"`, `strokeWidth="2"`.
- `node design/icons/build-app-icons.cjs` baut die Bilddateien neu (braucht Playwright).
