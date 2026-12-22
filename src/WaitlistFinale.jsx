import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Embers } from "./PreviewShowcase";
import { RAENGE } from "./engine/rang.js";
import "./waitlist-finale.css";

// Abschluss der Startseite nach der Handy-Inszenierung: die Glut sammelt sich,
// 40 Tage glühen nacheinander auf, und alles läuft auf den Wartelisten-Knopf zu.
// Nur echte Angaben: 40-Tage-Challenge, drei Ausstattungen, Ränge aus engine/rang.js.

const DAYS = 40;
const LAST = RAENGE[RAENGE.length - 1];
const FIRST = RAENGE[0];

const COPY = {
  de: {
    kicker: "WARTELISTE · VOR DEM START",
    h: <>Du hast gesehen, was kommt.<br />Jetzt bist <em>du</em> dran.</>,
    lead: "UNBROKEN ist noch zu. Trag dich ein. Die Bestätigung kommt sofort, die nächste Mail am Tag, an dem es losgeht.",
    fuseFrom: "TAG 1",
    fuseTo: "TAG 40",
    facts: [
      { n: "40", unit: "TAGE", text: "Challenge mit einer Aufgabe für den Kopf an jedem Tag." },
      { n: "3", unit: "AUSSTATTUNGEN", text: "Gym, Home-Gym oder nur dein Körpergewicht." },
      { n: String(RAENGE.length), unit: "RÄNGE", text: `Vom ${FIRST.name.de} bis ${LAST.name.de}. Jeder einzeln verdient.` },
    ],
    cta: "AUF DIE WARTELISTE",
    ctaSub: "Kostenlos · Nur deine E-Mail",
    steps: ["E-Mail eintragen", "Bestätigung kommt sofort", "Startsignal per Mail zum Launch"],
  },
  en: {
    kicker: "WAITLIST · BEFORE LAUNCH",
    h: <>You've seen what's coming.<br />Now it's <em>your</em> move.</>,
    lead: "UNBROKEN isn't open yet. Get on the list. The confirmation lands right away, the next email on the day it launches.",
    fuseFrom: "DAY 1",
    fuseTo: "DAY 40",
    facts: [
      { n: "40", unit: "DAYS", text: "A challenge with a task for your mind every single day." },
      { n: "3", unit: "SETUPS", text: "Gym, home gym or just your bodyweight." },
      { n: String(RAENGE.length), unit: "RANKS", text: `From ${FIRST.name.en} to ${LAST.name.en}. Every one earned.` },
    ],
    cta: "JOIN THE WAITLIST",
    ctaSub: "Free · Just your email",
    steps: ["Enter your email", "Confirmation right away", "Launch signal on launch day"],
  },
};

export default function WaitlistFinale({ lang }) {
  const t = COPY[lang === "de" ? "de" : "en"];
  const navigate = useNavigate();
  const ref = useRef(null);
  const [lit, setLit] = useState(false);     // einmal gezündet, bleibt an
  const [inView, setInView] = useState(false); // Glut läuft nur, solange sichtbar

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      setInView(e.isIntersecting);
      if (e.isIntersecting && e.intersectionRatio > 0.18) setLit(true);
    }, { threshold: [0, 0.18], rootMargin: "80px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={ref} className={`wf${lit ? " is-lit" : ""}`} aria-labelledby="wf-heading">
      <div className="wf-bg" aria-hidden="true">
        <div className="wf-pool" />
        <Embers color="#FF7A1F" active={inView} />
      </div>

      <div className="wf-inner">
        <div className="wf-fuse" aria-hidden="true">
          <span className="wf-fuse-end">{t.fuseFrom}</span>
          <div className="wf-ticks">
            {Array.from({ length: DAYS }, (_, i) => (
              <i key={i} style={{ "--i": i }} className={i % 10 === 9 || i === 0 ? "is-mark" : undefined} />
            ))}
          </div>
          <span className="wf-fuse-end">{t.fuseTo}</span>
        </div>

        <div className="wf-kicker wf-rise" style={{ "--d": 0 }}><span className="wf-dot" />{t.kicker}</div>
        <h2 id="wf-heading" className="wf-h2 wf-rise" style={{ "--d": 1 }}>{t.h}</h2>
        <p className="wf-lead wf-rise" style={{ "--d": 2 }}>{t.lead}</p>

        <ul className="wf-facts">
          {t.facts.map((f, i) => (
            <li key={f.unit} className="wf-fact wf-rise" style={{ "--d": 3 + i }}>
              <div className="wf-fact-top"><b>{f.n}</b><span>{f.unit}</span></div>
              <p>{f.text}</p>
            </li>
          ))}
        </ul>

        <div className="wf-cta-wrap wf-rise" style={{ "--d": 6 }}>
          <span className="wf-cta-glow" aria-hidden="true" />
          <span className="wf-cta-ring" aria-hidden="true"><span /></span>
          <button type="button" className="hero-cta wf-cta" onClick={() => navigate("/warteliste")}>
            <span>
              <span className="hero-cta-title" style={{ display: "block" }}>{t.cta}</span>
              <span className="hero-cta-sub" style={{ display: "block" }}>{t.ctaSub}</span>
            </span>
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
              <path d="M3 11h15M12 5l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        <ol className="wf-steps wf-rise" style={{ "--d": 7 }}>
          {t.steps.map((s, i) => (
            <li key={s}><span>{String(i + 1).padStart(2, "0")}</span>{s}</li>
          ))}
        </ol>
      </div>
    </section>
  );
}
