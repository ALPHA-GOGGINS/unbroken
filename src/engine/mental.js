// Freischaltung der Mental-Module.
// Sicherheit (Schmerz-Modul) ist immer offen, ein Startset ab Tag 1,
// der Rest im 3-Tage-Takt, sodass alle 15 Module bis Tag 37 frei sind.
// Regeln können einzelne Module früher freischalten (module_freigeschaltet).

import { addDays, weekStart } from "./dates.js";

export const SICHERHEIT = ["M13"];
export const STARTSET = ["M10", "M05"];
export const TAKT = 3;

export function scheduleDays(mods) {
  const sorted = [...mods].sort((a, b) => a.reihenfolge - b.reihenfolge);
  const out = {};
  let n = 0;
  for (const m of sorted) {
    if (SICHERHEIT.includes(m.modul_id) || STARTSET.includes(m.modul_id)) out[m.modul_id] = 1;
    else { n += 1; out[m.modul_id] = 1 + n * TAKT; }
  }
  return out;
}

// Liefert die Module in Anzeigereihenfolge mit Status.
// grund: "sicherheit" | "start" | "zeitplan" | "ereignis"
export function moduleStatus({ mods, dayNr, start, today, events = {}, gelesen = {} }) {
  const days = scheduleDays(mods);
  const wk = weekStart(today);
  return [...mods].sort((a, b) => days[a.modul_id] - days[b.modul_id] || a.reihenfolge - b.reihenfolge).map((m) => {
    const id = m.modul_id;
    const tag = days[id];
    const ev = events[id];
    let open = false, grund = null, seit = null, kategorie = null;
    if (SICHERHEIT.includes(id)) { open = true; grund = "sicherheit"; seit = start; }
    else if (tag <= dayNr) { open = true; grund = tag === 1 ? "start" : "zeitplan"; seit = addDays(start, tag - 1); }
    if (ev && (!open || ev.datum < seit)) { open = true; grund = "ereignis"; seit = ev.datum; kategorie = ev.grund; }
    return { modul: m, id, tag, open, grund, seit, kategorie, gelesen: !!gelesen[id], neu: open && seit >= wk && seit <= today };
  });
}

// Wochenvorschlag: ungelesen und neu diese Woche zuerst, sonst das älteste ungelesene.
export function weeklySuggestion(status) {
  const open = status.filter((s) => s.open && !s.gelesen);
  return open.find((s) => s.grund === "ereignis" && s.neu) || open.find((s) => s.neu) || open[0] || null;
}
