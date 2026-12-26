// Icons im Stil der Website (24er Raster, Farbe über currentColor): harte Ecken, gerade Enden,
// kräftiger Strich wie die Schrift, dazu je Icon höchstens ein gefülltes Detail. Namen wie bisher.

// Gefülltes Detail: Fläche statt Strich
const VOLL = { fill: "currentColor", stroke: "none" };

const P = {
  heute: <path d="M13.2 4.3 5.8 13.4h5.4L10.4 19.7 18.2 10.6h-5.7z" />,
  woche: <><path d="M4 5.5h16V20H4zM4 10h16M8.5 2.5V7M15.5 2.5V7" /><path {...VOLL} d="M13 13h4v4h-4z" /></>,
  fortschritt: <><path d="M4 3v17h17" /><path d="m7.5 15.5 4.5-5 3 3L20.5 7" /><path d="M15.5 6H21v5.5" /></>,
  kopf: <><path d="M8.5 21.5v-4H5.5v-4H3.4L6 8.8A6.6 6.6 0 0 1 12.6 3a6.6 6.6 0 0 1 6.6 6.6c0 2.7-1.2 4.4-2.7 6v5.9" /><circle {...VOLL} cx="12.6" cy="9.6" r="2.2" /></>,
  plan: <><path d="M9 4.5H5V21h14V4.5h-4M8.5 11.5h7M8.5 16h4.5" /><path {...VOLL} d="M9 2.5h6v4.5H9z" /></>,
  glocke: <><path d="M6 17v-6.5a6 6 0 0 1 12 0V17M3.5 17h17" /><path {...VOLL} d="M9.8 19.2h4.4v2.6H9.8z" /></>,
  pokal: <><path d="M7 3.5h10V9l-2.8 4.5H9.8L7 9zM7 5.5H3.5v3L7.5 11M17 5.5h3.5v3l-4 2.5M12 13.5V18" /><path {...VOLL} d="M7.5 17.5h9V21h-9z" /></>,
  haken: <path strokeWidth="2.4" d="m4 12.5 5.5 5.5L20.5 6.5" />,
  mond: <path d="M20.5 14.2A8.6 8.6 0 1 1 9.8 3.5a7.2 7.2 0 0 0 10.7 10.7z" />,
  hantel: <><path d="M8 12h8" /><path {...VOLL} d="M5.5 5.5H9v13H5.5zM15 5.5h3.5v13H15zM2 8.5h2.3v7H2zM19.7 8.5H22v7h-2.3z" /></>,
  stern: <path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" />,
  ziel: <><circle cx="12" cy="12" r="9" /><circle {...VOLL} cx="12" cy="12" r="3.8" /></>,
  schild: <><path d="M12 3 4.5 6v5.8c0 4.4 3.1 7.6 7.5 9.4 4.4-1.8 7.5-5 7.5-9.4V6z" /><path {...VOLL} d="M12 3v18.2c4.4-1.8 7.5-5 7.5-9.4V6z" /></>,
  griff: <path {...VOLL} d="M7.6 4.6h2.8v2.8H7.6zM13.6 4.6h2.8v2.8h-2.8zM7.6 10.6h2.8v2.8H7.6zM13.6 10.6h2.8v2.8h-2.8zM7.6 16.6h2.8v2.8H7.6zM13.6 16.6h2.8v2.8h-2.8z" />,
  plus: <path d="M12 4v16M4 12h16" />,
  zahnrad: <><path d="m12 2.7 8 4.65v9.3l-8 4.65-8-4.65v-9.3z" /><circle cx="12" cy="12" r="3.3" /></>,
  hoch: <path d="m5 15.5 7-7 7 7" />,
  runter: <path d="m5 8.5 7 7 7-7" />,
  tauschen: <path d="M3 9.5h17l-5.5-5.5M21 14.5H4L9.5 20" />,
  entfernen: <path d="M3.5 6.5h17M9 6.5V3.2h6v3.3M6 6.5V21h12V6.5M10 10.5v6.5M14 10.5v6.5" />,
  zurueck: <path d="m9.5 3.5-5 5 5 5M4.5 8.5H20V20H9" />,
  schloss: <><path d="M8 11V7.2a4 4 0 0 1 8 0V11" /><path {...VOLL} fillRule="evenodd" d="M4.5 10.5h15V21h-15zM11 13.5v4.5h2v-4.5z" /></>,
  verlauf: <><circle cx="12" cy="12" r="9" /><path d="M12 6.5V12l4 2.6" /></>,
  stoppuhr: <><circle cx="12" cy="13.8" r="7.6" /><path d="M12 14.5V9.3M18 7.2l2-2" /><path {...VOLL} d="M9 1.5h6v2.8H9z" /></>,
  play: <path {...VOLL} d="M7 4v16l13-8z" />,
  weiter: <path {...VOLL} d="M4.5 5v14l10.5-7zM16.5 5h3v14h-3z" />,
  minimieren: <path d="m5 8.5 7 7 7-7" />,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 10.8v6.4" /><path {...VOLL} d="M10.8 6.6h2.4V9h-2.4z" /></>,
  rang: <path d="m4.5 9.5 7.5-5 7.5 5M4.5 15l7.5-5 7.5 5M4.5 20.5l7.5-5 7.5 5" />,
  stift: <path d="M4 20v-4.5L15.5 4 20 8.5 8.5 20zM12.3 7.2l4.5 4.5" />,
  kamera: <><path d="M3 7h4.5L9 4h6l1.5 3H21v13H3z" /><circle cx="12" cy="13.2" r="3.6" /></>,
  abmelden: <path d="M13 3.5H5v17h8M10 12h10M15 6.5l5.5 5.5-5.5 5.5" />,
  medaille: <><path d="m7 2.5 5 7 5-7" /><circle cx="12" cy="15.3" r="5.9" /><circle {...VOLL} cx="12" cy="15.3" r="2.3" /></>,
  person: <><circle cx="12" cy="7.8" r="4.3" /><path d="M4 21.5V19l4-3.5h8l4 3.5v2.5" /></>,
  sprache: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><ellipse cx="12" cy="12" rx="4" ry="9" /></>,
  mail: <path d="M3 5h18v14H3zM3.5 6l8.5 7.5L20.5 6" />,
  teller: <path d="M4 3v6.5h7V3M7.5 3v18.5M16 21.5V3.5c3 1.5 4.2 4.8 4.2 10.5H16" />,
  pfeil: <path d="M3.5 12H19.5M13 5l7 7-7 7" />,
  teilen: <path d="M12 16V4M6.5 9 12 3.5 17.5 9M5 13v8h14v-8" />,
  einstellungen: <><path d="M3 7h18M3 17h18" /><path {...VOLL} d="M13.5 4h4v6h-4zM6.5 14h4v6h-4z" /></>,
};

export function Icon({ name, size = 18, className = "", title }) {
  return (
    <svg className={`ub-icon ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="butt" strokeLinejoin="miter" strokeMiterlimit="10" aria-hidden={title ? undefined : "true"} role={title ? "img" : undefined}>
      {title && <title>{title}</title>}
      {P[name]}
    </svg>
  );
}

// Flamme mit Farbverlauf. `an` = brennt, `stufe` 0–4 macht sie größer und heller.
export function FlameIcon({ an = true, stufe = 1, size = 22, className = "" }) {
  const id = `ubf${stufe}${an ? 1 : 0}`;
  return (
    <svg className={`ub-flame${an ? " is-an" : ""} ub-flame-s${stufe} ${className}`} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={stufe >= 4 ? "#FF3D7F" : "#FF4B3A"} />
          <stop offset=".55" stopColor="#FF8A1F" />
          <stop offset="1" stopColor={stufe >= 3 ? "#FFE27A" : "#FFC247"} />
        </linearGradient>
      </defs>
      {an ? (
        <>
          <path fill={`url(#${id})`} d="M12 2.2c.6 2.9 2.6 4.6 4.3 6.5 1.6 1.8 2.9 3.8 2.9 6.6A7.2 7.2 0 0 1 12 22.4a7.2 7.2 0 0 1-7.2-7.1c0-2.4 1-4.3 2.5-5.9.3 1.5 1 2.6 2.2 3.2-.3-3.6.7-7.3 2.5-10.4z" />
          <path fill="#FFF3D1" opacity=".9" d="M12 12.2c.4 1.4 1.4 2.2 2.1 3.1.6.8 1 1.6 1 2.6a3.1 3.1 0 0 1-6.2 0c0-1.5.8-2.6 1.8-3.4.1.6.4 1 .8 1.3-.1-1.3.1-2.5.5-3.6z" />
        </>
      ) : (
        <path fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" d="M12 2.2c.6 2.9 2.6 4.6 4.3 6.5 1.6 1.8 2.9 3.8 2.9 6.6A7.2 7.2 0 0 1 12 22.4a7.2 7.2 0 0 1-7.2-7.1c0-2.4 1-4.3 2.5-5.9.3 1.5 1 2.6 2.2 3.2-.3-3.6.7-7.3 2.5-10.4z" />
      )}
    </svg>
  );
}
