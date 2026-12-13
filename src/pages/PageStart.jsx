import { useNavigate } from "react-router-dom";
import PhonePreview from "../PhonePreview";

export default function PageStart({ lang }) {
  const navigate = useNavigate();
  const de = lang === "de";

  return (
    <>
    <section className="hero">
      <h1 className="hero-title" aria-label="UNBROKEN">
        {"UNBROKEN".split("").map((ch, i) => (
          <span key={i} className="hero-char" aria-hidden="true" style={{ "--i": i }}><span>{ch}</span></span>
        ))}
      </h1>

      <div className="hero-grid">
        <p className="hero-lead">
          {de
            ? "Gebaut für Leute, die es leid sind, auf Motivation zu warten."
            : "Built for people done waiting on motivation."}
        </p>

        <div className="hero-side">
          <p className="hero-body">
            {de
              ? "Disziplin ist kein Talent. Sie ist eine Entscheidung, die du jeden Tag neu triffst. Unbroken gibt dir die Struktur dafür – kein Hype, keine leeren Versprechen."
              : "Discipline isn't a talent. It's a decision you make again every single day. Unbroken gives you the structure for it — no hype, no empty promises."}
          </p>

          <button className="hero-cta" onClick={() => navigate("/plan")}>
            <span>
              <span className="hero-cta-title" style={{ display:"block" }}>{de ? "JETZT STARTEN" : "START NOW"}</span>
              <span className="hero-cta-sub" style={{ display:"block" }}>{de ? "Dein persönlicher Trainingsplan" : "Your personal training plan"}</span>
            </span>
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
              <path d="M3 11h15M12 5l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
      </div>

      <div className="hero-foot">
        <span className="rule" />
        {de ? "DISZIPLIN. KEIN PUDER." : "DISCIPLINE. NO SUGARCOAT."}
      </div>
    </section>

    <section className="pp-section-wrap" aria-labelledby="pp-heading">
      <div className="pp-copy">
        <div className="t-label">{de ? "VORSCHAU · MEIN BEREICH" : "PREVIEW · MY AREA"}</div>
        <h2 id="pp-heading" className="pp-h2">
          {de ? "Du öffnest die App und weißt, was heute dran ist." : "Open the app and know exactly what today holds."}
        </h2>
        <p className="hero-body">
          {de
            ? "Dein Plan für heute, deine Woche und dein Fortschritt auf einen Blick. Tipp dich durch die Vorschau: Sätze abhaken, Woche ansehen, Fortschritt prüfen."
            : "Today's plan, your week and your progress at a glance. Tap through the preview: tick off sets, check your week, see your progress."}
        </p>
        <button className="hero-cta" onClick={() => navigate("/warteliste")}>
          <span>
            <span className="hero-cta-title" style={{ display:"block" }}>{de ? "AUF DIE WARTELISTE" : "JOIN THE WAITLIST"}</span>
            <span className="hero-cta-sub" style={{ display:"block" }}>{de ? "Kostenlos · Platz sichern zum Start" : "Free · Secure your spot for launch"}</span>
          </span>
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
            <path d="M3 11h15M12 5l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <p className="pp-disclaimer">{de ? "Beispieldaten. Die App ist noch in Entwicklung." : "Sample data. The app is still in development."}</p>
      </div>
      <PhonePreview lang={lang} />
    </section>
    </>
  );
}
