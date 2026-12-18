import WaitlistForm from "../WaitlistForm";
import MeinBereich from "../MeinBereich";
import PreviewShowcase from "../PreviewShowcase";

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

    <PreviewShowcase
      lang={lang}
      kicker={de ? "VORSCHAU" : "PREVIEW"}
      heading={de ? <>So sieht <em>Mein Bereich</em> aus.</> : <>This is <em>My Area</em>.</>}
      lead={de
        ? "Übungen, Tagesaufgabe und Mental-Module stammen aus einem echten Plan (Gym, Anfänger, 4 Tage). Scroll durch oder tipp dich direkt im Handy durch."
        : "Exercises, daily task and mental modules come from a real plan (gym, beginner, 4 days). Scroll through it or tap your way around the phone."}
    >
      <p className="pp-disclaimer">{de ? "Beispieldaten bei Flamme und Fortschritt." : "Sample data for flame and progress."}</p>
    </PreviewShowcase>
    </>
  );
}

export default function PagePlan({ lang, session, profile }) {
  const isAdmin = profile?.is_admin;

  // Admin sieht den echten Bereich, alle anderen weiterhin Coming Soon
  if (isAdmin) {
    return <MeinBereich lang={lang} profile={profile} />;
  }

  return <ComingSoonPage lang={lang} />;
}
