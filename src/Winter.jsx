import { WINTERZEIT } from "./winter";
import "./winter.css";

// Weihnachtsmütze für den Schriftzug. Sitzt gerade auf dem "U", Spitze und
// Bommel hängen nach links unten.
// fall: im Intro fällt sie von oben auf den Schriftzug.
export function Muetze({ fall = false, className = "" }) {
  if (!WINTERZEIT) return null;
  return (
    <span className={`xm-hat${fall ? " is-fall" : ""}${className ? ` ${className}` : ""}`} aria-hidden="true">
      <svg viewBox="0 0 120 100" width="100%" height="100%">
        <defs>
          <linearGradient id="xmRot" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#F0413A" />
            <stop offset="1" stopColor="#A5161C" />
          </linearGradient>
          <linearGradient id="xmRotDunkel" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#8E1117" />
            <stop offset="1" stopColor="#C8221F" />
          </linearGradient>
          <radialGradient id="xmFell" cx="0.4" cy="0.35" r="0.75">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="1" stopColor="#D9D6CF" />
          </radialGradient>
        </defs>
        {/* Kopfteil, sitzt auf dem Buchstaben */}
        <path d="M28 70 C 28 38, 52 10, 78 10 C 102 10, 116 38, 114 70 Z" fill="url(#xmRot)" />
        {/* Fellrand über die ganze Breite des Buchstabens */}
        <rect x="20" y="64" width="100" height="22" rx="11" fill="url(#xmFell)" />
        {/* Spitze kippt nach links und hängt nach unten */}
        <path d="M80 10 C 58 9, 34 20, 21 40 C 14 50, 10 62, 9 78 L 19 79 C 21 60, 29 45, 42 35 C 54 26, 68 22, 84 21 Z" fill="url(#xmRotDunkel)" />
        <path d="M74 14 C 56 15, 38 25, 27 41" stroke="rgba(255,255,255,0.18)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <circle cx="13" cy="86" r="10" fill="url(#xmFell)" />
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
