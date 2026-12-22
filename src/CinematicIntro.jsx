import { useState, useEffect } from "react";
import { Muetze } from "./Winter";

export default function CinematicIntro({ onDone }) {
  const [phase,   setPhase]   = useState(0);
  const [ready,   setReady]   = useState(false);
  const [leaving, setLeaving] = useState(false);
  const lines = ["NO EXCUSES.", "NO SHORTCUTS.", "UNBROKEN."];

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 400),
      setTimeout(() => setPhase(2), 1200),
      setTimeout(() => setPhase(3), 2000),
      setTimeout(() => setReady(true), 2600),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  const handleClick = () => { setLeaving(true); setTimeout(onDone, 700); };

  return (
    <div className={`intro${leaving ? " is-leaving" : ""}`}>
      {lines.map((line, i) => (
        <div key={i} className={`intro-line${i === 2 ? " is-final" : ""}${phase > i ? " is-on" : ""}`}>
          {i === 2 ? <span className="xm-host"><Muetze fall />{line}</span> : line}
        </div>
      ))}
      <button className={`intro-btn${ready ? " is-on" : ""}`} onClick={handleClick} aria-label="Weiter">
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M10 3 L10 17 M4 11 L10 17 L16 11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>
    </div>
  );
}
