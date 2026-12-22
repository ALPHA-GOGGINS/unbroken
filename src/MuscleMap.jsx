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
  ["nacken_trapez", "M110.2 55 C114.5 64 126.3 70 141.6 74 L132.8 79 C122.5 77 113.5 74 107.5 69 Z"],
  ["schulter_vorne", "M128.3 80 C136 75 145 75.5 150.3 79 C152.8 91 151.9 105 150.7 118 C143.5 112 135.2 100 128.6 87 Z"],
  ["schulter_seite", "M152.6 79 C160 80 165.8 88 166.7 98 C166.2 109 160.5 119 153.1 126 C154.3 110 155.6 94 152.6 79 Z"],
  ["brust", "M102.3 80 C111.3 77 121.5 78 129.5 83 C136.8 92 142.1 99 145.6 106 C136.6 115 124.1 121 111 121 C106 121 102.8 119 102.2 116.5 Z"],
  ["bizeps", "M146.4 117.6 C153.2 113 163.1 116.3 166.3 126 C169.6 137.8 168.3 152 163.1 162.4 C155.8 161 150.2 151.4 146.9 139.6 C144.9 129.7 144.4 122.7 146.4 117.6 Z"],
  ["unterarm", "M162.3 167.5 C169.9 164.9 176.2 168.4 179.9 176.1 C183.2 187.9 183.1 201.9 180.8 218.2 C179.6 226.3 177.6 231.5 175.6 236.6 L171.4 237 C171.3 220.9 169.9 203 166.9 187.2 C165.1 179.3 164 173.4 162.3 167.5 Z"],
  ["unterarm", "M151.3 172.4 C154.5 168.1 158.1 166.8 160.5 167.1 C163.3 179.4 165.7 195.3 167 211.2 C168.3 221.2 169 229.1 169.6 237.1 L165.4 237.4 C161.5 225.7 156.8 212 153.3 198.3 C150.6 186.5 149.9 177.5 151.3 172.4 Z"],
  // Bauch in vier Reihen, Obliquen (schräge Bauchmuskeln mit Sägezahnmuskel)
  ["bauch", "M101.6 123 C106.6 121.5 112 121.5 115.8 123.5 L115 141 C110.3 142.5 105.7 142.5 101.6 141.5 Z"],
  ["bauch", "M101.5 144 C105.7 143.5 110.3 143.5 114.9 143 L114.1 161.5 C109.7 162.5 105.3 162.5 101.5 162 Z"],
  ["bauch", "M101.4 164.5 C105.3 164.5 109.6 164.5 114 164 L113.3 182 C109.1 183 105 183 101.4 182.5 Z"],
  ["bauch", "M101.4 185 L113.2 184.5 C113.2 197 110.3 209 101.4 221 Z"],
  ["obliquen", "M119 125 C126 126 133.3 130 136.3 136.5 C136 156 132 178 126 196 C122.6 202 118.5 206 115.8 208 C116.5 182 118.6 150 119 125 Z"],
  ["obliquen", "M139.2 110 C142.9 113 144.1 118 143 124 C141 128 138.5 131 136.2 133 C134.7 126 134 120 134.4 115 Z"],
  ["abduktoren", "M128.5 200 C134.1 203 138.9 211 141.2 222 C142.4 230 141.3 236 139.6 240 C136.1 230 132.2 216 128.5 200 Z"],
  ["quadrizeps", "M126.3 221 C132.5 221 138.1 231 140.3 245 C142.2 265 138.3 287 132.5 301 C128.5 305 124.5 303 123.5 297 C124.9 273 124.4 248 126.3 221 Z"],
  ["quadrizeps", "M113 223 C119 218 124.4 220 124.9 230 C126.6 254 125.3 278 121.5 297 C117.5 301 113.5 297 112.6 289 C110.7 267 110.4 243 113 223 Z"],
  ["quadrizeps", "M106.6 263 C110.7 267 113.7 277 115 293 C114.5 303 110.5 307 106.5 303 C103.5 293 103.5 277 106.6 263 Z"],
  ["adduktoren", "M102.4 231 C105.8 227 110.1 225.5 112.6 227.5 C110.4 245 108.6 259 106.1 269 C103 261 101.5 247 102.4 231 Z"],
  ["waden", "M106.3 331 C110.4 327 114.7 331 115.3 341 C116.4 357 113.7 372 110.3 385 C106.2 381 104.3 365 104.5 349 C104.4 341 104.3 335 106.3 331 Z"],
  ["schienbein", "M116.4 333 C120 330.5 123.6 330.5 125.5 334 C125.8 356 123.9 378 122.5 399 L116.5 399 C116.6 378 117 356 116.4 333 Z"],
  ["waden", "M129.6 328 C135.6 334 139.8 348 137.4 362 C135.2 374 131.4 384 127.9 392 C125.4 380 125.6 360 126.9 342 C126.3 336 127.8 330 129.6 328 Z"],
];
const BACK = [
  ["nacken_trapez", "M100.6 47 L110.4 50 C114.7 62 127.4 70 146.2 76 C138.5 80 129.6 84 120.6 88 C113.6 104 106.5 126 100.5 153 Z"],
  ["rhomboiden", "M121.2 90 C124.7 90.5 127.6 91 130.5 92 C127.3 100 124.2 107 122.2 114 C119.2 120 115.2 126 111.2 131 C110.9 122 112.3 112 114.7 104 C116.5 99 118.9 94 121.2 90 Z"],
  ["schulter_hinten", "M133 84 C141.8 78 152 79 156.3 83 C159.9 97 157.6 111 152.9 123 C145.1 113 138.6 100 133 84 Z"],
  ["schulter_seite", "M158.5 82 C164.5 86 167.5 96 165.8 107 C164.2 116 159.6 122 154.8 126 C159 113 161 98 158.5 82 Z"],
  // Rotatoren (Untergrätenmuskel, Rundmuskel), Lat
  ["rotatoren", "M126 104 C130.3 96 135.6 90 140.7 90 C145 99 146 109 143 118 C136.2 120 129.8 118 125.1 113 Z"],
  ["rotatoren", "M124.7 121 L143.9 120 C145.6 125 143.6 129 139.6 131 L126.5 127 Z"],
  ["lat", "M113.4 131 C123.8 128 135.8 126 145.1 125 C145.2 140 139.8 157 132.4 173 C125.7 187 118.7 197 111.5 202 C109.5 186 108.8 160 113.4 131 Z"],
  ["unterer_ruecken", "M101.5 157 C104.5 154 107.4 155 109.2 161 C110.3 176 110.4 191 110.6 205 C107.5 209 104.2 213 101.4 215 Z"],
  ["trizeps", "M146.4 118.6 C155.7 113.8 165.6 117.1 168.8 126.8 C172.2 140.6 169.8 154.9 163.4 165.4 C156 164 150.5 154.4 147.1 142.6 C145.1 132.7 144.5 124.7 146.4 118.6 Z"],
  ["unterarm", "M162.3 167.5 C169.9 164.9 176.2 168.4 179.9 176.1 C183.2 187.9 183.1 201.9 180.8 218.2 C179.6 226.3 177.6 231.5 175.6 236.6 L171.4 237 C171.3 220.9 169.9 203 166.9 187.2 C165.1 179.3 164 173.4 162.3 167.5 Z"],
  ["unterarm", "M151.3 172.4 C154.5 168.1 158.1 166.8 160.5 167.1 C163.3 179.4 165.7 195.3 167 211.2 C168.3 221.2 169 229.1 169.6 237.1 L165.4 237.4 C161.5 225.7 156.8 212 153.3 198.3 C150.6 186.5 149.9 177.5 151.3 172.4 Z"],
  ["po", "M111.6 205 C120.2 199 129.3 199 135.7 207 C131.8 210 124.2 209 116.8 210.5 Z"],
  ["po", "M101.4 216 C111.2 208 124.1 207 133.9 214 C140.5 224 141.5 239 136 249 C126.2 257 112.1 257 101.5 251 Z"],
  ["beinbeuger", "M122.7 259 C130.2 257 138.3 257 140.6 263 C141.5 281 138 299 132 313 C128 315 124 313 123 307 C122.1 291 121.8 275 122.7 259 Z"],
  ["beinbeuger", "M106.6 257 C112.1 259 117.7 259 120.7 259 C120.8 277 120.5 295 119.5 311 C115.5 315 110 313 108 307 C105 291 104.6 273 106.6 257 Z"],
  ["adduktoren", "M101.5 255 C103 257 104 259 104.6 263 C103.5 277 103.5 291 105.5 305 C103 297 101.5 281 101.5 265 Z"],
  ["waden", "M106.7 325 C110 319 116.1 319 118.5 325 C120.7 341 119.7 357 114.9 369 C110.6 371 107 367 106 357 C105 345 104.8 333 106.7 325 Z"],
  ["waden", "M120.9 323 C126.1 319 132.4 321 135.5 329 C139.6 343 137.3 357 129.9 367 C125.4 371 121.8 369 121.2 361 C120.7 349 119.8 335 120.9 323 Z"],
  ["waden", "M109.5 371 C114.6 376 125.1 376 131.8 370 C130.4 383 126.2 395 124 405 L114.5 405 C112.6 395 109.8 383 109.5 371 Z"],
];
// Umriss der rechten Körperhälfte (Rumpf mit Bein, Arm getrennt), nicht anklickbar
const OUTLINE = [
  "M100 49 L111.7 50.5 C112.6 57.5 114.1 62 117.2 66 C125.1 70 135.9 73 145 76 C153.2 80 152.6 96 145.7 112 C141 128 136.7 146 134.1 160 C130.8 176 127.9 188 130.3 200 C135.3 208 140.8 222 143 240 C145 260 140.9 282 135.5 303 C134.5 313 136.1 322 136.7 330 C140.8 344 139.5 362 132.6 380 C128.9 392 126.5 400 127.5 408 C132.5 416 139.5 423 139.5 429.5 C136.5 435 120 435.5 111 432.5 C110 421 112 411 112 402 C108.2 388 103.2 370 103.3 352 C103.3 340 105.3 332 106.2 326 C104 316 104 306 105 298 C102 280 101 256 101 238 L100 234 Z",
  "M140.3 78.9 C154.5 76.3 165.3 83 168 94.8 C170.2 106.7 168.6 116.8 169.3 126.8 C171 140.7 170.3 154.8 169.3 164.9 C175.6 168.4 181 176 183.8 187.9 C186.1 201.7 184.9 217.9 183.8 234 C189.4 243.6 192.1 255.4 189.5 267.7 C186.5 276.4 174 277.4 169.7 269.2 C166.5 259.4 165.2 249.5 165.6 239.4 C161.5 225.7 156.1 211.1 153.2 197.3 C150.6 187.5 149.9 177.5 150.4 169.4 C147.7 157.6 145.4 143.7 144.3 129.8 C143.4 117.8 140.8 101 135.1 89.4 Z",
];
// Schlüsselbein, Kniescheibe, Schienbein: nur angedeutet
const STATIC = {
  front: [
    "M166.3 240.4 L181.8 239.2 C187.2 246.8 189.7 255.6 187.5 265.8 C184.5 274.1 174.4 274.9 170.8 267.1 C167.7 258.3 166.4 249.4 166.3 240.4 Z",
    "M113 404 L126 404 C128 412 135 420 137 427 C134 432 120 432 112.5 429.5 C112 420 112.5 411 113 404 Z",
  ],
  back: [
    "M166.3 240.4 L181.8 239.2 C187.2 246.8 189.7 255.6 187.5 265.8 C184.5 274.1 174.4 274.9 170.8 267.1 C167.7 258.3 166.4 249.4 166.3 240.4 Z",
    "M113 408 L125.5 408 C127 415 129 422 129 429 C125 433 116 433 112.5 430 C112 422 112.5 415 113 408 Z",
  ],
};
const DETAIL = {
  front: ["M103.4 75 C113.5 73 124.7 74 137.2 77", "M111 52 C108.1 60 105.3 66 102.8 72", "M115.8 209 C111.4 217 106.3 224 102 230", "M111 309 C116 306 124 306 128 309 C129 316 126.3 321 119.8 322 C113.7 321 110.5 316 111 309 Z", "M117 333 C118.1 356 117.6 380 116.5 400"],
  back: ["M108 318 C114.2 322 124.4 322 132 318"],
};
// Feine Linien für die Muskelstruktur, nicht anklickbar
const LINES = {
  front: ["M104.6 92 C114.9 90 126.4 93 136.4 99", "M174.4 175.6 C170.9 191.9 167.5 210.2 166.9 233.3", "M135.4 221 C126.7 241 117.2 263 109 297", "M137.6 139 L131.9 143 M137.7 146 L132.2 150"],
  back: ["M158.3 123.7 C157 137.8 158 150.8 161.3 162.5", "M130.4 263 C131.4 279 130.1 295 128 309", "M100 53 L100 214"],
};
// Punkt je Muskelgruppe (Figur-Koordinaten der rechten Hälfte) und Seite der Beschriftung.
// "L" = linke Spalte (Punkt auf der gespiegelten Hälfte), "R" = rechte Spalte.
const ANCHORS = {
  front: [
    ["nacken_trapez", 123.7, 71, "L"], ["schulter_vorne", 140.2, 92, "L"], ["bizeps", 157.1, 139.8, "L"], ["bauch", 108, 152, "L"], ["abduktoren", 135.3, 220, "L"], ["quadrizeps", 119.3, 262, "L"],
    ["schulter_seite", 160.1, 102, "R"], ["brust", 121.5, 102, "R"], ["obliquen", 124.8, 168, "R"], ["unterarm", 166.5, 197.2, "R"], ["adduktoren", 106.5, 246, "R"], ["schienbein", 121, 365, "R"],
  ],
  back: [
    ["nacken_trapez", 113.5, 74, "L"], ["rhomboiden", 119, 110, "L"], ["trizeps", 158.5, 141.7, "L"], ["unterer_ruecken", 105.4, 186, "L"], ["beinbeuger", 128.3, 284, "L"], ["waden", 113.3, 345, "L"],
    ["schulter_hinten", 147.9, 98, "R"], ["rotatoren", 134.8, 108, "R"], ["lat", 126.3, 160, "R"], ["unterarm", 166.5, 197.2, "R"], ["po", 120.6, 232, "R"],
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
      <ellipse cx="100" cy="438" rx="62" ry="5" className="mm-floor" />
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
      <linearGradient id={`${gid}-pri`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#FF7A3D" /><stop offset="0.55" stopColor="#F24A1E" /><stop offset="1" stopColor="#C42A17" />
      </linearGradient>
      <linearGradient id={`${gid}-sek`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#FFE36A" /><stop offset="0.55" stopColor="#F5C22E" /><stop offset="1" stopColor="#D49A14" />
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
  de: { front: "Vorne", back: "Hinten", primary: "Hauptmuskel", secondary: "Nebenmuskeln", title: "Beanspruchte Muskeln" },
  en: { front: "Front", back: "Back", primary: "Primary", secondary: "Secondary", title: "Muscles worked" },
};

// Kleine Figur, vorne und hinten: Hauptmuskel in Rot-Orange, Nebenmuskeln in Gelb.
// u = Eintrag der Übungsbibliothek (mg, sek), gruppen = bib.muskelgruppen
export function MuscleFocus({ u, gruppen, l }) {
  const t = MF_T[l] || MF_T.de;
  const gid = `mf${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (!u?.mg || !gruppen) return null;
  const sek = (u.sek || []).filter((k) => k !== u.mg && gruppen[k]);
  const paint = (mg) => mg === u.mg
    ? { cls: "mm-part is-on mf-part", fill: `url(#${gid}-pri)` }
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
              <svg viewBox="14 0 172 446" className="mf-svg" aria-hidden="true">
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
