import WaitlistForm from "../WaitlistForm";
import MeinBereich from "../MeinBereich";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import PreviewShowcase from "../PreviewShowcase";
import PricingShowcase from "../PricingShowcase";
import { TIERS } from "../tiers";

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
  const location = useLocation();

  // Alte Preisseite (/preise, /pricing) springt hierher: #preise
  useEffect(() => {
    if (location.hash !== "#preise") return;
    const t = setTimeout(() => document.getElementById("preise")?.scrollIntoView({ behavior: "smooth", block: "start" }), 350);
    return () => clearTimeout(t);
  }, [location.hash]);

  const toPrices = () => document.getElementById("preise")?.scrollIntoView({ behavior: "smooth", block: "start" });
  const toForm = () => {
    const form = document.querySelector(".soon-form");
    form?.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => form?.querySelector("input")?.focus({ preventScroll: true }), 700);
  };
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

        <button type="button" className="soon-prices" onClick={toPrices}>
          <span className="soon-prices-from">{de ? `ab ${TIERS[0].price} im Monat` : `from ${TIERS[0].priceEn} a month`}</span>
          <span>{de ? "Preise ansehen" : "See pricing"}</span>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M7 2v10M3 8l4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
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

    <PricingShowcase lang={lang} onJoin={toForm} />
    </>
  );
}

export default function PagePlan({ lang, setLang, session, profile }) {
  const isAdmin = profile?.is_admin;

  // Admin sieht den echten Bereich, alle anderen weiterhin Coming Soon
  if (isAdmin) {
    return <MeinBereich key={profile.id} lang={lang} setLang={setLang} profile={profile} />;
  }

  return <ComingSoonPage lang={lang} />;
}
