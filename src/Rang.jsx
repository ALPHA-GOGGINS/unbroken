// Gemeinsame Bausteine für Rang, Abzeichen und Profilbild. Genutzt vom Konto (src/Konto.jsx),
// vom Konto-Knopf oben rechts in der Navigation (src/AppRouter.jsx) und von der Handy-Vorschau (src/PhonePreview.jsx).
import { useEffect, useId, useState } from "react";
import { Icon, FlameIcon } from "./Icons";
import { RAENGE } from "./engine/rang.js";
import { lk } from "./lokal.js";
import "./rang.css";

// Rangabzeichen: Schild mit Metallverlauf. Winkel und Sterne wachsen mit dem Rang, der letzte trägt die Flamme.
export function RankEmblem({ idx = 0, size = 48, locked = false, className = "" }) {
  const uid = useId().replace(/:/g, "");
  const r = RAENGE[idx] || RAENGE[0];
  const [a, b] = r.farbe;
  const chev = Math.min(idx + 1, 3);
  const stars = idx >= 3 && idx < 7 ? idx - 2 : 0;
  const top = 33 - chev * 3;
  return (
    <svg className={`rk-emblem${locked ? " is-locked" : ""} ${className}`} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id={`g${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} />
        </linearGradient>
        <linearGradient id={`s${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".5" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M32 3 56 12v18c0 15-10 25-24 31C18 55 8 45 8 30V12z" fill={`url(#g${uid})`} />
      <path d="M32 7.5 52 15v15c0 12.6-8.2 21-20 26.4C20.2 51 12 42.6 12 30V15z" fill="#0B0B0B" fillOpacity=".82" />
      <path d="M32 3 56 12v18c0 2-.2 4-.6 5.8C47 25 39 20 32 20S17 25 8.6 35.8C8.2 34 8 32 8 30V12z" fill={`url(#s${uid})`} opacity=".5" />
      {idx === 7 ? (
        <path transform="translate(19 14) scale(1.1)" fill={`url(#g${uid})`} d="M12 2.2c.6 2.9 2.6 4.6 4.3 6.5 1.6 1.8 2.9 3.8 2.9 6.6A7.2 7.2 0 0 1 12 22.4a7.2 7.2 0 0 1-7.2-7.1c0-2.4 1-4.3 2.5-5.9.3 1.5 1 2.6 2.2 3.2-.3-3.6.7-7.3 2.5-10.4z" />
      ) : (
        <g fill="none" stroke={`url(#g${uid})`} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round">
          {Array.from({ length: chev }, (_, i) => <path key={i} d={`M21 ${top + i * 8 + 6} 32 ${top + i * 8} 43 ${top + i * 8 + 6}`} />)}
        </g>
      )}
      {stars > 0 && (
        <g fill={`url(#g${uid})`}>
          {Array.from({ length: stars }, (_, i) => {
            const x = 32 + (i - (stars - 1) / 2) * 7.5;
            return <circle key={i} cx={x} cy={15.5} r="2.3" />;
          })}
        </g>
      )}
    </svg>
  );
}

// Farbe und Symbol je Abzeichen-Gruppe
const MEDAILLE = {
  einheiten: { farbe: "#FF7A1F", icon: "hantel" },
  serie: { farbe: "#FF4B3A", icon: "ziel" },
  woche: { farbe: "#4DA3FF", icon: "haken" },
  rekord: { farbe: "#FFC247", icon: "pokal" },
  saetze: { farbe: "#3DDC84", icon: "stern" },
  volumen: { farbe: "#A9B4C2", icon: "fortschritt" },
  flamme: { farbe: "#FF8A1F", icon: "flamme" },
  modul: { farbe: "#A78BFA", icon: "kopf" },
  kopf: { farbe: "#C084FC", icon: "schild" },
};

// Abzeichen als Münze. Gesperrt: dunkel, mit Fortschrittsring.
export function Medal({ gruppe, erreicht, anteil = 0, size = 64, className = "" }) {
  const m = MEDAILLE[gruppe] || MEDAILLE.einheiten;
  const c = 2 * Math.PI * 29;
  return (
    <span className={`rk-medal${erreicht ? " is-on" : ""} ${className}`} style={{ "--mc": m.farbe, width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 64 64" width={size} height={size}>
        <circle cx="32" cy="32" r="29" className="rk-medal-track" />
        {erreicht
          ? <circle cx="32" cy="32" r="29" className="rk-medal-rim" />
          : anteil > 0 && <circle cx="32" cy="32" r="29" className="rk-medal-prog" strokeDasharray={`${c * anteil} ${c}`} transform="rotate(-90 32 32)" />}
        <circle cx="32" cy="32" r="23" className="rk-medal-face" />
      </svg>
      <span className="rk-medal-ic">
        {m.icon === "flamme" ? <FlameIcon an={erreicht} stufe={3} size={Math.round(size * 0.36)} /> : <Icon name={m.icon} size={Math.round(size * 0.34)} />}
      </span>
      {!erreicht && <span className="rk-medal-lock"><Icon name="schloss" size={Math.max(9, Math.round(size * 0.17))} /></span>}
    </span>
  );
}

const initialen = (name) => (name || "").trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "U";

// Profilbild mit Rangring. `anteil` füllt den Ring bis zum nächsten Rang.
export function Avatar({ name, bild, idx = 0, anteil = 0, size = 44, ring = true, className = "" }) {
  const [a, b] = (RAENGE[idx] || RAENGE[0]).farbe;
  return (
    <span className={`rk-avatar${ring ? " has-ring" : ""} ${className}`} style={{ "--ra": a, "--rb": b, "--rp": anteil, width: size, height: size, fontSize: size * 0.36 }} aria-hidden="true">
      <span className="rk-avatar-in">
        {bild ? <img src={bild} alt="" draggable="false" /> : <span className="rk-avatar-txt">{initialen(name)}</span>}
      </span>
    </span>
  );
}

// ---------- Konto-Knopf oben rechts in der Navigation ----------
// Mein Bereich rechnet Rang und Punkte aus und legt eine kleine Zusammenfassung hier ab,
// damit der Knopf im Seitenkopf auf jeder Seite dasselbe zeigt. Ohne Stand: Name aus dem Konto, erster Rang.
const ME_KEY = "ub_me";
const ME_EVENT = "ub-me";
const readMe = () => {
  try {
    const me = JSON.parse(localStorage.getItem(lk(ME_KEY)) || "null");
    if (me) return me;
    const k = JSON.parse(localStorage.getItem(lk("ub_konto")) || "null");
    return { name: k?.name || "", bild: k?.bild || null, idx: 0, anteil: 0 };
  } catch { return { name: "", bild: null, idx: 0, anteil: 0 }; }
};

export function publishMe(me) {
  const prev = readMe();
  if (prev && prev.name === me.name && prev.bild === me.bild && prev.idx === me.idx && Math.abs((prev.anteil || 0) - (me.anteil || 0)) < 0.001) return;
  try { localStorage.setItem(lk(ME_KEY), JSON.stringify(me)); } catch { /* Bild zu groß: ohne Bild merken */
    try { localStorage.setItem(lk(ME_KEY), JSON.stringify({ ...me, bild: null })); } catch { /* egal */ }
  }
  window.dispatchEvent(new CustomEvent(ME_EVENT, { detail: me }));
}

export function useMe() {
  const [me, setMe] = useState(readMe);
  useEffect(() => {
    const on = (e) => setMe(e.detail || readMe());
    const onStore = (e) => { if (e.key === lk(ME_KEY)) setMe(readMe()); };
    window.addEventListener(ME_EVENT, on);
    window.addEventListener("storage", onStore);
    return () => { window.removeEventListener(ME_EVENT, on); window.removeEventListener("storage", onStore); };
  }, []);
  return me;
}
