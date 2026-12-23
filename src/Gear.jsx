import { useId } from "react";
import { scheibenJeSeite } from "./engine/stats.js";
import "./gear.css";

// Realistische Geräte für die Rekord-Ansicht (und die Handy-Vorschau) in Seitenansicht wie beim Beladen.
// Maße nach echten Geräten: 29-mm-Stange, Bund, 50-mm-Hülse (415 mm), Bumper-Scheiben 450 mm (10 bis 25 kg),
// Wechselscheiben aus Stahl kleiner. Kurzhantel als Hex-Hantel, Kettlebell aus Guss.
// Bewegung nur über transform/opacity.

export const STANGE = { lh: 20, th: 25 };

// Gewicht -> [Durchmesser mm, Dicke mm, Stahl?]
const PLATE = { 25: [450, 72, false], 20: [450, 60, false], 15: [450, 48, false], 10: [450, 36, false], 5: [228, 26, true], 2.5: [190, 20, true], 1.25: [160, 15, true] };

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
      <linearGradient id={`${u}rubber`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#0d0d0d" /><stop offset=".22" stopColor="#2f3031" /><stop offset=".5" stopColor="#202122" />
        <stop offset=".85" stopColor="#141515" /><stop offset="1" stopColor="#080808" />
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

// Langhantel in Seitenansicht, eine Seite groß (wie beim Beladen): Stange kommt von links, dann Bund,
// dann die 50-mm-Hülse. Die Scheiben stecken auf der Hülse, die Hülse schaut hinten wieder heraus.
// Maße: Scheiben 450 mm (Bumper, 10–25 kg), Wechselscheiben aus Stahl kleiner, Hülse 415 mm.
export function Barbell({ kg, startKg = kg, geraet = "lh", compact = false }) {
  const u = useId().replace(/:/g, "");
  const stange = STANGE[geraet] || 20;
  const side = scheibenJeSeite(kg, stange);
  const isNew = newPlates(side, scheibenJeSeite(startKg, stange));
  const k = 0.31; // Pixel je mm
  const W = 400, H = 176, cy = 80;
  const sleeveLen = 415 * k, sleeveR = 25 * k, shaftR = 14.5 * k, collarR = 37 * k, collarW = 30 * k;
  const total = side.reduce((a, p) => a + PLATE[p][1] * k + 1.2, 0);
  const squeeze = total > sleeveLen - 12 ? (sleeveLen - 12) / total : 1;
  const sleeveX = 128, end = sleeveX + sleeveLen;
  let x = sleeveX + 1;
  const plates = side.map((p, i) => {
    const [d, t, steel] = PLATE[p];
    const r = { p, i, x, w: t * k * squeeze, h: d * k, steel, neu: isNew[i] };
    x += r.w + 1.2;
    return r;
  });
  return (
    <svg className={`rk-gear${compact ? " is-compact" : ""}`} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <Defs u={u} />
      <defs>
        <linearGradient id={`${u}fade`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".55" stopColor="#fff" stopOpacity="1" /></linearGradient>
        <mask id={`${u}m`}><rect x="0" y="0" width={sleeveX} height={H} fill={`url(#${u}fade)`} /><rect x={sleeveX} y="0" width={W} height={H} fill="#fff" /></mask>
      </defs>
      <ellipse cx={(sleeveX + end) / 2 + 6} cy={cy + 225 * k + 8} rx={sleeveLen * 0.75} ry="7" fill={`url(#${u}shadow)`} />
      <g mask={`url(#${u}m)`}>
        {/* Stange mit Rändelung */}
        <rect x="-4" y={cy - shaftR} width={sleeveX - collarW + 6} height={shaftR * 2} fill={`url(#${u}shaft)`} />
        {geraet !== "th" && <rect x="-4" y={cy - shaftR} width={sleeveX - collarW - 26} height={shaftR * 2} fill={`url(#${u}knurl)`} />}
      </g>
      {/* Bund */}
      <rect x={sleeveX - collarW} y={cy - collarR} width={collarW} height={collarR * 2} rx="2" fill={`url(#${u}chrome)`} />
      <rect x={sleeveX - collarW} y={cy - collarR} width="1.2" height={collarR * 2} fill="rgba(0,0,0,.45)" />
      {/* Hülse bis zur Endkappe */}
      <rect x={sleeveX} y={cy - sleeveR} width={sleeveLen} height={sleeveR * 2} fill={`url(#${u}chrome)`} />
      <rect x={end - 3} y={cy - sleeveR} width="3" height={sleeveR * 2} rx="1.2" fill="#3a3936" />
      {/* Scheiben */}
      {plates.map((r) => (
        <g key={r.i} className="rk-plate" style={{ "--i": r.i, "--dx": "42px" }}>
          <rect x={r.x} y={cy - r.h / 2} width={r.w} height={r.h} rx={Math.min(3, r.w / 3)} fill={`url(#${u}${r.steel ? "steel" : "rubber"})`} stroke="rgba(0,0,0,.85)" strokeWidth=".8" />
          <rect x={r.x + 0.8} y={cy - r.h / 2 + 1} width={Math.max(0.6, r.w * 0.14)} height={r.h - 2} rx=".6" fill="rgba(255,255,255,.08)" />
          {r.neu && <rect className="rk-plate-new" x={r.x - 0.6} y={cy - r.h / 2 - 0.6} width={r.w + 1.2} height={r.h + 1.2} rx={Math.min(3.4, r.w / 3)} />}
          {!r.steel && r.w >= 10 && (
            <text className="rk-plate-edge" x={r.x + r.w / 2} y={cy - r.h * 0.3} textAnchor="middle" dominantBaseline="central"
              transform={`rotate(-90 ${r.x + r.w / 2} ${cy - r.h * 0.3})`}>{fmt(r.p)} KG</text>
          )}
        </g>
      ))}
    </svg>
  );
}

// Hex-Kurzhantel in Seitenansicht, Maße nach üblichen Gummi-Hexhanteln: Griff 135 mm (Ø 34 mm),
// Kopf über die Ecken etwa 120 mm + 2,6 mm je kg, Kopflänge etwa 60 mm + 1,9 mm je kg (Gewicht je Hantel).
// Eine flache Seite zeigt zum Betrachter: darüber und darunter je eine schräge Facette.
export function Dumbbell({ kg }) {
  const u = useId().replace(/:/g, "");
  const W = 400, H = 176, cx = W / 2, cy = 84;
  const kk = Math.max(2, Math.min(60, kg));
  const k = 0.66; // Pixel je mm
  const hh = (120 + 2.6 * kk) * k, hl = (60 + 1.9 * kk) * k;
  const grip = (135 / 2) * k, gr = 17 * k, ring = 3.2;
  const f = hh / 4; // Höhe einer schrägen Facette (Ecke oben/unten)
  const head = (d) => {
    const x0 = d > 0 ? cx + grip + ring : cx - grip - ring - hl;
    const x1 = x0 + hl, b = 2.4; // b = Fase an der Stirnkante
    const top = cy - hh / 2, bot = cy + hh / 2;
    return (
      <g key={d} className="rk-plate" style={{ "--i": 0, "--dx": `${d * 22}px` }}>
        {/* obere Facette */}
        <polygon points={`${x0 + b},${top} ${x1 - b},${top} ${x1},${top + f} ${x0},${top + f}`} fill={`url(#${u}dbTop)`} />
        {/* vordere flache Seite */}
        <rect x={x0} y={top + f} width={hl} height={hh / 2} fill={`url(#${u}dbFront)`} />
        {/* untere Facette */}
        <polygon points={`${x0},${bot - f} ${x1},${bot - f} ${x1 - b},${bot} ${x0 + b},${bot}`} fill={`url(#${u}dbBot)`} />
        {/* Kanten */}
        <path d={`M${x0} ${top + f} H${x1}`} stroke="rgba(255,255,255,.16)" strokeWidth=".8" />
        <path d={`M${x0} ${bot - f} H${x1}`} stroke="rgba(0,0,0,.8)" strokeWidth=".8" />
        <path d={`M${x0 + b} ${top} L${x0} ${top + f} V${bot - f} L${x0 + b} ${bot} M${x1 - b} ${top} L${x1} ${top + f} V${bot - f} L${x1 - b} ${bot}`}
          fill="none" stroke="rgba(0,0,0,.9)" strokeWidth="1" />
        <path d={`M${x0 + b} ${top} H${x1 - b}`} stroke="rgba(255,255,255,.22)" strokeWidth=".8" />
        {/* eingeprägtes Gewicht auf der flachen Seite */}
        <text className="rk-db-num" x={x0 + hl / 2} y={cy - 1} textAnchor="middle" dominantBaseline="central" fontSize={Math.min(hl * 0.26, hh * 0.13)}>{fmt(kg)}</text>
        <text className="rk-db-unit" x={x0 + hl / 2} y={cy + Math.min(hl * 0.26, hh * 0.13) * 0.9} textAnchor="middle" dominantBaseline="central" fontSize={Math.min(hl * 0.1, 7)}>KG</text>
      </g>
    );
  };
  return (
    <svg className="rk-gear" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <Defs u={u} />
      <defs>
        <linearGradient id={`${u}dbTop`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3d3e40" /><stop offset="1" stopColor="#26272a" /></linearGradient>
        <linearGradient id={`${u}dbFront`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#222326" /><stop offset=".5" stopColor="#1a1b1d" /><stop offset="1" stopColor="#131415" /></linearGradient>
        <linearGradient id={`${u}dbBot`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0e0f10" /><stop offset="1" stopColor="#050505" /></linearGradient>
      </defs>
      <ellipse cx={cx} cy={cy + hh / 2 + 7} rx={grip + hl + 10} ry="6" fill={`url(#${u}shadow)`} />
      {/* Griff mit Rändelung, an den Enden glatt */}
      <rect x={cx - grip} y={cy - gr} width={grip * 2} height={gr * 2} fill={`url(#${u}chrome)`} />
      <rect x={cx - grip + 9} y={cy - gr} width={grip * 2 - 18} height={gr * 2} fill={`url(#${u}knurl)`} />
      {/* Stahlringe zwischen Griff und Kopf */}
      {[-1, 1].map((d) => (
        <rect key={d} x={d > 0 ? cx + grip : cx - grip - ring} y={cy - hh * 0.2} width={ring} height={hh * 0.4} rx="1" fill={`url(#${u}chrome)`} />
      ))}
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
