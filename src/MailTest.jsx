import { useState } from "react";
import { supabase } from "./supabase";

// Admin: Wochenmail sofort an die eigene Adresse schicken und sehen, woran der Versand scheitert.
const T = {
  de: {
    title: "Wochenmail testen",
    hint: "Schickt dir die Wochenmail jetzt an deine Adresse. Geht nur an dich.",
    send: "Testmail an mich senden",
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
    title: "Test weekly email",
    hint: "Sends the weekly email to your address right now. Goes to you only.",
    send: "Send test email to me",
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
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState(null);

  async function send() {
    setBusy(true);
    setRes(null);
    try {
      const { data } = await supabase.auth.getSession();
      const r = await fetch("/api/notify-cron?test=1", { headers: { Authorization: `Bearer ${data?.session?.access_token || ""}` } });
      const body = await r.json().catch(() => ({}));
      setRes({ status: r.status, ...body });
    } catch (e) {
      setRes({ status: 0, error: String(e.message || e) });
    }
    setBusy(false);
  }

  const date = (d) => new Date(d + "T00:00:00").toLocaleDateString(l === "de" ? "de-DE" : "en-GB");
  return (
    <details className="mb-admin">
      <summary>{t.title}</summary>
      <div className="mb-engine">
        <p className="mb-dim mb-small">{t.hint}</p>
        <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={send}>{busy ? t.sending : t.send}</button>
        {res && (
          <ul className="mb-small" style={{ marginTop: 12 }}>
            {res.ok && <li>{t.sent(res.to)}</li>}
            {res.status === 401 || res.status === 403 ? <li>{t.noAccess}</li> : null}
            {res.missing?.length ? <li>{t.envMissing} {res.missing.map((k) => t.env[k] || k).join(", ")}</li> : null}
            {!res.ok && res.status !== 401 && res.status !== 403 && !res.missing?.length && (
              <li>{t.failed}{res.error ? <> {t.service} <span className="mb-dim">{res.error}</span></> : null}</li>
            )}
            {"schalter" in res && <li className="mb-dim">{res.schalter ? t.switchOn : t.switchOff}</li>}
            {"cronSecret" in res && <li className="mb-dim">{res.cronSecret ? t.cronOn : t.cronOff}</li>}
            {res.mailLog && <li className="mb-dim">{res.mailLog.woche ? t.lastWeek(date(res.mailLog.woche)) : t.never}</li>}
          </ul>
        )}
      </div>
    </details>
  );
}
