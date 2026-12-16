// Kleiner Markdown-Renderer für Inhalte aus content/v4 bzw. Supabase (content_docs).
// Kann genau das, was die Texte benutzen: Absätze, Zeilenumbrüche, Listen (- / • / 1.),
// Zwischenüberschriften (#), **fett** und *kursiv*. Kein HTML, also kein XSS-Risiko.
// [[unbroken]] markiert eine Stelle, die nur im Unbroken-Paket gilt: davor steht ein Schloss.
// Mit unlocked (Tier 3) verschwindet die Markierung.

import { Icon } from "./Icons";

const INLINE = /(\[\[unbroken\]\]\s?|\*\*[^*\n]+?\*\*|__[^_\n]+?__|\*[^*\s][^*\n]*?\*)/g;

function mdInline(text, keyBase = "i", unlocked = false) {
  if (!text) return text;
  const parts = String(text).split(INLINE);
  if (parts.length === 1) return text;
  return parts.map((part, i) => {
    if (!part) return null;
    if (/^\[\[unbroken\]\]/.test(part)) {
      return unlocked ? null : <span key={`${keyBase}${i}`} className="md-lock" title="Unbroken"><Icon name="schloss" size={12} />Unbroken</span>;
    }
    if (/^\*\*.+\*\*$/.test(part) || /^__.+__$/.test(part)) return <strong key={`${keyBase}${i}`}>{part.slice(2, -2)}</strong>;
    if (/^\*.+\*$/.test(part)) return <em key={`${keyBase}${i}`}>{part.slice(1, -1)}</em>;
    return part;
  });
}


const BULLET = /^\s*[-•*]\s+/;
const NUMBER = /^\s*\d+[.)]\s+/;

function lines(text, key, unlocked) {
  const ls = text.split("\n");
  return ls.map((ln, i) => (
    <span key={`${key}-${i}`}>{mdInline(ln, `${key}-${i}-`, unlocked)}{i < ls.length - 1 && <br />}</span>
  ));
}

export default function Md({ text, as: Wrap = "div", className, inline = false, unlocked = false }) {
  if (text == null || text === "") return null;
  const src = String(text).replace(/\r\n/g, "\n").trim();
  if (inline) return <>{mdInline(src, "i", unlocked)}</>;
  const blocks = src.split(/\n\s*\n/);
  const out = blocks.map((block, bi) => {
    const ls = block.split("\n").filter((l) => l.trim() !== "");
    if (ls.length && ls.every((l) => BULLET.test(l))) {
      return <ul key={bi} className="md-list">{ls.map((l, i) => <li key={i}>{mdInline(l.replace(BULLET, ""), `${bi}-${i}-`, unlocked)}</li>)}</ul>;
    }
    // Nummerierte Liste erst ab zwei Zeilen, sonst würde „100. Dreistellig.“ zur Liste
    if (ls.length > 1 && ls.every((l) => NUMBER.test(l))) {
      return <ol key={bi} className="md-list">{ls.map((l, i) => <li key={i}>{mdInline(l.replace(NUMBER, ""), `${bi}-${i}-`, unlocked)}</li>)}</ol>;
    }
    const h = block.match(/^(#{1,4})\s+(.+)$/);
    if (h && ls.length === 1) return <h3 key={bi} className="md-h">{mdInline(h[2], "h", unlocked)}</h3>;
    return <p key={bi}>{lines(block, bi, unlocked)}</p>;
  });
  return <Wrap className={className}>{out}</Wrap>;
}
