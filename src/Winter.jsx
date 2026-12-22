import { WINTERZEIT } from "./winter";
import "./winter.css";

// Weihnachtsmütze für den Schriftzug. Sitzt schräg auf dem "U".
// fall: im Intro fällt sie von oben auf den Schriftzug.
export function Muetze({ fall = false, className = "" }) {
  if (!WINTERZEIT) return null;
  return (
    <span className={`xm-hat${fall ? " is-fall" : ""}${className ? ` ${className}` : ""}`} aria-hidden="true">
      <svg viewBox="0 0 100 78" width="100%" height="100%">
        <defs>
          <linearGradient id="xmRot" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#F0413A" />
            <stop offset="1" stopColor="#A5161C" />
          </linearGradient>
          <radialGradient id="xmFell" cx="0.4" cy="0.35" r="0.75">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="1" stopColor="#D9D6CF" />
          </radialGradient>
        </defs>
        <path d="M14 60 C 15 34, 36 10, 62 10 C 76 10, 88 20, 93 36 C 85 31, 77 31, 72 36 C 74 44, 77 52, 80 60 Z" fill="url(#xmRot)" />
        <path d="M30 56 C 33 38, 46 22, 62 16" stroke="rgba(255,255,255,0.16)" strokeWidth="3" fill="none" strokeLinecap="round" />
        <rect x="6" y="55" width="82" height="19" rx="9.5" fill="url(#xmFell)" />
        <circle cx="92" cy="40" r="8.5" fill="url(#xmFell)" />
      </svg>
    </span>
  );
}

// Flocken einmal würfeln, mit festem Zufall, damit es bei jedem Laden gleich ruhig aussieht
function baueFlocken() {
  const touch = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
  const anzahl = touch ? 22 : 40;
  let s = 7;
  const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  return Array.from({ length: anzahl }, () => {
    const dauer = 11 + r() * 13;            // s für einmal durchs Bild
    return {
      left: r() * 100,
      groesse: 2.5 + r() * 4.5,                 // px
      dauer,
      verzug: -r() * dauer,                 // negativ: schneit sofort überall
      wiegen: 3 + r() * 4,
      weite: 10 + r() * 26,
      deckkraft: 0.4 + r() * 0.45,
    };
  });
}

const FLOCKEN = WINTERZEIT ? baueFlocken() : [];

// Schneefall über allen Seiten. Nur CSS-Transform-Animationen (laufen auf dem
// Compositor, kein JS pro Frame), fängt keine Klicks ab, bei
// "Bewegung reduzieren" ganz aus (winter.css).
export function Schnee() {
  if (!WINTERZEIT) return null;
  return (
    <div className="xm-snow" aria-hidden="true">
      {FLOCKEN.map((f, i) => (
        <span key={i} className="xm-fall" style={{
          left: `${f.left}%`, width: f.groesse, height: f.groesse, opacity: f.deckkraft, "--w": `${f.weite}px`,
          animationDuration: `${f.dauer}s, ${f.wiegen}s`, animationDelay: `${f.verzug}s, ${f.verzug}s`,
        }} />
      ))}
    </div>
  );
}
