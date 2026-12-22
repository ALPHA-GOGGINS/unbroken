// Mail-Vorschau: baut alle Mails mit Beispieldaten als HTML-Dateien, ohne etwas zu verschicken.
//   node scripts/mail-preview.mjs [zielordner]   (Standard: mail-preview/, nicht im Git)
// Außerdem: Vorlagen für die Supabase-Mails (Registrierung, Passwort) nach mail-templates/supabase/.
// Diese werden im Supabase-Dashboard unter Authentication → Emails eingefügt.
import fs from "node:fs";
import path from "node:path";
import { weeklyMail, reminderMail } from "../api/notify-cron.js";
import { buildEmail } from "../api/send-confirmation.js";
import { buildFeedbackMail } from "../api/send-feedback.js";
import { layout, para, label, rule } from "../api/_mail.js";

const out = process.argv[2] || "mail-preview";
fs.mkdirSync(out, { recursive: true });
const write = (name, html) => fs.writeFileSync(path.join(out, `${name}.html`), html);

// Beispieldaten (keine echten Personen)
const mod = (de, en, sde, sen) => ({ modul: { anzeige: { titel: { de, en }, untertitel: { de: sde, en: sen } }, lesezeit_min: { de: 2, en: 2 } } });
const sugg = { id: "x1", neu: true, ...mod("Motivation ist Wetter, Disziplin ist ein System", "Motivation Is Weather, Discipline Is a System", "Warum du aufhören solltest, auf den richtigen Moment zu warten", "Why you should stop waiting for the right moment") };
const status = [sugg, { id: "x2", neu: true, ...mod("Die 40-Prozent-Regel", "The 40 Percent Rule", "Dein erstes „Ich kann nicht mehr“ ist selten das letzte", "Your first \"I can't\" is rarely your last") }];
const userId = "00000000-0000-0000-0000-000000000000";

for (const l of ["de", "en"]) {
  const mottoText = l === "de" ? "Kein Puder. Keine Ausreden." : "No sugarcoat. No excuses.";
  write(`wochenmail-${l}`, weeklyMail({ l, userId, mottoText, mods: [], status, sugg, week: "2026-12-14", metrics: { "woche.erledigt": 3, "woche.geplant": 4, streak_tage: 12 } }).html);
  write(`wochenmail-voll-${l}`, weeklyMail({ l, userId, mods: [], status: [], sugg: null, week: "2026-12-14", metrics: { "woche.erledigt": 4, "woche.geplant": 4, streak_tage: 26 } }).html);
  write(`erinnerung-${l}`, reminderMail({ l, userId, mottoText, away: 5, body: l === "de" ? "Fünf Tage weg. Der Plan hat gewartet. Die Frage ist, worauf du wartest." : "Five days gone. The plan waited. The question is what you're waiting for." }).html);
  write(`warteliste-${l}`, buildEmail(l, 128).html);
}
write("kontakt-intern", buildFeedbackMail({
  label: "Support", mail: "person@example.com", text: "Beispielnachricht aus dem Kontaktformular.\nZweite Zeile.",
  rows: [["Art", "Support"], ["Von", "Beispiel <person@example.com>"], ["Sprache", "Deutsch"], ["Seite", "/plan"], ["Konto", "nicht angemeldet"]],
}));

// Supabase-Vorlagen: eine Mail auf Deutsch und Englisch, weil Supabase die Sprache bei der Registrierung nicht kennt.
const both = ({ heading, de, en, cta, eyebrow, preheader }) => layout({
  lang: "de", heading, eyebrow, tag: "Konto · Account", preheader,
  blocks: [para(de), rule(), label("English"), para(en)],
  cta: { href: "{{ .ConfirmationURL }}", label: cta },
  footer: "Du bekommst diese Mail, weil diese Adresse auf unbroken40.com verwendet wurde. Warst du das nicht, ignoriere sie. · You get this email because this address was used at unbroken40.com. If that wasn't you, ignore it.",
});
const tpl = {
  "registrierung-bestaetigen": both({
    heading: "Bestätige deine Adresse.", eyebrow: "Registrierung · Sign up", cta: "Bestätigen · Confirm",
    preheader: "Ein Klick, dann bist du drin. One click and you're in.",
    de: "Ein Klick, dann ist dein Konto aktiv. Danach wartet dein Plan.",
    en: "One click and your account is active. Then your plan is waiting.",
  }),
  "passwort-zuruecksetzen": both({
    heading: "Neues Passwort.", eyebrow: "Passwort · Password", cta: "Passwort setzen · Set password",
    preheader: "Link zum Zurücksetzen. Reset link.",
    de: "Über den Knopf setzt du ein neues Passwort. Der Link gilt nur kurz.",
    en: "Use the button to set a new password. The link expires soon.",
  }),
};
const tdir = "mail-templates/supabase";
fs.mkdirSync(tdir, { recursive: true });
for (const [name, html] of Object.entries(tpl)) {
  fs.writeFileSync(path.join(tdir, `${name}.html`), html);
  write(`supabase-${name}`, html);
}
console.log(`Vorschau in ${out}/, Supabase-Vorlagen in ${tdir}/`);
