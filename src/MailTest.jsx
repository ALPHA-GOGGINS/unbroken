import { useState } from "react";
import { supabase } from "./supabase";

// Admin: jede Mail, die über Resend rausgeht, sofort an die eigene Adresse schicken und sehen, woran der Versand scheitert.
// Regel (CLAUDE.md): Jede neue Mail bekommt hier im selben PR einen Knopf und in api/notify-cron.js (TEST_MAILS) eine Art.
const MAILS = [
  { id: "woche", de: ["Wochenmail", "Montags, mit deinen echten Zahlen der letzten Woche."], en: ["Weekly email", "Mondays, with your real numbers from last week."] },
  { id: "erinnerung", de: ["Erinnerung nach 5 Tagen", "Kommt, wenn Mein Bereich 5 Tage nicht geöffnet wurde."], en: ["5-day reminder", "Sent when My Area hasn't been opened for 5 days."] },
  { id: "warteliste", de: ["Warteliste-Bestätigung", "Kommt direkt nach dem Eintragen auf die Warteliste."], en: ["Waitlist confirmation", "Sent right after joining the waitlist."] },
  { id: "kontakt", de: ["Kontakt-Weiterleitung", "So landet eine Nachricht aus dem Kontaktformular bei dir."], en: ["Contact forward", "How a contact form message reaches you."] },
];

const T = {
  de: {
    title: "Mails testen",
    hint: "Jeder Knopf schickt die Mail sofort an deine eigene Adresse. Nie an andere.",
    langLabel: "Sprache der Mail",
    mottoLabel: "Motto (Wochenmail, Erinnerung)",
    mottoOpts: [["konto", "Wie im Konto"], ["mit", "Mit"], ["ohne", "Ohne"]],
    mottoHint: "„Mit“ nimmt dein Motto, ohne eigenes ein Beispiel. „Ohne“ zeigt die Anregung, eins festzulegen.",
    send: "Senden",
    sending: "Wird gesendet …",
    sent: (to) => `Gesendet an ${to}. Schau in dein Postfach, auch im Spam-Ordner.`,
    failed: "Versand fehlgeschlagen.",
    service: "Antwort des Mail-Dienstes:",
    envMissing: "In Vercel fehlen Zugangsdaten für den Versand:",
    env: { SUPABASE_URL: "Supabase-Adresse für den Server", SUPABASE_SERVICE_ROLE_KEY: "Supabase-Server-Schlüssel", RESEND_API_KEY: "Resend-Schlüssel" },
    switchOn: "Schalter „Wöchentliche Mail“: an",
    switchOff: "Schalter „Wöchentliche Mail“: aus. Ohne ihn kommt montags nichts.",
    cronOn: "Automatischer Montagsversand: eingerichtet",
    cronOff: "Automatischer Montagsversand: Schlüssel fehlt in Vercel. Ohne ihn läuft montags nichts.",
    lastWeek: (d) => `Letzte Wochenmail laut System: ${d}`,
    never: "Laut System wurde dir noch nie eine Wochenmail geschickt.",
    noAccess: "Kein Zugriff. Bitte neu anmelden.",
  },
  en: {
    title: "Test emails",
    hint: "Each button sends the email to your own address right now. Never to anyone else.",
    langLabel: "Email language",
    mottoLabel: "Motto (weekly email, reminder)",
    mottoOpts: [["konto", "As in account"], ["mit", "With"], ["ohne", "Without"]],
    mottoHint: "“With” uses your motto, or a sample if you have none. “Without” shows the prompt to set one.",
    send: "Send",
    sending: "Sending …",
    sent: (to) => `Sent to ${to}. Check your inbox, including spam.`,
    failed: "Sending failed.",
    service: "Mail service response:",
    envMissing: "Vercel is missing credentials for sending:",
    env: { SUPABASE_URL: "Supabase address for the server", SUPABASE_SERVICE_ROLE_KEY: "Supabase server key", RESEND_API_KEY: "Resend key" },
    switchOn: "“Weekly email” switch: on",
    switchOff: "“Weekly email” switch: off. Without it nothing arrives on Monday.",
    cronOn: "Automatic Monday sending: set up",
    cronOff: "Automatic Monday sending: key missing in Vercel. Without it nothing runs on Monday.",
    lastWeek: (d) => `Last weekly email on record: ${d}`,
    never: "No weekly email has ever been recorded for you.",
    noAccess: "No access. Please sign in again.",
  },
};

export default function MailTest({ lang }) {
  const l = lang === "en" ? "en" : "de";
  const t = T[l];
  const [mailLang, setMailLang] = useState(l);
  const [mottoMode, setMottoMode] = useState("konto");
  const [busy, setBusy] = useState(null);
  const [res, setRes] = useState({});

  async function send(id) {
    setBusy(id);
    setRes((r) => ({ ...r, [id]: null }));
    let out;
    try {
      const { data } = await supabase.auth.getSession();
      const r = await fetch(`/api/notify-cron?test=1&mail=${id}&lang=${mailLang}${mottoMode !== "konto" ? `&motto=${mottoMode}` : ""}`, { headers: { Authorization: `Bearer ${data?.session?.access_token || ""}` } });
      const body = await r.json().catch(() => ({}));
      out = { status: r.status, ...body };
    } catch (e) {
      out = { status: 0, error: String(e.message || e) };
    }
    setRes((r) => ({ ...r, [id]: out }));
    setBusy(null);
  }

  const date = (d) => new Date(d + "T00:00:00").toLocaleDateString(l === "de" ? "de-DE" : "en-GB");
  return (
    <details className="mb-admin">
      <summary>{t.title}</summary>
      <div className="mb-engine mt-wrap">
        <p className="mb-dim mb-small">{t.hint}</p>
        <div className="mt-lang">
          <span className="mb-dim mb-small">{t.langLabel}</span>
          <div className="segmented" role="group" aria-label={t.langLabel}>
            {[["de", "DE"], ["en", "EN"]].map(([id, lab]) => (
              <button key={id} type="button" className={mailLang === id ? "is-on" : ""} aria-pressed={mailLang === id} onClick={() => setMailLang(id)}>{lab}</button>
            ))}
          </div>
        </div>
        <div className="mt-lang">
          <span className="mb-dim mb-small">{t.mottoLabel}</span>
          <div className="segmented" role="group" aria-label={t.mottoLabel}>
            {t.mottoOpts.map(([id, lab]) => (
              <button key={id} type="button" className={mottoMode === id ? "is-on" : ""} aria-pressed={mottoMode === id} onClick={() => setMottoMode(id)}>{lab}</button>
            ))}
          </div>
        </div>
        <p className="mb-dim mb-small">{t.mottoHint}</p>
        <ul className="mt-list">
          {MAILS.map((m) => {
            const [name, desc] = m[l];
            const r = res[m.id];
            return (
              <li key={m.id} className="mt-row">
                <div className="mt-head">
                  <div>
                    <div className="mt-name">{name}</div>
                    <div className="mb-dim mb-small">{desc}</div>
                  </div>
                  <button type="button" className="btn btn-ghost btn-sm" disabled={!!busy} onClick={() => send(m.id)}>{busy === m.id ? t.sending : t.send}</button>
                </div>
                {r && (
                  <ul className="mb-small mt-res">
                    {r.ok && <li>{t.sent(r.to)}</li>}
                    {r.status === 401 || r.status === 403 ? <li>{t.noAccess}</li> : null}
                    {r.missing?.length ? <li>{t.envMissing} {r.missing.map((k) => t.env[k] || k).join(", ")}</li> : null}
                    {!r.ok && r.status !== 401 && r.status !== 403 && !r.missing?.length && (
                      <li>{t.failed}{r.error ? <> {t.service} <span className="mb-dim">{r.error}</span></> : null}</li>
                    )}
                    {"schalter" in r && <li className="mb-dim">{r.schalter ? t.switchOn : t.switchOff}</li>}
                    {"cronSecret" in r && <li className="mb-dim">{r.cronSecret ? t.cronOn : t.cronOff}</li>}
                    {r.mailLog && <li className="mb-dim">{r.mailLog.woche ? t.lastWeek(date(r.mailLog.woche)) : t.never}</li>}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </details>
  );
}
