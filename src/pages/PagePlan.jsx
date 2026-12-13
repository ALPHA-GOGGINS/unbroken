import WaitlistForm from "../WaitlistForm";
import TrainingsplanView from "../TrainingsplanView";
import AdminContent from "../AdminContent";
import PhonePreview from "../PhonePreview";

function CountdownBox({ value, label }) {
  return (
    <div className="countdown-box">
      <div className="countdown-value">{value}</div>
      <div className="countdown-label">{label}</div>
    </div>
  );
}

// COMING SOON – für alle außer Admin
function ComingSoonPage({ lang }) {
  const de = lang === "de";
  const units = de
    ? [["--","TAGE"],["--","STUNDEN"],["--","MINUTEN"]]
    : [["--","DAYS"],["--","HOURS"],["--","MINUTES"]];

  return (
    <>
    <div className="soon">
      <div>
        <h1 className="t-display soon-title">
          <span>COMING</span>
          <span>SOON.</span>
        </h1>

        <div className="rule" style={{ marginTop:32 }}/>

        <p className="t-lead soon-text">
          {de
            ? "Der Trainingsplan wird gerade fertiggestellt. Sobald das Startdatum feststeht, läuft hier der Countdown bis zum Launch."
            : "The training plan is being finalised. Once the launch date is set, the countdown will run right here."}
        </p>

        <div className="countdown">
          {units.map(([v,l]) => <CountdownBox key={l} value={v} label={l} />)}
        </div>

        <div className="status-line">
          {de ? "COUNTDOWN GEHT BALD LIVE" : "COUNTDOWN GOES LIVE SOON"}
        </div>
      </div>

      <div className="soon-form">
        <WaitlistForm lang={lang} compact />
      </div>
    </div>

    <section className="pp-section-wrap" aria-labelledby="soon-pp-heading">
      <div className="pp-copy">
        <div className="t-label">{de ? "VORSCHAU" : "PREVIEW"}</div>
        <h2 id="soon-pp-heading" className="pp-h2">
          {de ? "So sieht Mein Bereich aus." : "This is what My Area looks like."}
        </h2>
        <p className="hero-body">
          {de
            ? "Dein Plan für heute, deine Woche und dein Fortschritt. Die Übungen und die Tagesaufgabe stammen aus einem echten Plan (Gym, Anfänger, 4 Tage). Tipp dich durch."
            : "Today's plan, your week and your progress. The exercises and the daily task come from a real plan (gym, beginner, 4 days). Tap through it."}
        </p>
      </div>
      <PhonePreview lang={lang} />
    </section>
    </>
  );
}

// ADMIN-MODUL – nur für Admin sichtbar
function AdminModule({ lang, profile }) {
  const de = lang === "de";

  return (
    <div style={{ width:"100%" }}>
      <div className="admin-banner">
        <div className="t-label">
          ADMIN – BAUKASTEN
        </div>
        <p>
          {de
            ? "Testbereich für die App-Struktur. Normale Nutzer sehen nur die Coming-Soon-Seite mit Warteliste."
            : "Testing area for app structure. Regular users see only the Coming Soon page with waitlist."}
        </p>
      </div>

      <div className="page-head">
        <h1 className="t-h1">
          {de ? "STRUKTURPLANUNG" : "STRUCTURE PLANNING"}
        </h1>
        <div className="rule" />
      </div>

      <div className="admin-stack">
        <section className="panel">
          <div className="admin-card-title">
            📋 DEIN TRAININGSPLAN — CONTENT-PAKET V4
          </div>
          <TrainingsplanView lang={lang} profile={profile} />
        </section>

        <section className="panel">
          <AdminContent lang={lang} />
        </section>

        <section className="panel">
          <div className="admin-card-title">
            📊 MEIN RÜCKBLICK (TIER 2+)
          </div>
          <div className="admin-card-text">
            {de
              ? "Statistiken: Compliance (% Sessions gemacht), Streak (aktuelle Tage), Trends (Leistung über Zeit)."
              : "Stats: compliance (% sessions completed), streak (current days), trends (performance over time)."}
          </div>
        </section>

        <section className="panel">
          <div className="admin-card-title">
            ⚙️ EINSTELLUNGEN
          </div>
          <div className="admin-card-text">
            {de
              ? "Sprache, Benachrichtigungen, Account-Settings. (Sprache ist schon im separaten /settings-Bereich.)"
              : "Language, notifications, account settings. (Language is already in the separate /settings area.)"}
          </div>
        </section>
      </div>

      <div className="admin-banner" style={{ marginTop:32, marginBottom:0 }}>
        <div className="t-label">
          HINWEIS
        </div>
        <p>
          {de
            ? "Content-Paket v4 (zweisprachig) liegt im Repo unter content/v4. Nach dem Ausführen von sql/03_import_content_v4.sql in Supabase sind 30 Trainingspläne, 40-Tage-Challenge, 15 Mental-Module, 28 Regeln, 28 Textbausteine und die UI-Texte live. Tag-für-Tag-Freischaltung, Logging und Regel-Engine folgen als nächste Schritte."
            : "Content package v4 (bilingual) lives in the repo under content/v4. After running sql/03_import_content_v4.sql in Supabase, 30 training plans, the 40-day challenge, 15 mental modules, 28 rules, 28 text blocks and the UI texts are live. Day-by-day unlocking, logging and the rules engine are next."}
        </p>
      </div>
    </div>
  );
}

export default function PagePlan({ lang, session, profile }) {
  const de = lang === "de";
  const isAdmin = profile?.is_admin;

  // Admin sieht Baukasten, alle anderen sehen Coming Soon
  if (isAdmin) {
    return <AdminModule lang={lang} profile={profile} />;
  }

  return <ComingSoonPage lang={lang} />;
}
