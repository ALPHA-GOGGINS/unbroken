// Content-Paket v4: jedes Anzeigefeld ist { de, en }. Liefert den Text in der aktuellen Sprache.
// Alte Felder (reiner String) werden unverändert durchgereicht.
export const tx = (v, lang) =>
  v && typeof v === "object" && !Array.isArray(v) ? (v[lang] ?? v.de ?? "") : (v ?? "");
