import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { UEBUNGEN } from "./engine/uebungsnamen.js";
import { liftHistory, naechstesZiel, scheibenJeSeite, WDH_STUFEN } from "./engine/stats.js";
import { diffDays } from "./engine/dates.js";
import { Icon } from "./Icons";
import "./record-view.css";

// Rekord-Ansicht einer Übung: Bestwert je Wiederholungsbereich, beladene Hantel, Verlauf,
// Damals/Heute und Rekordliste. Alles kommt aus den abgehakten Sätzen, nichts muss extra eingetragen werden.

export const RT = {
  de: {
    back: "Zurück", pick: "Übung wählen", share: "Teilen",
    reps: (n) => `${n} Wdh.`, maxReps: "Meiste Wdh.",
    best: "PERSÖNLICHER BESTWERT", bestReps: "MEISTE WIEDERHOLUNGEN",
    with: (kg, w) => `geschafft mit ${kg} × ${w}`,
    up: (d, s) => <>seit deinem ersten Wert <span className="rk-dim">({s})</span></>,
    first: "Dein erster Wert. Ab jetzt zählt jeder Satz, der ihn schlägt.",
    newRec: "NEUER REKORD",
    est: "Geschätztes Maximum", estSub: "für 1 Wdh.",
    next: "Nächstes Ziel", nextSub: (n) => (n === "max" ? "Wdh. in einem Satz" : `× ${n} Wdh.`),
    count: "Rekorde", countSub: (n) => `in ${n} ${n === 1 ? "Einheit" : "Einheiten"}`,
    trend: "VERLAUF", trendSub: "Bester Satz je Einheit · Punkte = Rekord",
    then: "DAMALS", now: "HEUTE",
    shareImg: "Als Bild teilen", shareBusy: "Wird erstellt …", shared: "Bild gespeichert",
    history: "REKORDLISTE", showAll: (n) => `Alle ${n} anzeigen`, showLess: "Weniger anzeigen",
    start: "Start",
    plates: "Pro Seite auf der 20-kg-Stange", platesNew: "seit dem ersten Wert dazugekommen",
    auto: "Rekorde musst du nicht eintragen. Jeder abgehakte Satz zählt, und sobald du einen Bestwert schlägst, steht er hier.",
    rangeHint: "Ein Satz zählt für jeden Bereich, den er erreicht: 100 kg × 5 ist auch dein Bestwert für 1 und 3 Wdh.",
    noRange: "In diesem Bereich hast du noch keinen Satz.",
    cardTitle: "JEDES KILO VERDIENT.", cardFrom: "ERSTER WERT", cardTo: "BESTWERT",
    cardTag: "Disziplin. Kein Puder.",
    kgSuffix: "kg",
  },
  en: {
    back: "Back", pick: "Choose exercise", share: "Share",
    reps: (n) => `${n} ${n === 1 ? "rep" : "reps"}`, maxReps: "Most reps",
    best: "PERSONAL BEST", bestReps: "MOST REPS",
    with: (kg, w) => `done with ${kg} × ${w}`,
    up: (d, s) => <>since your first entry <span className="rk-dim">({s})</span></>,
    first: "Your first entry. From now on every set that beats it counts.",
    newRec: "NEW RECORD",
    est: "Estimated max", estSub: "for 1 rep",
    next: "Next target", nextSub: (n) => (n === "max" ? "reps in one set" : `× ${n} ${n === "1" ? "rep" : "reps"}`),
    count: "Records", countSub: (n) => `in ${n} ${n === 1 ? "session" : "sessions"}`,
    trend: "HISTORY", trendSub: "Best set per session · dots = record",
    then: "THEN", now: "NOW",
    shareImg: "Share as image", shareBusy: "Creating …", shared: "Image saved",
    history: "RECORD LOG", showAll: (n) => `Show all ${n}`, showLess: "Show less",
    start: "Start",
    plates: "Per side on a 20 kg bar", platesNew: "added since your first entry",
    auto: "You don't log records. Every set you tick counts, and the moment you beat a best it shows up here.",
    rangeHint: "A set counts for every range it reaches: 100 kg × 5 is also your best for 1 and 3 reps.",
    noRange: "No set in this range yet.",
    cardTitle: "EVERY KILO EARNED.", cardFrom: "FIRST ENTRY", cardTo: "BEST",
    cardTag: "Discipline. No fluff.",
    kgSuffix: "kg",
  },
};

const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Zahl zählt hoch (transform-frei, nur Text). Startet neu, wenn sich der Zielwert ändert.
function CountUp({ to, fmt, ms = 900 }) {
  const [v, setV] = useState(to);
  const from = useRef(0);
  useEffect(() => {
    if (reduced()) { setV(to); from.current = to; return undefined; }
    let raf, t0;
    const a = from.current;
    const step = (t) => {
      t0 ??= t;
      const k = Math.min(1, (t - t0) / ms);
      setV(a + (to - a) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(step); else from.current = to;
    };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); from.current = to; };
  }, [to, ms]);
  return <>{fmt(to % 1 === 0 ? Math.round(v) : Math.round(v * 4) / 4)}</>;
}

// ---------- Geräte-Bühne ----------
const PL = { 25: [124, 15], 20: [124, 12], 15: [108, 11], 10: [92, 9], 5: [66, 7], 2.5: [52, 6], 1.25: [44, 5] };

// Neue Scheiben: nur wenn die Beladung vom ersten Wert innen noch genauso steckt, ist der Rest außen „dazugekommen“.
function newPlates(now, then) {
  const same = then.length <= now.length && then.every((p, i) => now[i] === p);
  return now.map((_, i) => same && i >= then.length);
}

const GearDefs = () => (
  <defs>
    <linearGradient id="rk-bar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8d8b86" /><stop offset=".5" stopColor="#d9d6cf" /><stop offset="1" stopColor="#5d5b57" /></linearGradient>
    <linearGradient id="rk-plate" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#0f1011" /><stop offset=".45" stopColor="#2a2c2e" /><stop offset="1" stopColor="#141516" /></linearGradient>
  </defs>
);

function Barbell({ kg, startKg }) {
  const side = scheibenJeSeite(kg);
  const isNew = newPlates(side, scheibenJeSeite(startKg));
  const W = 360, H = 150, cy = H / 2, inner = 112;
  let x = inner;
  const plates = side.map((p, i) => { const [h, w] = PL[p]; const r = { p, x, h, w, i, neu: isNew[i] }; x += w + 2; return r; });
  const sleeve = Math.max(x + 14, inner + 40);
  const draw = (dir) => plates.map((r) => {
    const px = dir > 0 ? W / 2 + r.x : W / 2 - r.x - r.w;
    return (
      <g key={`${dir}_${r.i}`} className={`rk-plate${r.neu ? " is-new" : ""}`} style={{ "--i": r.i, "--dx": `${dir * 40}px` }}>
        <rect x={px} y={cy - r.h / 2} width={r.w} height={r.h} rx={Math.min(3, r.w / 2)} />
        <rect className="rk-plate-rim" x={px + 0.5} y={cy - r.h / 2 + 4} width={r.w - 1} height={r.h - 8} rx="1.5" />
        {r.w >= 9 && <text className="rk-plate-kg" x={px + r.w / 2} y={cy - r.h / 2 + 16} transform={`rotate(-90 ${px + r.w / 2} ${cy - r.h / 2 + 16})`}>{String(r.p).replace(".", ",")}</text>}
      </g>
    );
  });
  return (
    <svg className="rk-gear" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <GearDefs />
      <rect x={W / 2 - inner} y={cy - 3} width={inner * 2} height="6" rx="3" fill="url(#rk-bar)" opacity=".9" />
      <rect x={W / 2 - sleeve} y={cy - 5.5} width={sleeve - inner + 6} height="11" rx="3" fill="url(#rk-bar)" />
      <rect x={W / 2 + inner - 6} y={cy - 5.5} width={sleeve - inner + 6} height="11" rx="3" fill="url(#rk-bar)" />
      <rect x={W / 2 - inner - 8} y={cy - 9} width="6" height="18" rx="2" fill="#6f6d68" />
      <rect x={W / 2 + inner + 2} y={cy - 9} width="6" height="18" rx="2" fill="#6f6d68" />
      {draw(-1)}{draw(1)}
    </svg>
  );
}

function Dumbbell({ kg }) {
  const n = Math.max(1, Math.min(4, Math.ceil(kg / 10)));
  const W = 360, H = 150, cy = H / 2;
  const plates = Array.from({ length: n }, (_, i) => ({ i, h: 96 - i * 10, x: 46 + i * 14 }));
  return (
    <svg className="rk-gear" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <GearDefs />
      <rect x={W / 2 - 60} y={cy - 6} width="120" height="12" rx="5" fill="#bcb9b2" />
      {plates.map((p) => [-1, 1].map((d) => (
        <g key={`${d}_${p.i}`} className="rk-plate" style={{ "--i": p.i, "--dx": `${d * 30}px` }}>
          <rect x={d > 0 ? W / 2 + p.x : W / 2 - p.x - 12} y={cy - p.h / 2} width="12" height={p.h} rx="4" />
        </g>
      )))}
    </svg>
  );
}

function Kettlebell() {
  return (
    <svg className="rk-gear" viewBox="0 0 360 150" aria-hidden="true">
      <GearDefs />
      <g className="rk-plate" style={{ "--i": 0, "--dx": "0px" }}>
        <path d="M152 52c0-22 12-34 28-34s28 12 28 34" fill="none" stroke="#bcb9b2" strokeWidth="10" strokeLinecap="round" />
        <ellipse cx="180" cy="92" rx="46" ry="44" />
      </g>
    </svg>
  );
}

function Ring({ wert, ziel }) {
  const k = ziel ? Math.min(1, wert / ziel) : 1;
  const r = 56, c = 2 * Math.PI * r;
  return (
    <svg className="rk-gear rk-ring" viewBox="0 0 360 150" aria-hidden="true">
      <circle cx="180" cy="75" r={r} fill="none" stroke="var(--line-strong)" strokeWidth="8" />
      <circle className="rk-ring-arc" cx="180" cy="75" r={r} fill="none" strokeWidth="8" strokeLinecap="round"
        strokeDasharray={`${c * k} ${c}`} transform="rotate(-90 180 75)" />
    </svg>
  );
}

// ---------- Verlauf ----------
function Chart({ s, fmtVal, loc }) {
  const pts = s.punkte;
  const W = 320, H = 130, P = 14;
  const t0 = new Date(pts[0].datum).getTime(), t1 = new Date(pts[pts.length - 1].datum).getTime();
  const vals = pts.map((p) => p.wert);
  const lo = Math.min(...vals), hi = Math.max(...vals);
  const pad = (hi - lo) * 0.15 || Math.max(1, hi * 0.1);
  const y = (v) => H - P - ((v - (lo - pad)) / ((hi + pad) - (lo - pad))) * (H - 2 * P);
  const x = (d) => (t1 === t0 ? W / 2 : P + ((new Date(d).getTime() - t0) / (t1 - t0)) * (W - 2 * P));
  const recs = new Set(s.rekorde.map((r) => r.datum));
  const line = pts.map((p, i) => `${i ? "L" : "M"}${x(p.datum).toFixed(1)},${y(p.wert).toFixed(1)}`).join(" ");
  const area = `${line} L${x(pts[pts.length - 1].datum).toFixed(1)},${H} L${x(pts[0].datum).toFixed(1)},${H} Z`;
  const dfmt = (iso) => new Date(iso + "T00:00:00").toLocaleDateString(loc, { month: "short", year: "2-digit" });
  return (
    <div className="rk-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${fmtVal(s.start)} → ${fmtVal(s.best)}`}>
        <defs>
          <linearGradient id="rk-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--c-progress)" stopOpacity=".28" /><stop offset="1" stopColor="var(--c-progress)" stopOpacity="0" /></linearGradient>
        </defs>
        <line x1={P} x2={W - P} y1={y(s.best.wert)} y2={y(s.best.wert)} className="rk-chart-best" />
        {pts.length > 1 && <path d={area} fill="url(#rk-area)" />}
        {pts.length > 1 && <path d={line} className="rk-chart-line" pathLength="1" />}
        {pts.filter((p) => pts.length <= 30 || recs.has(p.datum)).map((p) => <circle key={p.datum} cx={x(p.datum)} cy={y(p.wert)} r={recs.has(p.datum) ? 3.6 : 2.2} className={recs.has(p.datum) ? "rk-dot is-rec" : "rk-dot"} />)}
      </svg>
      <div className="rk-chart-x"><span>{dfmt(pts[0].datum)}</span><span>{dfmt(pts[pts.length - 1].datum)}</span></div>
    </div>
  );
}

// ---------- Teilbild (Canvas, 1080 × 1350) ----------
async function shareCard({ t, name, thenTxt, nowTxt, plusTxt, stufeTxt }) {
  try { await document.fonts?.ready; } catch { /* egal */ }
  const W = 1080, H = 1350;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  g.fillStyle = "#0A0A0A"; g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(W / 2, H * 0.52, 40, W / 2, H * 0.52, 620);
  glow.addColorStop(0, "rgba(61,220,132,0.20)"); glow.addColorStop(1, "rgba(61,220,132,0)");
  g.fillStyle = glow; g.fillRect(0, 0, W, H);
  const ember = g.createLinearGradient(0, 0, W, 0);
  ember.addColorStop(0, "#FF4B3A"); ember.addColorStop(0.5, "#FF7A1F"); ember.addColorStop(1, "#FFC247");
  g.fillStyle = ember; g.fillRect(0, 0, W, 10);
  g.textAlign = "center";
  const spaced = (txt, px, yy, color, track = 0.32) => {
    g.font = `500 ${px}px "JetBrains Mono", ui-monospace, monospace`;
    g.fillStyle = color;
    if ("letterSpacing" in g) { g.letterSpacing = `${px * track}px`; g.fillText(txt, W / 2 + (px * track) / 2, yy); g.letterSpacing = "0px"; }
    else g.fillText(txt.split("").join(" "), W / 2, yy);
  };
  spaced(name.toUpperCase(), 34, 190, "#B4B2AD", 0.18);
  spaced(`${t.cardFrom} · ${thenTxt}`, 40, 330, "#77756F", 0.24);
  spaced(`${t.cardTo} · ${nowTxt}`, 40, 400, "#3DDC84", 0.24);
  g.fillStyle = "#F4F2EE";
  let px = 260;
  do { g.font = `800 ${px}px "Inter Tight", "Inter", system-ui, sans-serif`; px -= 10; } while (g.measureText(plusTxt).width > W - 120 && px > 120);
  g.fillText(plusTxt, W / 2, 720);
  spaced(stufeTxt.toUpperCase(), 32, 800, "#77756F");
  g.font = `800 64px "Inter Tight", "Inter", system-ui, sans-serif`;
  g.fillStyle = "#F4F2EE";
  const words = t.cardTitle.split(" ");
  const lines = []; let cur = "";
  words.forEach((w) => { const n = cur ? `${cur} ${w}` : w; if (g.measureText(n).width > W - 200 && cur) { lines.push(cur); cur = w; } else cur = n; });
  lines.push(cur);
  lines.forEach((ln, i) => g.fillText(ln, W / 2, 990 + i * 74));
  spaced("UNBROKEN", 40, H - 120, "#F4F2EE", 0.5);
  spaced(t.cardTag.toUpperCase(), 24, H - 70, "#77756F", 0.3);
  const blob = await new Promise((res) => c.toBlob(res, "image/png"));
  if (!blob) return false;
  const file = new File([blob], "unbroken-rekord.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return "shared"; } catch { return false; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = file.name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return "saved";
}

export default function RecordView({ id, lifts, sessions, lang, today, onPick, onClose }) {
  const l = lang === "de" ? "de" : "en";
  const t = RT[l];
  const loc = l === "de" ? "de-DE" : "en-GB";
  const h = useMemo(() => liftHistory(sessions, id), [sessions, id]);
  const [stufe, setStufe] = useState(h.standard);
  const [all, setAll] = useState(false);
  const [busy, setBusy] = useState(null);
  useEffect(() => { setStufe(h.standard); setAll(false); }, [h]);
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  const nf = useMemo(() => new Intl.NumberFormat(loc, { maximumFractionDigits: 2 }), [loc]);
  const name = UEBUNGEN[id]?.[l === "de" ? 0 : 1] || "–";
  const s = h.stufen[stufe];
  const fmtDate = (iso, long) => new Date(iso + "T00:00:00").toLocaleDateString(loc, long ? { day: "numeric", month: "long", year: "numeric" } : { day: "numeric", month: "short", year: "numeric" });
  const kgTxt = (kg) => `${nf.format(kg)} kg`;
  const setTxt = (r) => (h.mitKg ? `${kgTxt(r.kg)} × ${r.wdh}` : t.reps(r.wdh));
  const valTxt = (r) => (h.mitKg ? kgTxt(r.kg) : `${r.wdh}`);
  const ziel = naechstesZiel(h, stufe);
  const plus = s ? (h.mitKg ? s.best.kg - s.start.kg : s.best.wdh - s.start.wdh) : 0;
  const pct = s && h.mitKg && s.start.kg ? Math.round((plus / s.start.kg) * 100) : null;
  const fresh = s && s.rekorde.length > 1 && diffDays(today, s.best.datum) <= 6;
  const stufen = h.mitKg ? WDH_STUFEN.map(String) : ["max"];
  const stufeTxt = (k) => (k === "max" ? t.maxReps : t.reps(Number(k)));
  const recs = s ? [...s.rekorde].reverse() : [];
  const shown = all ? recs : recs.slice(0, 5);

  const doShare = async () => {
    if (!s || busy === "busy") return;
    setBusy("busy");
    const plusTxt = h.mitKg ? `+${nf.format(plus)} KG` : `+${plus}`;
    const res = await shareCard({ t, name, thenTxt: setTxt(s.start).toUpperCase(), nowTxt: setTxt(s.best).toUpperCase(), plusTxt, stufeTxt: stufeTxt(stufe) });
    setBusy(res === "saved" ? "saved" : null);
    if (res === "saved") setTimeout(() => setBusy(null), 2200);
  };

  const gear = !s ? null
    : h.geraet === "lh" || h.geraet === "th" ? <Barbell key={`${id}_${stufe}`} kg={s.best.kg} startKg={s.start.kg} />
    : h.geraet === "kh" ? <Dumbbell key={`${id}_${stufe}`} kg={s.best.kg} />
    : h.geraet === "kb" ? <Kettlebell key={`${id}_${stufe}`} />
    : <Ring key={`${id}_${stufe}`} wert={h.mitKg ? s.best.kg : s.best.wdh} ziel={ziel ? (h.mitKg ? ziel.kg : ziel.wdh) : 0} />;
  const barbell = s && (h.geraet === "lh" || h.geraet === "th") && s.best.kg >= 20;
  const anyNew = barbell && newPlates(scheibenJeSeite(s.best.kg), scheibenJeSeite(s.start.kg)).some(Boolean);

  return createPortal(
    <div className="rk-overlay" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="rk" role="dialog" aria-modal="true" aria-label={name}>
        <header className="rk-head">
          <button type="button" className="rk-icon-btn" onClick={onClose} aria-label={t.back}><Icon name="pfeil" size={20} className="rk-flip" /></button>
          <label className="rk-pick">
            <span className="rk-sr">{t.pick}</span>
            <select value={id} onChange={(e) => onPick(e.target.value)}>
              {lifts.map((x) => <option key={x.id} value={x.id}>{UEBUNGEN[x.id]?.[l === "de" ? 0 : 1] || "–"}</option>)}
            </select>
            <Icon name="runter" size={16} />
          </label>
          <button type="button" className="rk-icon-btn" onClick={doShare} disabled={!s} aria-label={t.share}><Icon name="teilen" size={19} /></button>
        </header>

        <div className="rk-body">
          {h.mitKg && (
            <div className="rk-stufen" role="group" aria-label={t.rangeHint}>
              {stufen.map((k) => (
                <button key={k} type="button" className={stufe === k ? "is-on" : ""} aria-pressed={stufe === k} disabled={!h.stufen[k]} onClick={() => setStufe(k)}>{stufeTxt(k)}</button>
              ))}
            </div>
          )}

          <div className={`rk-stage${fresh ? " is-fresh" : ""}`}>
            {gear}
            {anyNew && <span className="rk-stage-key"><i />{t.platesNew}</span>}
          </div>

          {!s ? <p className="rk-empty">{t.noRange}</p> : (
            <>
              <div className="rk-hero">
                {fresh && <span className="rk-new">{t.newRec}</span>}
                <span className="rk-hero-label">{h.mitKg ? t.best : t.bestReps}</span>
                <div className="rk-hero-val" aria-live="polite">
                  <b><CountUp to={h.mitKg ? s.best.kg : s.best.wdh} fmt={(v) => nf.format(v)} /></b>
                  {h.mitKg && <span>{t.kgSuffix}</span>}
                </div>
                {h.mitKg && s.best.wdh > Number(stufe) && <span className="rk-dim rk-with">{t.with(kgTxt(s.best.kg), s.best.wdh)}</span>}
                {s.rekorde.length > 1
                  ? <span className="rk-up"><Icon name="fortschritt" size={15} /><b>+{h.mitKg ? kgTxt(plus) : t.reps(plus)}{pct ? ` · +${pct} %` : ""}</b> {t.up(plus, fmtDate(s.start.datum))}</span>
                  : <span className="rk-dim rk-with">{t.first}</span>}
              </div>

              <div className="rk-tiles">
                {h.schaetz && (
                  <div><span>{t.est}</span><b>{kgTxt(h.schaetz.best.wert)}</b><small>{t.estSub}</small></div>
                )}
                {ziel && (
                  <div className="is-goal"><span>{t.next}</span><b>{h.mitKg ? kgTxt(ziel.kg) : `${ziel.wdh}`}</b><small>{t.nextSub(stufe)}</small></div>
                )}
                <div><span>{t.count}</span><b>{s.rekorde.length - 1}</b><small>{t.countSub(h.einheiten)}</small></div>
              </div>

              {s.punkte.length > 1 && (
                <section className="rk-card">
                  <div className="rk-card-top"><span className="mb-label">{t.trend}</span><span className="rk-dim rk-small">{t.trendSub}</span></div>
                  <Chart s={s} fmtVal={valTxt} loc={loc} />
                </section>
              )}

              {s.rekorde.length > 1 && (
                <section className="rk-card rk-then-now">
                  <div className="rk-tn-row"><span className="rk-tn-k">{t.then}</span><b>{setTxt(s.start)}</b><span className="rk-dim rk-small">{fmtDate(s.start.datum)}</span></div>
                  <div className="rk-tn-row is-now"><span className="rk-tn-k">{t.now}</span><b>{setTxt(s.best)}</b><span className="rk-dim rk-small">{fmtDate(s.best.datum)}</span></div>
                  <button type="button" className="btn btn-outline btn-sm rk-share" onClick={doShare} disabled={busy === "busy"}>
                    <Icon name="teilen" size={16} />{busy === "busy" ? t.shareBusy : busy === "saved" ? t.shared : t.shareImg}
                  </button>
                </section>
              )}

              <section className="rk-card">
                <div className="rk-card-top"><span className="mb-label">{t.history}</span><span className="rk-dim rk-small">{stufeTxt(stufe)}</span></div>
                <ul className="rk-log">
                  {shown.map((r, i) => (
                    <li key={r.datum} className={i === 0 ? "is-best" : ""}>
                      <span className="rk-log-mark">{i === 0 ? <Icon name="pokal" size={16} /> : <i />}</span>
                      <span className="rk-log-date">{fmtDate(r.datum)}{r.erster && <em>{t.start}</em>}</span>
                      <b>{setTxt(r)}</b>
                    </li>
                  ))}
                </ul>
                {recs.length > 5 && <button type="button" className="mb-link" onClick={() => setAll((v) => !v)}>{all ? t.showLess : t.showAll(recs.length)}</button>}
              </section>

              {barbell && <p className="rk-dim rk-small rk-foot">{t.plates}: {scheibenJeSeite(s.best.kg).map((p) => nf.format(p)).join(" + ") || "–"} kg</p>}
              {h.mitKg && <p className="rk-dim rk-small rk-foot">{t.rangeHint}</p>}
              <p className="rk-dim rk-small rk-foot">{t.auto}</p>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
