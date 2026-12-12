import WaitlistForm from "../WaitlistForm";
import TrainingsplanView from "../TrainingsplanView";
import AdminContent from "../AdminContent";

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
            📋 TRAININGSPLAN — CONTENT-PAKET V3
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
            ? "Trainingspläne (30x), Mental-Module (15x), Wenn-Dann-Regeln (28x) und Textbausteine sind als Content-Paket v3 eingebaut. Tag-für-Tag-Freischaltung, Logging und Regel-Engine folgen als nächste Schritte."
            : "Training plans (30x), mental modules (15x), if-then rules (28x) and text blocks are built in as Content Package v3. Day-by-day unlocking, logging and the rules engine are the next steps."}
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
