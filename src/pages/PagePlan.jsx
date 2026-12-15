import WaitlistForm from "../WaitlistForm";
import MeinBereich from "../MeinBereich";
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
            ? "Dein Training für heute, deine Woche, dein Fortschritt, die Mental-Module und deine tägliche Flamme. Übungen, Tagesaufgabe und Module stammen aus einem echten Plan (Gym, Anfänger, 4 Tage). Tipp dich durch."
            : "Today's session, your week, your progress, the mental modules and your daily flame. Exercises, daily task and modules come from a real plan (gym, beginner, 4 days). Tap through it."}
        </p>
      </div>
      <PhonePreview lang={lang} />
    </section>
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
