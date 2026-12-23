import { useId } from "react";
import { scheibenJeSeite } from "./engine/stats.js";
import "./gear.css";

// Realistische Geräte für die Rekord-Ansicht (und die Handy-Vorschau), leicht von schräg rechts gesehen.
// Maße nach echten Geräten: Stange 2,2 m mit 50-mm-Hülsen, Bumper-Scheiben 450 mm (10 bis 25 kg),
// Wechselscheiben aus Stahl kleiner. Kurzhantel als Hex-Hantel, Kettlebell aus Guss.
// Bewegung nur über transform/opacity.

export const STANGE = { lh: 20, th: 25 };

const MM = 0.29; // Pixel je Millimeter
// Gewicht -> [Durchmesser mm, Dicke mm, Stahl?]
const PLATE = { 25: [450, 72, false], 20: [450, 60, false], 15: [450, 48, false], 10: [450, 36, false], 5: [228, 26, true], 2.5: [190, 20, true], 1.25: [160, 15, true] };
const SKEW = 0.24; // Ellipse der Stirnseite: Breite / Höhe

const fmt = (p) => String(p).replace(".", ",");

// Scheiben, die seit dem ersten Wert dazugekommen sind: nur wenn die alte Beladung innen noch genauso steckt
export function newPlates(now, then) {
  const same = then.length <= now.length && then.every((p, i) => now[i] === p);
  return now.map((_, i) => same && i >= then.length);
}

function Defs({ u }) {
  return (
    <defs>
      <linearGradient id={`${u}chrome`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#6d6b67" /><stop offset=".28" stopColor="#f2efe8" /><stop offset=".5" stopColor="#b9b6af" />
        <stop offset=".72" stopColor="#5c5a56" /><stop offset="1" stopColor="#2b2a28" />
      </linearGradient>
      <linearGradient id={`${u}shaft`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#55534f" /><stop offset=".35" stopColor="#cfccc5" /><stop offset=".6" stopColor="#8a8883" /><stop offset="1" stopColor="#2e2d2b" />
      </linearGradient>
      <pattern id={`${u}knurl`} width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="3" height="3" fill="none" /><path d="M0 0H3M0 0V3" stroke="#1a1a19" strokeWidth=".6" opacity=".55" />
      </pattern>
      <linearGradient id={`${u}rubber`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0c0c0c" /><stop offset=".18" stopColor="#3a3b3c" /><stop offset=".32" stopColor="#1d1e1f" />
        <stop offset=".75" stopColor="#141515" /><stop offset="1" stopColor="#060606" />
      </linearGradient>
      <radialGradient id={`${u}face`} cx=".42" cy=".38" r=".75">
        <stop offset="0" stopColor="#2c2d2e" /><stop offset=".7" stopColor="#171818" /><stop offset="1" stopColor="#0b0b0b" />
      </radialGradient>
      <linearGradient id={`${u}steel`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4a4946" /><stop offset=".25" stopColor="#bcb9b2" /><stop offset=".55" stopColor="#77756f" /><stop offset="1" stopColor="#262523" />
      </linearGradient>
      <radialGradient id={`${u}steelface`} cx=".4" cy=".35" r=".8">
        <stop offset="0" stopColor="#c9c6bf" /><stop offset=".6" stopColor="#7c7a75" /><stop offset="1" stopColor="#3a3936" />
      </radialGradient>
      <radialGradient id={`${u}shadow`} cx=".5" cy=".5" r=".5">
        <stop offset="0" stopColor="#000" stopOpacity=".75" /><stop offset="1" stopColor="#000" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${u}iron`} cx=".36" cy=".3" r=".85">
        <stop offset="0" stopColor="#4a4b4c" /><stop offset=".35" stopColor="#232425" /><stop offset=".8" stopColor="#111" /><stop offset="1" stopColor="#060606" />
      </radialGradient>
    </defs>
  );
}

// Ein Zylinder entlang der x-Achse von x0 bis x1 (x1 > x0), sichtbare Stirnseite bei `face`.
function Cyl({ x0, x1, cy, ry, band, face, faceX, children, className, style }) {
  const rx = ry * SKEW;
  return (
    <g className={className} style={style}>
      <path d={`M${x0} ${cy - ry} H${x1} A${rx} ${ry} 0 0 1 ${x1} ${cy + ry} H${x0} A${rx} ${ry} 0 0 1 ${x0} ${cy - ry} Z`} fill={band} />
      <ellipse cx={faceX} cy={cy} rx={rx} ry={ry} fill={face} />
      {children}
    </g>
  );
}

export function Barbell({ kg, startKg = kg, geraet = "lh", compact = false }) {
  const u = useId().replace(/:/g, "");
  const stange = STANGE[geraet] || 20;
  const side = scheibenJeSeite(kg, stange);
  const isNew = newPlates(side, scheibenJeSeite(startKg, stange));
  const W = 400, H = 190, cx = W / 2, cy = 92;
  const collar = 64, sleeveLen = 415 * MM; // innerer Bund, Hülsenlänge
  const total = side.reduce((a, p) => a + PLATE[p][1] * MM + 1, 0);
  const squeeze = total > sleeveLen - 10 ? (sleeveLen - 10) / total : 1;
  let off = collar + 6;
  const plates = side.map((p, i) => {
    const [d, t, steel] = PLATE[p];
    const r = { p, i, ry: (d / 2) * MM, w: t * MM * squeeze, steel, neu: isNew[i], off };
    off += r.w + 1;
    return r;
  });
  const sleeveR = 25 * MM, shaftR = 14 * MM;
  const end = collar + sleeveLen;
  const outer = plates[plates.length - 1];
  const plate = (r, dir) => {
    const a = dir > 0 ? cx + r.off : cx - r.off - r.w;
    const b = a + r.w;
    // Rechte Seite: Stirn außen (b). Linke Seite: Stirn zur Mitte (b) – beide Seiten zeigen nach rechts.
    const rx = r.ry * SKEW;
    const label = dir > 0 && r === outer && !r.steel;
    return (
      <Cyl key={`${dir}_${r.i}`} x0={a} x1={b} cy={cy} ry={r.ry} band={`url(#${u}${r.steel ? "steel" : "rubber"})`}
        face={`url(#${u}${r.steel ? "steelface" : "face"})`} faceX={b} className="rk-plate" style={{ "--i": r.i, "--dx": `${dir * 46}px` }}>
        {!r.steel && <ellipse cx={b} cy={cy} rx={rx * 0.9} ry={r.ry * 0.9} fill="none" stroke="rgba(255,255,255,.07)" strokeWidth="1.2" />}
        {!r.steel && <ellipse cx={b} cy={cy} rx={rx * 0.34} ry={r.ry * 0.34} fill="none" stroke="rgba(255,255,255,.06)" strokeWidth="1" />}
        <ellipse cx={b} cy={cy} rx={rx * (r.steel ? 0.42 : 0.22)} ry={r.ry * (r.steel ? 0.42 : 0.22)} fill={`url(#${u}chrome)`} opacity=".85" />
        {r.neu && <ellipse className="rk-plate-new" cx={b} cy={cy} rx={rx * 0.97} ry={r.ry * 0.97} />}
        {label && (
          <g transform={`translate(${b} ${cy}) scale(${SKEW} 1)`}>
            <text className="rk-plate-num" x="0" y={-r.ry * 0.5} textAnchor="middle" dominantBaseline="middle" fontSize={r.ry * 0.36}>{fmt(r.p)}</text>
            <text className="rk-plate-unit" x="0" y={r.ry * 0.56} textAnchor="middle" dominantBaseline="middle" fontSize={r.ry * 0.17}>KG</text>
          </g>
        )}
        {!label && !r.steel && r.w > 8 && (
          <text className="rk-plate-edge" x={a + r.w / 2} y={cy - r.ry * 0.62} textAnchor="middle" dominantBaseline="middle"
            transform={`rotate(-90 ${a + r.w / 2} ${cy - r.ry * 0.62})`}>{fmt(r.p)}</text>
        )}
      </Cyl>
    );
  };
  const trap = geraet === "th";
  return (
    <svg className={`rk-gear${compact ? " is-compact" : ""}`} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <Defs u={u} />
      <ellipse cx={cx} cy={cy + 70} rx={end + 6} ry="9" fill={`url(#${u}shadow)`} />
      {trap ? (
        <g>
          <path d={`M${cx - collar} ${cy} L${cx - 34} ${cy - 22} H${cx + 34} L${cx + collar} ${cy} L${cx + 34} ${cy + 22} H${cx - 34} Z`}
            fill="none" stroke={`url(#${u}shaft)`} strokeWidth="7" strokeLinejoin="round" />
          {[-1, 1].map((d) => <rect key={d} x={cx + d * 22 - 3.5} y={cy - 22} width="7" height="44" rx="3" fill={`url(#${u}shaft)`} />)}
          {[-1, 1].map((d) => <rect key={`k${d}`} x={cx + d * 22 - 3.5} y={cy - 14} width="7" height="28" fill={`url(#${u}knurl)`} />)}
        </g>
      ) : (
        <>
          <rect x={cx - collar} y={cy - shaftR} width={collar * 2} height={shaftR * 2} fill={`url(#${u}shaft)`} />
          <rect x={cx - collar + 12} y={cy - shaftR} width={collar * 2 - 24} height={shaftR * 2} fill={`url(#${u}knurl)`} />
        </>
      )}
      {/* Hülsen mit Bund */}
      {[-1, 1].map((d) => (
        <g key={`s${d}`}>
          <rect x={d > 0 ? cx + collar : cx - end} y={cy - sleeveR} width={sleeveLen} height={sleeveR * 2} fill={`url(#${u}chrome)`} />
          <Cyl x0={d > 0 ? cx + collar - 4 : cx - collar - 2} x1={d > 0 ? cx + collar + 2 : cx - collar + 4} cy={cy} ry={sleeveR * 1.9}
            band={`url(#${u}chrome)`} face={`url(#${u}steelface)`} faceX={d > 0 ? cx + collar + 2 : cx - collar + 4} />
        </g>
      ))}
      {[...plates].reverse().map((r) => plate(r, -1))}
      {plates.map((r) => plate(r, 1))}
      <ellipse cx={cx + end} cy={cy} rx={sleeveR * SKEW * 1.4} ry={sleeveR} fill={`url(#${u}steelface)`} />
    </svg>
  );
}

// Hex-Kurzhantel: Kopfgröße wächst mit dem Gewicht, Zahl auf dem Kopf (Gewicht je Hantel)
export function Dumbbell({ kg }) {
  const u = useId().replace(/:/g, "");
  const W = 400, H = 190, cx = W / 2, cy = 92;
  const across = Math.max(110, Math.min(260, 95 + 36 * Math.pow(Math.max(kg, 1), 0.45))); // mm über die Ecken
  const len = Math.max(60, Math.min(170, 30 + kg * 3.1)); // mm Kopflänge
  const hy = (across / 2) * MM * 1.35, hl = len * MM * 1.35, grip = 62;
  const rx = hy * SKEW;
  const head = (d) => {
    const a = d > 0 ? cx + grip : cx - grip - hl;
    const b = a + hl;
    const hex = (x) => [[0, -1], [0.87, -0.5], [0.87, 0.5], [0, 1], [-0.87, 0.5], [-0.87, -0.5]].map(([px, py]) => `${x + px * rx},${cy + py * hy}`).join(" ");
    return (
      <g key={d} className="rk-plate" style={{ "--i": 0, "--dx": `${d * 30}px` }}>
        <polygon fill={`url(#${u}rubber)`} points={[[a, -1, 0], [b, -1, 0], [b, -0.5, 0.87], [b, 0.5, 0.87], [b, 1, 0], [a, 1, 0], [a, 0.5, -0.87], [a, -0.5, -0.87]]
          .map(([x, py, px]) => `${x + px * rx},${cy + py * hy}`).join(" ")} />
        <path d={`M${a - 0.87 * rx} ${cy - hy * 0.5} H${b}`} stroke="rgba(255,255,255,.1)" strokeWidth="1" />
        <path d={`M${a - 0.87 * rx} ${cy + hy * 0.5} H${b}`} stroke="rgba(0,0,0,.7)" strokeWidth="1" />
        <polygon points={hex(b)} fill={`url(#${u}face)`} stroke="rgba(255,255,255,.06)" />
        <ellipse cx={b} cy={cy} rx={rx * 0.42} ry={hy * 0.42} fill={`url(#${u}chrome)`} opacity=".9" />
        {d > 0 && (
          <g transform={`translate(${b} ${cy}) scale(${SKEW} 1)`}>
            <text className="rk-plate-num" x="0" y={-hy * 0.62} textAnchor="middle" dominantBaseline="middle" fontSize={hy * 0.36}>{fmt(kg)}</text>
          </g>
        )}
      </g>
    );
  };
  return (
    <svg className="rk-gear" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <Defs u={u} />
      <ellipse cx={cx} cy={cy + hy + 8} rx={grip + hl + 10} ry="8" fill={`url(#${u}shadow)`} />
      <rect x={cx - grip - 2} y={cy - 6} width={grip * 2 + 4} height="12" rx="2" fill={`url(#${u}chrome)`} />
      <rect x={cx - grip + 12} y={cy - 6} width={grip * 2 - 24} height="12" fill={`url(#${u}knurl)`} />
      {head(-1)}{head(1)}
    </svg>
  );
}

// Guss-Kettlebell: Größe wächst mit dem Gewicht, Zahl auf dem Körper
export function Kettlebell({ kg }) {
  const u = useId().replace(/:/g, "");
  const r = Math.max(34, Math.min(62, 34 * Math.cbrt(Math.max(kg, 4) / 8)));
  const cx = 200, base = 168, cy = base - r * 0.92;
  const hw = r * 0.62, top = cy - r * 1.55;
  return (
    <svg className="rk-gear" viewBox="0 0 400 190" aria-hidden="true">
      <Defs u={u} />
      <ellipse cx={cx} cy={base + 4} rx={r * 1.15} ry="8" fill={`url(#${u}shadow)`} />
      <g className="rk-plate" style={{ "--i": 0, "--dx": "0px" }}>
        <path d={`M${cx - hw} ${cy - r * 0.55} C${cx - hw * 1.05} ${top}, ${cx + hw * 1.05} ${top}, ${cx + hw} ${cy - r * 0.55}`}
          fill="none" stroke={`url(#${u}iron)`} strokeWidth={r * 0.26} strokeLinecap="round" />
        <path d={`M${cx - hw} ${cy - r * 0.55} C${cx - hw * 1.05} ${top}, ${cx + hw * 1.05} ${top}, ${cx + hw} ${cy - r * 0.55}`}
          fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="1.5" strokeLinecap="round" transform="translate(-1 -3)" />
        <path d={`M${cx - r * 0.5} ${base} A${r} ${r} 0 1 1 ${cx + r * 0.5} ${base} Z`} fill={`url(#${u}iron)`} />
        <ellipse cx={cx - r * 0.35} cy={cy - r * 0.35} rx={r * 0.3} ry={r * 0.18} fill="rgba(255,255,255,.06)" transform={`rotate(-30 ${cx - r * 0.35} ${cy - r * 0.35})`} />
        <text className="rk-plate-num" x={cx} y={cy + r * 0.12} textAnchor="middle" dominantBaseline="middle" fontSize={r * 0.5}>{fmt(kg)}</text>
        <text className="rk-plate-unit" x={cx} y={cy + r * 0.5} textAnchor="middle" dominantBaseline="middle" fontSize={r * 0.18}>KG</text>
      </g>
    </svg>
  );
}
