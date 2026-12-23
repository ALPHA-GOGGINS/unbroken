// Schlanke Linien-Icons für "Mein Bereich" (24er Raster, Farbe über currentColor).

const P = {
  heute: <><path d="M13 3 5 13.5h6L10 21l8-10.5h-6z" /></>,
  woche: <><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /><circle cx="8.5" cy="14.5" r="1" fill="currentColor" /><circle cx="12" cy="14.5" r="1" fill="currentColor" /></>,
  fortschritt: <><path d="M4 20V4M4 20h16" /><path d="m7.5 15 4-4.5 3 3L20 7" /><path d="M16 7h4v4" /></>,
  kopf: <><path d="M12 5.5a3.5 3.5 0 0 0-6.6 1.7A3.5 3.5 0 0 0 4 13.4 3.5 3.5 0 0 0 7.5 19 3 3 0 0 0 12 19.5z" /><path d="M12 5.5a3.5 3.5 0 0 1 6.6 1.7A3.5 3.5 0 0 1 20 13.4 3.5 3.5 0 0 1 16.5 19 3 3 0 0 1 12 19.5z" /><path d="M12 5.5v14" /></>,
  plan: <><path d="m12 3 9 5-9 5-9-5z" /><path d="m3 12.5 9 5 9-5" /><path d="m3 16.5 9 5 9-5" opacity=".55" /></>,
  glocke: <><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></>,
  pokal: <><path d="M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5" /><path d="M12 14v3.5M8.5 20.5h7M9.5 17.5h5" /></>,
  haken: <><path d="m5 12.5 4.5 4.5L19 7.5" /></>,
  mond: <><path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" /></>,
  hantel: <><path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11" /></>,
  stern: <><path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" /></>,
  ziel: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" fill="currentColor" /></>,
  schild: <><path d="M12 3 5 6v5.5c0 4.3 3 7.7 7 9.5 4-1.8 7-5.2 7-9.5V6z" /></>,
  griff: <>{[6, 12, 18].map((y) => [9, 15].map((x) => <circle key={`${x}_${y}`} cx={x} cy={y} r="1.3" fill="currentColor" stroke="none" />))}</>,
  plus: <><path d="M12 5v14M5 12h14" /></>,
  zahnrad: <><circle cx="12" cy="12" r="3" /><path d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2 5.5 5.5" /><circle cx="12" cy="12" r="6.5" /></>,
  hoch: <><path d="m6 14 6-6 6 6" /></>,
  runter: <><path d="m6 10 6 6 6-6" /></>,
  tauschen: <><path d="M4 8h13l-3-3M20 16H7l3 3" /></>,
  entfernen: <><path d="M5 7h14M10 11v6M14 11v6M6.5 7l1 12.5h9L17.5 7M9.5 7V4.5h5V7" /></>,
  zurueck: <><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></>,
  schloss: <><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" /></>,
  verlauf: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  stoppuhr: <><circle cx="12" cy="13.5" r="7.5" /><path d="M12 13.5V9.5M10 2.5h4M12 2.5V6M18.5 6.5l1.5-1.5" /></>,
  play: <><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none" /></>,
  weiter: <><path d="M6 6v12l8.5-6z" fill="currentColor" stroke="none" /><path d="M18 6v12" /></>,
  minimieren: <><path d="m6 9 6 6 6-6" /></>,
  info: <><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5.5" /><circle cx="12" cy="7.8" r="1" fill="currentColor" stroke="none" /></>,
  rang: <><path d="m5 10 7-4 7 4" /><path d="m5 15 7-4 7 4" /><path d="m5 20 7-4 7 4" opacity=".55" /></>,
  stift: <><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></>,
  kamera: <><path d="M4 8.5h3l1.8-2.5h6.4L17 8.5h3v11H4z" /><circle cx="12" cy="13.5" r="3.5" /></>,
  abmelden: <><path d="M14 4.5H6.5v15H14" /><path d="M10.5 12H20M16.5 8.5 20 12l-3.5 3.5" /></>,
  medaille: <><circle cx="12" cy="15" r="5.5" /><path d="M8.5 10.5 6 3h4l2 5 2-5h4l-2.5 7.5" /><path d="m12 12.6.9 1.6 1.7.3-1.3 1.2.3 1.8-1.6-.9-1.6.9.3-1.8-1.3-1.2 1.7-.3z" fill="currentColor" stroke="none" /></>,
  person: <><circle cx="12" cy="8.5" r="4" /><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" /></>,
  sprache: <><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.5 2.6 3.5 5.4 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.4-3.5-8.5s1-5.9 3.5-8.5z" /></>,
  mail: <><rect x="3.5" y="5.5" width="17" height="13" rx="2.5" /><path d="m4.5 7 7.5 6 7.5-6" /></>,
  teller: <><circle cx="12.5" cy="12.5" r="6.5" /><circle cx="12.5" cy="12.5" r="3.2" opacity=".55" /><path d="M3.5 3.5v5.5a1.5 1.5 0 0 0 3 0V3.5M5 9v11.5M21 3.5c-1.6 1-2 3-2 5s.6 2.5 2 2.5v9.5" /></>,
  pfeil: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
  teilen: <><path d="M12 15V3.5M7.5 8 12 3.5 16.5 8" /><path d="M8 11H6v9.5h12V11h-2" /></>,
  einstellungen: <><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></>,
};

export function Icon({ name, size = 18, className = "", title }) {
  return (
    <svg className={`ub-icon ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden={title ? undefined : "true"} role={title ? "img" : undefined}>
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
