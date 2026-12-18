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
  ["unterarm", "M162.3 167.5 C169.9 164.9 176.2 168.4 179.9 176.1 C183.2 187.9 183.1 201.9 180.8 218 C179.6 225.5 177.6 230.3 175.6 235.1 L171.4 235.4 C171.3 220.5 169.9 203 166.9 187.2 C165.1 179.3 164 173.4 162.3 167.5 Z"],
  ["unterarm", "M151.3 172.4 C154.5 168.1 158.1 166.8 160.5 167.1 C163.3 179.4 165.7 195.3 167 211.2 C168.3 220.7 169 228.2 169.6 235.6 L165.4 235.9 C161.5 225 156.8 212 153.3 198.3 C150.6 186.5 149.9 177.5 151.3 172.4 Z"],
  // Bauch in vier Reihen, Obliquen (schräge Bauchmuskeln mit Sägezahnmuskel)
  ["bauch", "M101.6 123 C106.6 121.5 112 121.5 115.8 123.5 L115 141 C110.3 142.5 105.7 142.5 101.6 141.5 Z"],
  ["bauch", "M101.5 144 C105.7 143.5 110.3 143.5 114.9 143 L114.1 161.5 C109.7 162.5 105.3 162.5 101.5 162 Z"],
  ["bauch", "M101.5 164.5 C105.3 164.5 109.7 164.5 114 164 L113.5 182 C109.3 183 105.1 183 101.4 182.5 Z"],
  ["bauch", "M101.4 185 L113.4 184.5 C113.8 197 111 209 101.6 220.6 Z"],
  ["obliquen", "M119 125 C126 126 133.3 130 136.3 136.5 C136 156 132.4 178 127 196 C123.7 202 119.7 206 116.8 208 C116.8 182 118.6 150 119 125 Z"],
  ["obliquen", "M139.2 110 C142.9 113 144.1 118 143 124 C141 128 138.5 131 136.2 133 C134.7 126 134 120 134.4 115 Z"],
  ["abduktoren", "M129.8 200 C136 203 141.9 211 146.3 221.5 C149 228.9 148.1 234.5 146 238.2 C141.7 228.9 135.4 215.9 129.8 200 Z"],
  ["quadrizeps", "M129.5 220.6 C136.4 220.6 144.2 229.9 146.8 242.9 C148.8 261.5 142.4 282 135 295 C130.5 298.7 126.3 296.8 125.5 291.3 C128.5 268.9 128.4 245.7 129.5 220.6 Z"],
  ["quadrizeps", "M114.6 222.4 C121 217.8 127.2 219.7 128.8 228.9 C130.9 251.3 128.7 273.6 123.3 291.3 C118.8 295 114.6 291.3 113.9 283.8 C112.4 263.4 112.1 241 114.6 222.4 Z"],
  ["quadrizeps", "M107.6 259.6 C112.4 263.4 115.5 272.7 116.5 287.5 C115.6 296.8 111.2 300.6 107 296.8 C103.8 287.5 104 272.7 107.6 259.6 Z"],
  ["adduktoren", "M102.8 229.9 C106.7 226.2 111.5 224.8 114.5 226.6 C112.1 242.9 109.9 255.9 107.1 265.2 C103.5 257.8 101.7 244.8 102.8 229.9 Z"],
  ["waden", "M106.7 322.9 C111 319.2 115.6 322.9 116.3 332.2 C117.4 347.1 114.1 361 110.4 373.1 C106.3 369.4 104.5 354.5 104.8 339.6 C104.7 332.2 104.5 326.6 106.7 322.9 Z"],
  ["schienbein", "M117.4 324.7 C121.1 322.4 125 322.4 127.1 325.7 C127.3 346.1 124.4 366.6 122.6 386.1 L116.5 386.1 C117 366.6 118 346.1 117.4 324.7 Z"],
  ["waden", "M131.3 320.1 C137.9 325.7 142.6 338.7 139.1 351.7 C136.1 362.9 131.8 372.2 128.1 379.6 C125.8 368.5 126.9 349.9 128.7 333.1 C127.9 327.5 129.4 321.9 131.3 320.1 Z"],
];
const BACK = [
  ["nacken_trapez", "M100.6 47 L110.4 50 C114.7 62 127.4 70 146.2 76 C138.5 80 129.6 84 120.6 88 C113.6 104 106.5 126 100.5 153 Z"],
  ["rhomboiden", "M121.2 90 C124.7 90.5 127.6 91 130.5 92 C127.3 100 124.2 107 122.2 114 C119.2 120 115.2 126 111.2 131 C110.9 122 112.3 112 114.7 104 C116.5 99 118.9 94 121.2 90 Z"],
  ["schulter_hinten", "M133 84 C141.8 78 152 79 156.3 83 C159.9 97 157.6 111 152.9 123 C145.1 113 138.6 100 133 84 Z"],
  ["schulter_seite", "M158.5 82 C164.5 86 167.5 96 165.8 107 C164.2 116 159.6 122 154.8 126 C159 113 161 98 158.5 82 Z"],
  // Rotatoren (Untergrätenmuskel, Rundmuskel), Lat
  ["rotatoren", "M126 104 C130.3 96 135.6 90 140.7 90 C145 99 146 109 143 118 C136.2 120 129.8 118 125.1 113 Z"],
  ["rotatoren", "M124.7 121 L143.9 120 C145.6 125 143.6 129 139.6 131 L126.5 127 Z"],
  ["lat", "M113.4 131 C123.8 128 135.8 126 145.1 125 C145.2 140 139.8 157 132.8 173 C126.3 187 119.5 197 112.1 202 C109.7 186 108.8 160 113.4 131 Z"],
  ["unterer_ruecken", "M101.5 157 C104.5 154 107.4 155 109.3 161 C110.4 176 110.7 191 111.3 205 C108 209 104.6 213 101.6 215 Z"],
  ["trizeps", "M146.4 118.6 C155.7 113.8 165.6 117.1 168.8 126.8 C172.2 140.6 169.8 154.9 163.4 165.4 C156 164 150.5 154.4 147.1 142.6 C145.1 132.7 144.5 124.7 146.4 118.6 Z"],
  ["unterarm", "M162.3 167.5 C169.9 164.9 176.2 168.4 179.9 176.1 C183.2 187.9 183.1 201.9 180.8 218 C179.6 225.5 177.6 230.3 175.6 235.1 L171.4 235.4 C171.3 220.5 169.9 203 166.9 187.2 C165.1 179.3 164 173.4 162.3 167.5 Z"],
  ["unterarm", "M151.3 172.4 C154.5 168.1 158.1 166.8 160.5 167.1 C163.3 179.4 165.7 195.3 167 211.2 C168.3 220.7 169 228.2 169.6 235.6 L165.4 235.9 C161.5 225 156.8 212 153.3 198.3 C150.6 186.5 149.9 177.5 151.3 172.4 Z"],
  ["po", "M112.2 205 C121.1 199 130.7 199 138 207 C134.1 210 125.9 209 118.1 210.5 Z"],
  ["po", "M101.6 215.9 C111.9 208 125.6 207 137 214 C145.8 223.4 148.2 237.3 141.7 246.6 C130.4 254.1 114 254.1 101.7 248.5 Z"],
  ["beinbeuger", "M126.3 255.9 C135 254.1 144.4 254.1 147 259.6 C146.6 276.4 141 293.1 133.8 306.1 C129.5 308 125.4 306.1 124.5 300.6 C124.3 285.7 124.9 270.8 126.3 255.9 Z"],
  ["beinbeuger", "M107.6 254.1 C114 255.9 120.5 255.9 124 255.9 C123.6 272.7 122.3 289.4 120.7 304.3 C116.3 308 110.6 306.1 108.5 300.6 C105.5 285.7 105.2 268.9 107.6 254.1 Z"],
  ["adduktoren", "M101.7 252.2 C103.5 254.1 104.7 255.9 105.3 259.6 C104 272.7 103.9 285.7 105.9 298.7 C103.2 291.3 101.7 276.4 101.8 261.5 Z"],
  ["waden", "M107.1 317.3 C110.5 311.7 116.9 311.7 119.5 317.3 C122.1 332.2 120.8 347.1 115.4 358.2 C110.9 360.1 107.2 356.4 106.4 347.1 C105.3 335.9 105.1 324.7 107.1 317.3 Z"],
  ["waden", "M122 315.4 C127.4 311.7 134.1 313.6 137.6 321 C142.3 334 139.4 347.1 131.1 356.4 C126.2 360.1 122.6 358.2 122.2 350.8 C122.1 339.6 121 326.6 122 315.4 Z"],
  ["waden", "M109.8 360.1 C115 364.7 125.7 364.7 132.9 359.1 C130.9 371.2 126.4 382.4 124 391.7 L114.5 391.7 C112.7 382.4 109.9 371.2 109.8 360.1 Z"],
];
// Umriss der rechten Körperhälfte (Rumpf mit Bein, Arm getrennt), nicht anklickbar
const OUTLINE = [
  "M100 49 L111.7 50.5 C112.6 57.5 114.1 62 117.2 66 C125.1 70 135.9 73 145 76 C153.2 80 152.6 96 145.7 112 C141 128 136.7 146 134.2 160 C131.2 176 128.5 188 131.7 200 C137.6 208 145.8 221.5 150 238.2 C152.1 256.9 145.9 277.3 138.1 296.8 C136.5 306.1 138 314.5 138.8 321.9 C143.7 335 141.4 351.7 133.2 368.5 C129.1 379.6 126.5 387.1 127.5 394.5 C132.5 401.9 139.5 408.4 139.5 414.5 C136.5 419.6 120 420.1 111 417.3 C110 406.6 112 397.3 112 388.9 C108.3 375.9 103.3 359.1 103.5 342.4 C103.5 331.2 105.6 323.8 106.5 318.2 C104.2 308.9 104.3 299.6 105.4 292.2 C102.3 275.4 101.2 253.1 101.1 236.4 L100 232.7 Z",
  "M140.3 78.9 C154.5 76.3 165.3 83 168 94.8 C170.2 106.7 168.6 116.8 169.3 126.8 C171 140.7 170.3 154.8 169.3 164.9 C175.6 168.4 181 176 183.8 187.9 C186.1 201.7 184.9 217.7 183.8 232.7 C189.4 241.6 192.1 252.6 189.5 264 C186.5 272.1 174 273 169.7 265.4 C166.5 256.3 165.2 247.1 165.6 237.7 C161.5 225 156.1 211.1 153.2 197.3 C150.6 187.5 149.9 177.5 150.4 169.4 C147.7 157.6 145.4 143.7 144.3 129.8 C143.4 117.8 140.8 101 135.1 89.4 Z",
];
// Schlüsselbein, Kniescheibe, Schienbein: nur angedeutet
const STATIC = {
  front: [
    "M166.3 238.6 L181.8 237.5 C187.2 244.5 189.7 252.8 187.5 262.2 C184.5 269.9 174.4 270.7 170.8 263.5 C167.7 255.3 166.4 247 166.3 238.6 Z",
    "M113 390.8 L126 390.8 C128 398.2 135 405.6 137 412.2 C134 416.8 120 416.8 112.5 414.5 C112 405.6 112.5 397.3 113 390.8 Z",
  ],
  back: [
    "M166.3 238.6 L181.8 237.5 C187.2 244.5 189.7 252.8 187.5 262.2 C184.5 269.9 174.4 270.7 170.8 263.5 C167.7 255.3 166.4 247 166.3 238.6 Z",
    "M113 394.5 L125.5 394.5 C127 401 129 407.5 129 414 C125 417.7 116 417.7 112.5 415 C112 407.5 112.5 401 113 394.5 Z",
  ],
};
const DETAIL = {
  front: ["M103.4 75 C113.5 73 124.7 74 137.2 77", "M111 52 C108.1 60 105.3 66 102.8 72", "M116.9 209 C112.6 216.9 107.1 223.4 102.3 228.9", "M111.7 302.4 C117.1 299.6 125.6 299.6 129.8 302.4 C130.5 308.9 127.7 313.6 120.9 314.5 C114.4 313.6 111.1 308.9 111.7 302.4 Z", "M118 324.7 C119.2 346.1 117.9 368.5 116.5 387.1"],
  back: ["M108.4 310.8 C115 314.5 125.7 314.5 133.6 310.8"],
};
// Feine Linien für die Muskelstruktur, nicht anklickbar
const LINES = {
  front: ["M104.6 92 C114.9 90 126.4 93 136.4 99", "M174.4 175.6 C170.9 191.9 167.5 210.2 166.9 232", "M139.6 220.6 C131.1 239.2 120 259.6 109.8 291.3", "M137.6 139 L131.9 143 M137.7 146 L132.2 150"],
  back: ["M158.3 123.7 C157 137.8 158 150.8 161.3 162.5", "M135.2 259.6 C135.4 274.5 132.7 289.4 129.8 302.4", "M100 53 L100 214"],
};
// Punkt je Muskelgruppe (Figur-Koordinaten der rechten Hälfte) und Seite der Beschriftung.
// "L" = linke Spalte (Punkt auf der gespiegelten Hälfte), "R" = rechte Spalte.
const ANCHORS = {
  front: [
    ["nacken_trapez", 123.7, 71, "L"], ["schulter_vorne", 140.2, 92, "L"], ["bizeps", 157.1, 139.8, "L"], ["bauch", 108, 152, "L"], ["abduktoren", 139.4, 219.7, "L"], ["quadrizeps", 122.3, 258.7, "L"],
    ["schulter_seite", 160.1, 102, "R"], ["brust", 121.5, 102, "R"], ["obliquen", 125, 168, "R"], ["unterarm", 166.5, 197.2, "R"], ["adduktoren", 107.5, 243.8, "R"], ["schienbein", 121.9, 354.5, "R"],
  ],
  back: [
    ["nacken_trapez", 113.5, 74, "L"], ["rhomboiden", 119, 110, "L"], ["trizeps", 158.5, 141.7, "L"], ["unterer_ruecken", 105.5, 186, "L"], ["beinbeuger", 131.5, 279.2, "L"], ["waden", 114.2, 335.9, "L"],
    ["schulter_hinten", 147.9, 98, "R"], ["rotatoren", 134.8, 108, "R"], ["lat", 126.4, 160, "R"], ["unterarm", 166.5, 197.2, "R"], ["po", 123.9, 230.8, "R"],
  ],
};

// Bühne: Figur mittig, Spalten für die Namen links und rechts
const W = 340, H = 404, S = 0.93, TX = W / 2 - 100 * S, TY = 4;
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
      <ellipse cx="100" cy="423" rx="62" ry="5" className="mm-floor" />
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
              <svg viewBox="14 0 172 432" className="mf-svg" aria-hidden="true">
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
