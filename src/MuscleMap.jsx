import { useState } from "react";
import { tx } from "./tx";
import "./muscle-map.css";

// Gezeichnete Figur, vorne und hinten. Muskel antippen = Muskelgruppe wählen.
// Schlüssel sind die Muskelgruppen der Übungsbibliothek (bib.muskelgruppen), sie werden nie angezeigt.
// Gezeichnet wird nur die rechte Körperhälfte, die linke ist gespiegelt (viewBox 0–200, Mitte x = 100).

const FRONT = [
  ["nacken_trapez", "M105 57 C110 63 119 67 129 70 L119 75 C113 73 108 71 104 67 Z"],
  ["schulter_vorne", "M121 76 C125 71 131 70 136 72 C139 82 138 94 135 104 C129 98 124 88 121 76 Z"],
  ["schulter_seite", "M131 69 C141 67 150 73 152 85 C153 95 151 103 147 109 C143 99 141 87 138 75 Z"],
  ["brust", "M102 76 C110 72 120 73 129 79 C135 88 135 100 130 108 C121 114 109 114 102 110 Z"],
  ["bizeps", "M137 109 C144 105 152 109 153 119 C155 132 153 145 148 155 C142 153 138 145 136 134 C135 124 135 115 137 109 Z"],
  ["unterarm", "M146 160 C153 158 159 164 160 176 C162 192 160 207 156 220 L146 220 C142 205 140 190 141 177 C142 168 143 162 146 160 Z"],
  ["rumpf", "M101 115 L112 115 C115 131 115 160 113 186 C109 192 104 194 101 194 Z"],
  ["rumpf", "M116 116 C123 116 128 119 130 125 C131 142 129 161 125 179 C121 186 117 188 115 188 C117 161 118 135 116 116 Z"],
  ["adduktoren", "M101 207 C104 207 107 209 108 213 C106 236 106 255 108 271 C104 265 101 250 101 230 Z"],
  ["quadrizeps", "M110 205 C119 199 130 201 136 211 C140 233 138 262 132 290 C126 299 117 301 111 296 C107 270 105 237 110 205 Z"],
  ["waden", "M113 319 C119 315 128 317 131 325 C134 344 132 366 128 391 L118 391 C114 367 110 343 113 319 Z"],
];
const BACK = [
  ["nacken_trapez", "M100 52 L105 54 C111 62 121 66 131 70 C123 79 113 92 100 113 Z"],
  ["schulter_hinten", "M131 70 C141 68 150 74 152 86 C151 96 147 104 142 108 C138 96 135 84 131 74 Z"],
  ["schulter_seite", "M129 69 C133 67 137 67 140 69 C136 73 133 74 131 74 Z"],
  ["ruecken", "M104 98 C114 86 124 78 134 79 C138 93 136 111 132 128 C126 146 116 159 106 167 L101 167 L101 115 Z"],
  ["unterer_ruecken", "M101 170 L108 169 C114 176 118 184 120 194 L101 196 Z"],
  ["trizeps", "M136 110 C144 106 152 110 154 120 C156 133 154 146 149 156 C143 154 139 146 137 135 C136 125 135 116 136 110 Z"],
  ["unterarm", "M146 160 C153 158 159 164 160 176 C162 192 160 207 156 220 L146 220 C142 205 140 190 141 177 C142 168 143 162 146 160 Z"],
  ["po", "M101 198 C112 194 126 196 134 206 C138 218 136 231 128 237 C118 241 106 239 101 233 Z"],
  ["beinbeuger", "M106 242 C116 244 128 242 135 238 C138 257 136 278 130 296 C124 302 116 302 110 296 C106 278 104 259 106 242 Z"],
  ["adduktoren", "M101 237 C103 239 104 241 104 244 C103 258 103 270 105 282 C102 276 101 262 101 248 Z"],
  ["waden", "M110 317 C118 311 130 313 133 325 C136 341 132 358 126 370 C120 376 114 372 111 362 C108 348 108 331 110 317 Z"],
];
// Nicht anklickbar: Kopf, Hals, Hände, Becken, Knie, Füße
// Feine Linien für Muskelstruktur, nicht anklickbar
const LINES = {
  front: ["M102 134 L112 133", "M102 153 L113 152", "M102 171 L112 171", "M121 222 C123 246 123 268 121 290"],
  back: ["M118 98 C122 112 124 124 124 138", "M120 262 C121 274 121 284 120 294"],
};
const BASE = {
  front: [
    "M100 46 L107 46 C107 54 108 60 110 64 L104 68 L100 70 Z",
    "M146 222 L157 222 C160 230 159 240 154 247 C149 247 145 239 145 231 Z",
    "M101 196 C108 194 114 190 118 188 C124 186 130 184 133 192 C136 200 134 206 128 202 C120 200 112 202 108 206 L101 206 Z",
    "M112 299 C118 303 126 302 131 296 C134 304 133 313 129 318 C123 314 117 314 112 318 C110 312 110 305 112 299 Z",
    "M118 393 L129 393 C134 401 137 409 132 414 L115 414 C113 406 114 399 118 393 Z",
  ],
  back: [
    "M100 46 L107 46 C107 52 108 56 110 58 L104 62 L100 62 Z",
    "M146 222 L157 222 C160 230 159 240 154 247 C149 247 145 239 145 231 Z",
    "M121 196 C126 190 132 188 134 196 Z",
    "M110 299 C116 304 125 304 131 298 C133 306 133 312 131 316 C124 311 116 311 110 315 C109 309 109 304 110 299 Z",
    "M114 372 C118 376 123 375 126 372 L128 393 L117 393 Z",
    "M117 395 L129 395 C133 402 135 409 131 414 L116 414 C114 407 114 401 117 395 Z",
  ],
};

function Figure({ side, value, counts, labels, onPick, hover, setHover }) {
  const parts = side === "front" ? FRONT : BACK;
  // Unterlage: alle Formen mit dickem Rand in Grundfarbe. Daraus wird eine geschlossene Silhouette,
  // die Lücken zwischen den Muskeln lesen sich dann als Muskelgrenzen.
  const under = (mirror) => (
    <g transform={mirror ? "matrix(-1 0 0 1 200 0)" : undefined} className="mm-under" aria-hidden="true">
      {[...BASE[side], ...parts.map(([, d]) => d)].map((d, i) => <path key={i} d={d} />)}
    </g>
  );
  const half = (mirror) => (
    <g transform={mirror ? "matrix(-1 0 0 1 200 0)" : undefined}>
      {BASE[side].map((d, i) => <path key={`b${i}`} d={d} className="mm-base" />)}
      {parts.map(([mg, d], i) => {
        const n = counts[mg] || 0;
        const cls = `mm-part${value === mg ? " is-on" : ""}${hover === mg ? " is-hover" : ""}${n ? "" : " is-empty"}`;
        return (
          <path key={i} d={d} className={cls} onClick={n ? () => onPick(mg) : undefined}
            onMouseEnter={() => setHover(mg)} onMouseLeave={() => setHover(null)}>
            <title>{labels[mg]}</title>
          </path>
        );
      })}
      {LINES[side].map((d, i) => <path key={`l${i}`} d={d} className="mm-line" />)}
    </g>
  );
  return (
    <svg className="mm-svg" viewBox="40 0 120 420" role="group" aria-label={side}>
      <ellipse cx="100" cy="31" rx="15" ry="19" className="mm-base" />
      {under(false)}
      {under(true)}
      {half(false)}
      {half(true)}
    </svg>
  );
}

const MM_T = {
  de: { front: "Vorne", back: "Hinten", tap: "Tipp einen Muskel an", all: "Alle Muskeln", count: (n) => `${n} Übungen` },
  en: { front: "Front", back: "Back", tap: "Tap a muscle", all: "All muscles", count: (n) => `${n} exercises` },
};

// value = gewählte Muskelgruppe oder null. counts = Anzahl passender Übungen je Muskelgruppe.
// Gruppen ohne Körperstelle (Ganzkörper, Mobility) erscheinen als Knöpfe unter der Figur.
export default function MuscleMap({ bib, value, counts, l, onChange }) {
  const t = MM_T[l] || MM_T.de;
  const [hover, setHover] = useState(null);
  const labels = Object.fromEntries(Object.entries(bib?.muskelgruppen || {}).map(([k, v]) => [k, tx(v, l)]));
  const onMap = new Set([...FRONT, ...BACK].map(([k]) => k));
  const extra = Object.keys(bib?.muskelgruppen || {}).filter((k) => !onMap.has(k) && counts[k]);
  const pick = (mg) => onChange(value === mg ? null : mg);
  const shown = hover || value;
  return (
    <div className="mm">
      <div className="mm-figs">
        {["front", "back"].map((side) => (
          <figure key={side} className="mm-fig">
            <Figure side={side} value={value} counts={counts} labels={labels} onPick={pick} hover={hover} setHover={setHover} />
            <figcaption>{t[side]}</figcaption>
          </figure>
        ))}
      </div>
      <div className="mm-status" aria-live="polite">
        <b>{shown ? labels[shown] : value ? labels[value] : t.tap}</b>
        {shown && <span>{t.count(counts[shown] || 0)}</span>}
      </div>
      <div className="mm-extra">
        {extra.map((k) => (
          <button key={k} type="button" className={`mb-pill${value === k ? " is-on" : ""}`} onClick={() => pick(k)}>{labels[k]}</button>
        ))}
        {value && <button type="button" className="mb-link" onClick={() => onChange(null)}>{t.all}</button>}
      </div>
    </div>
  );
}
