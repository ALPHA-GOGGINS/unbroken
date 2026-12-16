import { useSyncExternalStore } from "react";

// Übungsbibliothek für die Muskel-Anzeige einer Übung (MuscleFocus), ohne sie durch alle Komponenten zu reichen.
// useProgress setzt sie nach dem Laden; die Handy-Vorschau setzt ihre eigene kleine Auswahl.
let current = null;
const listeners = new Set();

export function setMuskelBib(bib) {
  if (bib === current) return;
  current = bib;
  listeners.forEach((fn) => fn());
}

export function useMuskelBib() {
  return useSyncExternalStore((fn) => { listeners.add(fn); return () => listeners.delete(fn); }, () => current, () => current);
}
