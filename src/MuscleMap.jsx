import { useId, useMemo, useState } from "react";
import { tx } from "./tx";
import { useMuskelBib } from "./muskelBib";
import "./muscle-map.css";

// Muskel-Figur für "Übung hinzufügen" und die Handy-Vorschau.
// Eine große Figur, Vorder- und Rückseite zum Umschalten. Links und rechts stehen die Muskelnamen,
// eine feine Linie führt zum Punkt auf dem Muskel. Muskel oder Namen antippen = Muskelgruppe wählen.
// Schlüssel sind die Muskelgruppen der Übungsbibliothek (bib.muskelgruppen), sie werden nie angezeigt.
// Gezeichnet wird nur die rechte Körperhälfte (Figur-Koordinaten 0–200, Mitte x = 100), die linke ist gespiegelt.

const FRONT = [
  ["nacken_trapez", "M108 55 C112 64 123 70 137 74 L129 79 C120 77 112 74 106.5 69 Z"],
  ["schulter_vorne", "M125 80 C132 75 140 75.5 144.5 79 C146 91 146 105 146 118 C139 112 131 100 125 87 Z"],
  ["schulter_seite", "M146.5 79 C153 80 157.5 88 158.5 98 C159 109 155 119 149 126 C148.5 110 148.5 94 146.5 79 Z"],
  ["brust", "M102 80 C110 77 119 78 126 83 C132 92 137 99 140.5 106 C133 115 122 121 110 121 C105.5 121 102.5 119 102 116.5 Z"],
  ["bizeps", "M140.5 117 C146.5 113 154.5 117 156.5 127 C158.5 139 156.5 153 151.5 163 C145.5 161 141.5 151 139.5 139 C138.5 129 138.5 122 140.5 117 Z"],
  ["unterarm", "M150.5 168 C157 166 162 170 164.5 178 C166.5 190 165.5 204 162.5 220 C161 228 159 233 157 238 L153.5 238 C154.5 222 154.5 204 153 188 C152 180 151.5 174 150.5 168 Z"],
  ["unterarm", "M141 172 C144 168 147 167 149 167.5 C150.5 180 151.5 196 151.5 212 C152 222 152 230 152 238 L148.5 238 C146 226 143 212 141 198 C139.5 186 139.5 177 141 172 Z"],
  // Bauch in vier Reihen, Obliquen (schräge Bauchmuskeln mit Sägezahnmuskel)
  ["bauch", "M101.5 123 C106 121.5 111 121.5 114.5 123.5 L114.5 141 C110 142.5 105.5 142.5 101.5 141.5 Z"],
  ["bauch", "M101.5 144 C105.5 143.5 110 143.5 114.5 143 L114.5 161.5 C110 162.5 105.5 162.5 101.5 162 Z"],
  ["bauch", "M101.5 164.5 C105.5 164.5 110 164.5 114.5 164 L114.5 182 C110 183 105.5 183 101.5 182.5 Z"],
  ["bauch", "M101.5 185 L114.5 184.5 C114.5 197 111 209 101.5 221 Z"],
  ["obliquen", "M117.5 125 C124 126 131 130 134.5 136.5 C136.5 156 134.5 178 128.5 196 C124.5 202 120 206 117 208 C118 182 118.5 150 117.5 125 Z"],
  ["obliquen", "M135 110 C138.5 113 140 118 139.5 124 C138 128 136 131 134 133 C132 126 131 120 131 115 Z"],
  ["abduktoren", "M131 200 C137 203 141.5 211 143 222 C143.5 230 142 236 140 240 C137 230 134 216 131 200 Z"],
  ["quadrizeps", "M127.5 221 C134 221 139 231 140.5 245 C141.5 265 138 287 132.5 301 C128.5 305 124.5 303 123.5 297 C124.5 273 124.5 248 127.5 221 Z"],
  ["quadrizeps", "M113.5 223 C120 218 125.5 220 125.5 230 C126.5 254 125 278 121.5 297 C117.5 301 113.5 297 112.5 289 C110.5 267 110.5 243 113.5 223 Z"],
  ["quadrizeps", "M106.5 263 C110.5 267 113.5 277 115 293 C114.5 303 110.5 307 106.5 303 C103.5 293 103.5 277 106.5 263 Z"],
  ["adduktoren", "M102.5 231 C106 227 110.5 225.5 113 227.5 C110.5 245 108.5 259 106 269 C103 261 101.5 247 102.5 231 Z"],
  ["waden", "M106 331 C110 327 114 331 114 341 C115 357 113 372 110 385 C106 381 104 365 104 349 C104 341 104 335 106 331 Z"],
  ["schienbein", "M115.5 333 C119 330.5 122.5 330.5 124 334 C123.5 356 123 378 122.5 399 L116.5 399 C116 378 115.5 356 115.5 333 Z"],
  ["waden", "M128.5 328 C133.5 334 135.5 348 134.5 362 C133.5 374 130.5 384 127.5 392 C124.5 380 123.5 360 124.5 342 C124.5 336 126.5 330 128.5 328 Z"],
];
const BACK = [
  ["nacken_trapez", "M100.5 47 L108 50 C112 62 124 70 141 76 C134 80 126 84 118 88 C112 104 106 126 100.5 153 Z"],
  ["rhomboiden", "M118.5 90 C121.5 90.5 124 91 126.5 92 C124 100 121.5 107 120 114 C117.5 120 114 126 110.5 131 C110 122 111 112 113 104 C114.5 99 116.5 94 118.5 90 Z"],
  ["schulter_hinten", "M129 84 C137 78 146 79 149.5 83 C152.5 97 151.5 111 148.5 123 C140.5 113 134 100 129 84 Z"],
  ["schulter_seite", "M151.5 82 C156.5 86 159 96 158.5 107 C158 116 154.5 122 150.5 126 C153 113 153.5 98 151.5 82 Z"],
  // Rotatoren (Untergrätenmuskel, Rundmuskel), Lat
  ["rotatoren", "M123 104 C126.5 96 131 90 135.5 90 C139.5 99 141 109 139 118 C133 120 127 118 122.5 113 Z"],
  ["rotatoren", "M122.5 121 L140 120 C142 125 140.5 129 137 131 L124.5 127 Z"],
  ["lat", "M112.5 131 C122 128 133 126 141.5 125 C143.5 140 140.5 157 134.5 173 C128.5 187 120.5 197 112.5 202 C110.5 186 109 160 112.5 131 Z"],
  ["unterer_ruecken", "M101.5 157 C104.5 154 107.5 155 109.5 161 C111 176 111.5 191 111.5 205 C108 209 104.5 213 101.5 215 Z"],
  ["trizeps", "M140.5 118 C148.5 114 156.5 118 158.5 128 C160.5 142 157.5 156 151.5 166 C145.5 164 141.5 154 139.5 142 C138.5 132 138.5 124 140.5 118 Z"],
  ["unterarm", "M150.5 168 C157 166 162 170 164.5 178 C166.5 190 165.5 204 162.5 220 C161 228 159 233 157 238 L153.5 238 C154.5 222 154.5 204 153 188 C152 180 151.5 174 150.5 168 Z"],
  ["unterarm", "M141 172 C144 168 147 167 149 167.5 C150.5 180 151.5 196 151.5 212 C152 222 152 230 152 238 L148.5 238 C146 226 143 212 141 198 C139.5 186 139.5 177 141 172 Z"],
  ["po", "M112.5 205 C122 199 132 199 138.5 207 C134 210 126 209 118 210.5 Z"],
  ["po", "M101.5 216 C112 208 126 207 136 214 C142 224 142 239 136 249 C126 257 112 257 101.5 251 Z"],
  ["beinbeuger", "M122.5 259 C130 257 138 257 140 263 C141 281 138 299 132 313 C128 315 124 313 123 307 C122 291 121.5 275 122.5 259 Z"],
  ["beinbeuger", "M106.5 257 C112 259 117.5 259 120.5 259 C120.5 277 120.5 295 119.5 311 C115.5 315 110 313 108 307 C105 291 104.5 273 106.5 257 Z"],
  ["adduktoren", "M101.5 255 C103 257 104 259 104.5 263 C103.5 277 103.5 291 105.5 305 C103 297 101.5 281 101.5 265 Z"],
  ["waden", "M106.5 325 C110 319 116 319 118 325 C119 341 118 357 114 369 C110 371 106.5 367 105.5 357 C104.5 345 104.5 333 106.5 325 Z"],
  ["waden", "M120.5 323 C126 319 132 321 134 329 C136 343 134 357 128 367 C124 371 120.5 369 119.5 361 C118.5 349 118.5 335 120.5 323 Z"],
  ["waden", "M109 371 C114 376 124 376 130 370 C129.5 383 126 395 124 405 L114.5 405 C112.5 395 109.5 383 109 371 Z"],
];
// Umriss der rechten Körperhälfte (Rumpf mit Bein, Arm getrennt), nicht anklickbar
const OUTLINE = [
  "M100 49 L109 50.5 C110 57.5 111.5 62 114.5 66 C122 70 132 73 140 76 C147 80 146 96 141 112 C138 128 136 146 135 160 C133 176 131 188 133 200 C138 208 142.5 222 143.5 240 C144.5 260 140.5 282 135.5 303 C134.5 313 135.5 322 135 330 C137 344 136.5 362 131.5 380 C128.5 392 126.5 400 127.5 408 C132.5 416 139.5 423 139.5 429.5 C136.5 435 120 435.5 111 432.5 C110 421 112 411 112 402 C108 388 103 370 103 352 C103 340 105 332 106 326 C104 316 104 306 105 298 C102 280 101 256 101 238 L100 234 Z",
  "M138 78 C150 76.5 158.5 84 160 96 C161 108 159 118 159 128 C159.5 142 158 156 156.5 166 C161.5 170 165.5 178 167 190 C168 204 166 220 164 236 C168 246 169.5 258 166.5 270 C163.5 278.5 153 278.5 150 270 C148 260 147.5 250 148.5 240 C146 226 142.5 211 141 197 C139.5 187 139.5 177 140.5 169 C139 157 138 143 138 129 C138 117 137 100 133 88 Z",
];
// Schlüsselbein, Kniescheibe, Schienbein: nur angedeutet
const STATIC = {
  front: [
    "M149 241 L162 241 C166 249 167.5 258 165 268 C162 276 153.5 276 151 268 C149 259 148.5 250 149 241 Z",
    "M113 404 L126 404 C128 412 135 420 137 427 C134 432 120 432 112.5 429.5 C112 420 112.5 411 113 404 Z",
  ],
  back: [
    "M149 241 L162 241 C166 249 167.5 258 165 268 C162 276 153.5 276 151 268 C149 259 148.5 250 149 241 Z",
    "M113 408 L125.5 408 C127 415 129 422 129 429 C125 433 116 433 112.5 430 C112 422 112.5 415 113 408 Z",
  ],
};
const DETAIL = {
  front: ["M103 75 C112 73 122 74 133 77", "M108.5 52 C106.5 60 104.5 66 102.5 72", "M117 209 C112 217 106.5 224 102 230", "M111 309 C116 306 124 306 128 309 C129 316 126 321 119.5 322 C113.5 321 110.5 316 111 309 Z", "M116 333 C116.5 356 117 380 116.5 400"],
  back: ["M108 318 C114 322 124 322 132 318"],
};
// Feine Linien für die Muskelstruktur, nicht anklickbar
const LINES = {
  front: ["M104 92 C113 90 123 93 132 99", "M160 177 C156 193 152 211 150 234", "M137 221 C127 241 117 263 109 297", "M136 139 L131 143 M137 146 L132 150"],
  back: ["M150 124 C148 138 148 151 150 163", "M130 263 C131 279 130 295 128 309", "M100 53 L100 214"],
};
// Punkt je Muskelgruppe (Figur-Koordinaten der rechten Hälfte) und Seite der Beschriftung.
// "L" = linke Spalte (Punkt auf der gespiegelten Hälfte), "R" = rechte Spalte.
const ANCHORS = {
  front: [
    ["nacken_trapez", 121, 71, "L"], ["schulter_vorne", 135, 92, "L"], ["bizeps", 148, 140, "L"], ["bauch", 108, 152, "L"], ["abduktoren", 137, 220, "L"], ["quadrizeps", 119, 262, "L"],
    ["schulter_seite", 153, 102, "R"], ["brust", 119, 102, "R"], ["obliquen", 126, 168, "R"], ["unterarm", 152, 198, "R"], ["adduktoren", 106.5, 246, "R"], ["schienbein", 119.5, 365, "R"],
  ],
  back: [
    ["nacken_trapez", 112, 74, "L"], ["rhomboiden", 117, 110, "L"], ["trizeps", 149, 142, "L"], ["unterer_ruecken", 106, 186, "L"], ["beinbeuger", 128, 284, "L"], ["waden", 112, 345, "L"],
    ["schulter_hinten", 142, 98, "R"], ["rotatoren", 131, 108, "R"], ["lat", 127, 160, "R"], ["unterarm", 152, 198, "R"], ["po", 121, 232, "R"],
  ],
};

// Bühne: Figur mittig, Spalten für die Namen links und rechts
const W = 340, H = 412, S = 0.91, TX = W / 2 - 100 * S, TY = 4;
const toStage = (x, y, side) => [TX + (side === "L" ? 200 - x : x) * S, TY + y * S];
const TOP = 34, BOTTOM = H - 4, GAP = 43;

// Namen so verteilen, dass sie nahe an ihrem Punkt stehen, sich aber nicht überlappen (Linien kreuzen nicht)
function layout(list, bottom = BOTTOM) {
  const ys = list.map((a) => Math.max(TOP, a.y));
  for (let i = 1; i < ys.length; i++) ys[i] = Math.max(ys[i], ys[i - 1] + GAP);
  if (ys.length && ys[ys.length - 1] > bottom) {
    ys[ys.length - 1] = bottom;
    for (let i = ys.length - 2; i >= 0; i--) ys[i] = Math.min(ys[i], ys[i + 1] - GAP);
  }
  return list.map((a, i) => ({ ...a, ly: ys[i] }));
}

function leader({ x, y, ly, side }) {
  const ex = side === "L" ? 0 : W;
  const s = side === "L" ? 1 : -1;
  const dy = y - ly;
  if (Math.abs(dy) < 6) return `M${ex} ${ly} L${x} ${y}`;
  const r = Math.min(10, Math.abs(dy));
  const kx = x - s * r;
  return `M${ex} ${ly} H${kx} Q${x} ${ly} ${x} ${ly + Math.sign(dy) * r} V${y}`;
}

// Figur in Figur-Koordinaten. paint(mg) liefert Klasse und Füllung je Muskel; onPick/setHover nur in der Auswahl.
function Figure({ side, gid, paint, labels, onPick, setHover }) {
  const parts = side === "front" ? FRONT : BACK;
  const mirror = "matrix(-1 0 0 1 200 0)";
  const shape = (m) => (
    <g transform={m ? mirror : undefined} aria-hidden="true">
      {OUTLINE.map((d, i) => <path key={i} d={d} className="mm-body" fill={`url(#${gid}-base)`} />)}
      {STATIC[side].map((d, i) => <path key={`s${i}`} d={d} className="mm-static" />)}
      {DETAIL[side].map((d, i) => <path key={`d${i}`} d={d} className="mm-detail" />)}
    </g>
  );
  const half = (m) => (
    <g transform={m ? mirror : undefined}>
      {parts.map(([mg, d], i) => {
        const { cls, fill, pick } = paint(mg);
        return (
          <path key={i} d={d} className={cls} style={{ fill }}
            onClick={pick && onPick ? () => onPick(mg) : undefined}
            onMouseEnter={setHover ? () => setHover(mg) : undefined} onMouseLeave={setHover ? () => setHover(null) : undefined}>
            {labels?.[mg] && <title>{labels[mg]}</title>}
          </path>
        );
      })}
      {LINES[side].map((d, i) => <path key={`l${i}`} d={d} className="mm-line" />)}
    </g>
  );
  return (
    <>
      <ellipse cx="100" cy="438" rx="58" ry="5" className="mm-floor" />
      <path d="M100 6 C110.5 6 117 14 117 26 C117 32 116 38 113.5 43 C111 48.5 106 52.5 100 53 C94 52.5 89 48.5 86.5 43 C84 38 83 32 83 26 C83 14 89.5 6 100 6 Z" className="mm-body" fill={`url(#${gid}-base)`} />
      {shape(false)}
      {shape(true)}
      {half(false)}
      {half(true)}
    </>
  );
}

function Body({ side, value, hover, counts, labels, onPick, setHover, gid }) {
  const paint = (mg) => {
    const n = counts[mg] || 0;
    const on = value === mg;
    return {
      cls: `mm-part${on ? " is-on" : ""}${hover === mg ? " is-hover" : ""}${n ? "" : " is-empty"}`,
      fill: on ? `url(#${gid}-on)` : hover === mg ? "#53514B" : n ? `url(#${gid}-part)` : "#22211F",
      pick: n > 0,
    };
  };
  return (
    <g transform={`translate(${TX} ${TY}) scale(${S})`}>
      <Figure side={side} gid={gid} paint={paint} labels={labels} onPick={onPick} setHover={setHover} />
    </g>
  );
}

// Farbverläufe für Figur und Auswahl (je Figur eigene IDs)
function Defs({ gid }) {
  return (
    <defs>
      <linearGradient id={`${gid}-base`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#222120" /><stop offset="1" stopColor="#181817" />
      </linearGradient>
      <linearGradient id={`${gid}-on`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#FFB04A" /><stop offset="0.55" stopColor="#FF7A1F" /><stop offset="1" stopColor="#E0401E" />
      </linearGradient>
      <linearGradient id={`${gid}-sek`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#B27243" /><stop offset="1" stopColor="#74462A" />
      </linearGradient>
      <linearGradient id={`${gid}-part`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#45433E" /><stop offset="1" stopColor="#2C2B28" />
      </linearGradient>
      <radialGradient id={`${gid}-glow`} cx="0.5" cy="0.42" r="0.55">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.06" /><stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

const MM_T = {
  de: { front: "Vorne", back: "Hinten", turn: "Figur drehen", tap: "Tipp einen Muskel an", all: "Alle Muskeln", count: (n) => `${n} ${n === 1 ? "Übung" : "Übungen"}` },
  en: { front: "Front", back: "Back", turn: "Turn figure", tap: "Tap a muscle", all: "All muscles", count: (n) => `${n} ${n === 1 ? "exercise" : "exercises"}` },
};
const ON_FRONT = new Set(FRONT.map(([k]) => k));
const ON_BACK = new Set(BACK.map(([k]) => k));

// value = gewählte Muskelgruppe oder null. counts = Anzahl passender Übungen je Muskelgruppe.
// Gruppen ohne Körperstelle (Ganzkörper, Mobility) erscheinen als Knöpfe unter der Figur.
export default function MuscleMap({ bib, value, counts, l, onChange }) {
  const t = MM_T[l] || MM_T.de;
  const gid = `mm${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [hover, setHover] = useState(null);
  const [side, setSide] = useState(() => (value && !ON_FRONT.has(value) && ON_BACK.has(value) ? "back" : "front"));
  // Gewählter Muskel nur hinten sichtbar (z. B. Beinbeuger): Figur dreht sich mit (beim Rendern abgeglichen, ohne Effekt)
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    if (value && side === "front" && !ON_FRONT.has(value) && ON_BACK.has(value)) setSide("back");
    if (value && side === "back" && !ON_BACK.has(value) && ON_FRONT.has(value)) setSide("front");
  }
  const labels = Object.fromEntries(Object.entries(bib?.muskelgruppen || {}).map(([k, v]) => [k, tx(v, l)]));
  const extra = Object.keys(bib?.muskelgruppen || {}).filter((k) => !ON_FRONT.has(k) && !ON_BACK.has(k) && counts[k]);
  const pick = (mg) => onChange(value === mg ? null : mg);
  const shown = hover || value;

  const anchors = useMemo(() => {
    const all = ANCHORS[side].map(([mg, ax, ay, s]) => { const [x, y] = toStage(ax, ay, s); return { mg, x, y, side: s }; });
    // Links unten bleibt Platz für den Drehknopf
    const bySide = (s) => layout(all.filter((a) => a.side === s).sort((a, b) => a.y - b.y), s === "L" ? H - 66 : BOTTOM);
    return [...bySide("L"), ...bySide("R")];
  }, [side]);

  return (
    <div className="mm">
      <div className="mm-stage" style={{ aspectRatio: `${W} / ${H}` }}>
        <svg key={side} className="mm-svg mm-flip" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={t[side]}>
          <Defs gid={gid} />
          <rect x="0" y="0" width={W} height={H} fill={`url(#${gid}-glow)`} />
          <Body side={side} value={value} hover={hover} counts={counts} labels={labels} onPick={pick} setHover={setHover} gid={gid} />
          <g className="mm-leaders" aria-hidden="true">
            {anchors.map((a) => {
              const on = value === a.mg, hv = hover === a.mg, empty = !counts[a.mg];
              return (
                <g key={a.mg + a.side} className={`mm-leader${on ? " is-on" : ""}${hv ? " is-hover" : ""}${empty ? " is-empty" : ""}`}>
                  <path d={leader(a)} />
                  <circle cx={a.x} cy={a.y} r="6" className="mm-dot-halo" />
                  <circle cx={a.x} cy={a.y} r="3.2" className="mm-dot" />
                </g>
              );
            })}
          </g>
        </svg>
        <div className="mm-turn">
          <button type="button" className="mm-turn-btn" onClick={() => setSide(side === "front" ? "back" : "front")}
            aria-label={`${t.turn}: ${t[side === "front" ? "back" : "front"]}`} title={t.turn}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19.5 9.5A8 8 0 0 0 5.6 7.2" /><path d="M19.8 4.5v5h-5" /><path d="M4.5 14.5a8 8 0 0 0 13.9 2.3" /><path d="M4.2 19.5v-5h5" />
            </svg>
          </button>
          <span className="mm-turn-side" aria-live="polite">{t[side]}</span>
        </div>
        {anchors.map((a) => {
          const n = counts[a.mg] || 0;
          const on = value === a.mg;
          return (
            <button key={a.mg + a.side} type="button" disabled={!n} aria-pressed={on}
              className={`mm-lab is-${a.side}${on ? " is-on" : ""}${hover === a.mg ? " is-hover" : ""}`}
              style={{ top: `${(a.ly / H) * 100}%` }}
              onClick={() => pick(a.mg)} onMouseEnter={() => setHover(a.mg)} onMouseLeave={() => setHover(null)}>
              {on && <svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              {labels[a.mg]}
            </button>
          );
        })}
      </div>

      <div className="mm-status" aria-live="polite">
        <b>{shown ? labels[shown] : t.tap}</b>
        {shown && <span>{t.count(counts[shown] || 0)}</span>}
      </div>
      {(extra.length > 0 || value) && (
        <div className="mm-extra">
          {extra.map((k) => (
            <button key={k} type="button" className={`mb-pill${value === k ? " is-on" : ""}`} onClick={() => pick(k)}>{labels[k]}</button>
          ))}
          {value && <button type="button" className="mb-link" onClick={() => onChange(null)}>{t.all}</button>}
        </div>
      )}
    </div>
  );
}

// ---------- Muskeln einer Übung ----------
const MF_T = {
  de: { front: "Vorne", back: "Hinten", primary: "Hauptmuskel", secondary: "Arbeitet mit", title: "Beanspruchte Muskeln" },
  en: { front: "Front", back: "Back", primary: "Primary", secondary: "Assists", title: "Muscles worked" },
};

// Kleine Figur, vorne und hinten: Hauptmuskel in Flammen-Orange, mitarbeitende Muskeln gedämpft.
// u = Eintrag der Übungsbibliothek (mg, sek), gruppen = bib.muskelgruppen
export function MuscleFocus({ u, gruppen, l }) {
  const t = MF_T[l] || MF_T.de;
  const gid = `mf${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (!u?.mg || !gruppen) return null;
  const sek = (u.sek || []).filter((k) => k !== u.mg && gruppen[k]);
  const paint = (mg) => mg === u.mg
    ? { cls: "mm-part is-on mf-part", fill: `url(#${gid}-on)` }
    : sek.includes(mg)
      ? { cls: "mm-part mf-part is-sek", fill: `url(#${gid}-sek)` }
      : { cls: "mm-part mf-part", fill: `url(#${gid}-part)` };
  const used = [u.mg, ...sek];
  const sides = ["front", "back"].filter((s) => used.some((k) => (s === "front" ? ON_FRONT : ON_BACK).has(k)));
  return (
    <div className="mf" role="group" aria-label={t.title}>
      {sides.length > 0 && (
        <div className="mf-figs">
          {sides.map((side) => (
            <figure key={side} className="mf-fig">
              <svg viewBox="30 0 140 446" className="mf-svg" aria-hidden="true">
                <Defs gid={gid} />
                <Figure side={side} gid={gid} paint={paint} />
              </svg>
              <figcaption>{t[side]}</figcaption>
            </figure>
          ))}
        </div>
      )}
      <dl className="mf-legend">
        <div><dt><i className="mf-dot is-p" />{t.primary}</dt><dd>{tx(gruppen[u.mg], l)}</dd></div>
        {sek.length > 0 && <div><dt><i className="mf-dot is-s" />{t.secondary}</dt><dd>{sek.map((k) => tx(gruppen[k], l)).join(", ")}</dd></div>}
      </dl>
    </div>
  );
}

// Übungsdetails (Heute, Plan): Figur aus der geladenen Bibliothek, sonst der bisherige Text (fallback)
export function ExerciseMuscles({ id, l, fallback = null }) {
  const bib = useMuskelBib();
  const u = bib?.uebungen?.[id];
  return u ? <MuscleFocus u={u} gruppen={bib.muskelgruppen} l={l} /> : fallback;
}
