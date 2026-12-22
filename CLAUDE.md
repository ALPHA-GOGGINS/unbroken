# UNBROKEN — Projekt-Briefing für Claude Code

Diese Datei wird am Anfang jeder neuen Session automatisch gelesen. Sie ist das
Gedächtnis des Projekts: was UNBROKEN ist, was womit verbunden ist, und welche
Regeln nicht verletzt werden dürfen. Bei Unklarheit gilt diese Datei, nicht ein
Rückschluss aus dem Code allein — und sie sollte aktuell gehalten werden, wenn
sich etwas Grundlegendes ändert.

## Was UNBROKEN ist

Eine Fitness-/Disziplin-App: individuelle Trainingspläne (Anfänger,
Fortgeschritten, Hardcore, 40-Tage-Challenge), Tag-für-Tag-Freischaltung,
Streak-Tracking und "Mental Module" (Disziplin-Mindset-Texte), die sich
automatisch freischalten (z. B. nach einem verpassten Tag oder einer
Stagnationsphase). Tonalität bewusst hart/direkt ("Disziplin. Kein Puder."),
mit zwei Varianten pro Text: `standard` und `knallhart`.

- Live-Domain: **unbroken40.com**
- Sprache: Deutsch als Standard, Englisch per Toggle (`lang` Prop, `de`/`en`
  Ternaries im Code — keine i18n-Bibliothek)
- Noch **vor dem Launch** — reguläre Besucher sehen aktuell nur eine
  Coming-Soon-Seite mit Warteliste. Die eigentliche App existiert nur im
  Admin-Bereich (sichtbar wenn `profile.is_admin = true`), damit der Gründer
  (einziger Nutzer bisher) alles testen kann, bevor es live geht.

## Tech-Stack & verbundene Dienste

| Dienst | Wofür | Wo konfiguriert |
|---|---|---|
| **GitHub** (`ALPHA-GOGGINS/unbroken`) | Source of truth, Vercel deployt automatisch bei Push | — |
| **Vercel** | Hosting, Auto-Deploy von `main`, Serverless Functions unter `/api` | Vercel-Projekt-Settings, `vercel.json` |
| **Supabase** | Postgres-DB, Auth, Row Level Security | `src/supabase.js` liest `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` aus Vercel-Env |
| **Stripe** | Abo-Zahlungen (aktuell **Testmodus**, admin-only), 3 Preis-Tiers | `api/create-checkout-session.js`, `api/stripe-webhook.js`; Keys als Vercel-Env (`STRIPE_SECRET_KEY`, `STRIPE_PRICE_*`) |
| **Resend** | Transaktionale E-Mail (Warteliste-Bestätigung) | `api/send-confirmation.js`, `RESEND_API_KEY` in Vercel-Env |

Stack: React 19 + Vite, `react-router-dom` v7 (SPA), kein Redux/State-Lib —
Context/Props reichen bisher. PWA mit Service Worker (`public/sw.js`).

## Datenarchitektur (Supabase)

Content (Trainingspläne, Mental-Module, Regeln, Textbausteine, Ton-Varianten,
40-Tage-Challenge) liegt **nicht** in `public/` (wäre öffentlich abrufbar),
sondern in zwei Tabellen, gated per RLS nach `profile.tier`:

- `training_plans` — 30 Pläne, Unique-Key `(equipment, level, tage)`
- `content_docs` — 5 Dokumente (`doc_id`): `mental_module`, `regeln`,
  `textbausteine`, `ton_varianten`, `challenge_40_tage`, jeweils als `jsonb`

`profiles`-Tabelle: `tier` (0–3), `is_admin`, `language`, `tone`,
`zeitbudget_min`. **Wichtig:** `is_admin`/`tier` sind gegen Selbst-Erhöhung
per Browser geschützt — nicht über eine RLS-WITH-CHECK-Subquery (rekursiv,
sperrt dich aus!), sondern über einen `BEFORE UPDATE`-Trigger
(`schuetze_rollenfelder()`), der diese Felder zurücksetzt, außer der Write
kommt vom `service_role` (serverseitig, z. B. Stripe-Webhook).

`profile.tier` wird sowohl von echten Stripe-Zahlungen als auch vom
Admin-"Ansicht als Tier X"-Toggle gesetzt — für den Rest der App nicht zu
unterscheiden (siehe `src/tiers.js`, `hasAccess()`).

SQL-Migrationen liegen unter `sql/`. Bereits gegen die Live-DB ausgeführt:
RLS + Tabellen-Setup, 30 Pläne + 5 Content-Docs importiert.

## Tiers / Preismodell

Zentral definiert in `src/tiers.js` (einzige Quelle — Pricing-Seite,
Admin-Toggle, spätere Feature-Gates lesen von hier):

- **Recruit** (4,99€) — Trainingsplan, Tag-Freischaltung, Basis-Streak
- **Operator** (9,99€) — + Mental Module, erweitertes Tracking, Wochenrückblick, PDF-Export, Early Access
- **Unbroken** (14,99€) — + automatisierte Plan-Anpassung, persönliche Auswertungen, exklusive Challenges, Founding-Badge (nur 50 Plätze)

## Harte Regeln — nicht ohne Rücksprache brechen

1. **Impressum/Datenschutz bleiben aus.** Bewusst zurückgestellt — die Mutter
   des Gründers hat Bedenken wegen der "geleakten" Adresse. Keine echten
   Namen/Adressen in irgendeine Datei oder Commit schreiben. Dieses Thema erst
   anfassen, wenn der Nutzer es explizit wieder aufbringt.
2. **Admin-Bereich = Vorschau auf Kunden-Qualität.** Auch wenn aktuell nur der
   Gründer ihn sieht: er muss aussehen wie eine fertige, professionelle
   Kunden-Experience — nicht wie ein Dev-Dashboard. Referenz-Niveau:
   "Base44"-Qualität (sauber, animiert, durchdacht strukturiert).
3. **Niemals interne Referenz-Codes in der UI zeigen** — auch nicht im Admin-
   Bereich. Das heißt: keine Regel-IDs, keine Textbaustein-IDs (z. B. `DH01`,
   `CB03`), keine Modul-IDs (`M10`), keine Challenge-Vorlage-Codes (`U1`,
   `L1`), keine Wortzahlen/Trigger-Feldnamen als Rohdaten. Alles in
   menschenlesbare Labels übersetzen (z. B. `U1` → "Oberkörper A").
4. **Vollständig zweisprachig (DE/EN) — auch UI-Chrome.** Nicht nur Fließtext
   aus den Content-Dateien, sondern auch Überschriften, Labels, Tab-Namen,
   Hinweis-Boxen.
5. **Nicht direkt auf `main` pushen.** Feature-Branch → Commit → Push → PR.
   Der Nutzer merged nach Durchsicht (Ausnahme: reine Doku wie diese Datei,
   wenn explizit so vereinbart).
6. **Git-Attribution korrekt setzen** (ändert sich je nach Modell — siehe
   aktuelle System-Reminder-Vorgabe zu `Co-Authored-By`/`Claude-Session`).
   Niemals die private E-Mail-Adresse des Nutzers als Commit-Autor verwenden.

## Bekannter Zustand (Stand: siehe Git-Log)

- Bugfixes aus der "nichts lädt"-Krise sind gemergt: Onboarding-Flash-Bug,
  `home_gym`/`homegym`-Mismatch, Service-Worker-`Response.error()`-Crash,
  Vercel-Catch-all durch explizite Route-Whitelist ersetzt, Content von
  `public/` nach Supabase+RLS verschoben.
- **Admin-Content-Browser (`src/AdminContent.jsx`) ist in Arbeit.** Die
  aktuell gemergte Version (PR #4) wurde vom Nutzer explizit abgelehnt:
  wirkte unprofessionell/"copy paste", inkonsistent übersetzt, zeigte interne
  Codes und Wortzahlen roh an. Ein Rebuild (mit eigenem Icon-Set statt Emoji,
  Status-Dashboard, gruppierten Akkordeons, versteckten IDs) wurde einmal
  begonnen, ging aber durch einen Session-Abbruch verloren, bevor er
  committet wurde — **muss neu gebaut werden.**
- **`CB03`** (ein verwaister Textbaustein ohne verweisende Regel) soll laut
  Nutzer-Entscheidung gelöscht werden — sowohl aus der Importquelle als auch
  per gezieltem `UPDATE` gegen die bereits befüllte Produktions-DB. Noch
  nicht gegen die Live-Daten ausgeführt.
- Stripe-Checkout + Webhook sind implementiert, aber **Testmodus,
  admin-only** — Tiers sind öffentlich noch nicht kaufbar.
- Repo enthält Alt-Lasten aus manuellen Datei-Uploads: Duplikate wie
  `src/WaitlistForm (3).jsx`, `src/main (9).jsx`, eine leere
  `src/vercel.json` (Stray-Datei, nicht die echte im Root). Sollten bei
  Gelegenheit aufgeräumt werden — vorher mit dem Nutzer kurz abstimmen, falls
  unklar ist, welche Version aktuell ist.

## Handy-Vorschau mitziehen

Startseite und Warteliste zeigen eine klickbare Handy-Vorschau von "Mein Bereich"
(`src/PhonePreview.jsx`, `src/phone-preview.css`, Daten aus `src/previewData.js`,
erzeugt mit `node scripts/build-content.mjs`). **Jede sichtbare Änderung an
Mein Bereich (neuer Reiter, Farben, Flamme, Satzarten, Texte) muss im selben PR
auch in der Vorschau nachgezogen werden.** Beispielzahlen bleiben als
Beispieldaten gekennzeichnet.

## Mails: Testknopf für jede Mail

Alle Mails über Resend nutzen das gemeinsame Layout in `api/_mail.js`.
**Jede neue oder geänderte Mail bekommt im selben PR einen Testknopf** im
Admin-Bereich (Konto → „Mails testen“, `src/MailTest.jsx`) und eine Art in
`TEST_MAILS` / `testMail()` in `api/notify-cron.js`. Testmails gehen immer nur
an die eigene Adresse des eingeloggten Admins, nie an andere. Vorschau ohne
Versand: `node scripts/mail-preview.mjs`.

## Offene, noch nicht entschiedene Punkte

- Freischalt-Kadenz der Mental-Module: README sagt "alle 3 Tage", aber 12 von
  15 Modulen haben `freischalt_trigger: "start"` (sofort verfügbar) — Logik
  dafür existiert noch nicht, nur die Inhalte.
- Onboarding fehlen aktuell: 7-Tage-Plan-Option, Ton-/Zeitbudget-Abfrage,
  korrektes Mapping von "Erfahrene" auf `anfaenger`/`fortgeschritten`.
- Plan läuft als Reihenfolge (`src/engine/folge.js`): Eine verpasste Einheit
  bleibt offen und kommt am nächsten Trainingstag (oder freiwillig an einem
  Ruhetag) dran, höchstens eine Einheit pro Tag. Vergangene Tage seit der
  letzten erledigten Einheit lassen sich nachtragen (bis 7 Tage zurück).
- Tag-für-Tag-Freischaltsequenz, Workout-Logging, die eigentliche
  Regel-Engine (Wenn-Dann-Logik aus `regeln`) sind **noch nicht
  implementiert** — nur die Content-Bibliothek liegt in Supabase.
