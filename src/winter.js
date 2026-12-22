// Winterzeit: Schnee und Weihnachtsmütze laufen jedes Jahr automatisch
// vom 1. Dezember bis einschließlich 6. Januar (Ortszeit des Besuchers).
// Zum Verschieben nur diese Werte ändern (Monate 1-12).
export const WINTER = { startMonat: 12, startTag: 1, endeMonat: 1, endeTag: 6 };

export function istWinterzeit(datum = new Date()) {
  const m = datum.getMonth() + 1;
  const t = datum.getDate();
  const nachStart = m > WINTER.startMonat || (m === WINTER.startMonat && t >= WINTER.startTag);
  const vorEnde   = m < WINTER.endeMonat  || (m === WINTER.endeMonat  && t <= WINTER.endeTag);
  // Zeitraum geht über den Jahreswechsel: entweder nach dem Start oder vor dem Ende
  return WINTER.startMonat > WINTER.endeMonat ? (nachStart || vorEnde) : (nachStart && vorEnde);
}

// Einmal beim Laden bestimmt, damit Schnee und Mütze überall gleich entscheiden
export const WINTERZEIT = istWinterzeit();
