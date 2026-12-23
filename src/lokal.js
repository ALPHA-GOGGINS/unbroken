// Browser-Speicher pro Konto.
// Alles, was zu einem Konto gehört (Konto-Name/Bild, Flamme, Planwahl, Kalorien, Timer …), liegt in localStorage
// unter "<schlüssel>:<user_id>". So sieht ein anderes Konto auf demselben Gerät nie die Daten des vorherigen,
// und beim Abmelden muss nichts gelöscht werden (Daten, die noch nicht in Supabase liegen, gehen nicht verloren).
// Geräte-Einstellungen (Sprache, Installationshinweis, Umfrage, Intro) bleiben bewusst ohne Konto-Bezug.

export const PRO_KONTO = [
  "ub_konto", "ub_me", "ub_flamme", "ub_plan_wahl", "ub_start_datum",
  "ub_einheit_zeiten", "ub_kalorien", "ub_workout_timer", "ub_workout_open",
];
// Merkt, dass die alten Schlüssel ohne Konto-Bezug schon einem Konto zugeordnet wurden.
const UMZUG_KEY = "ub_lokal_umzug";

let uid = null;

// Schlüssel für das angemeldete Konto. Ohne Anmeldung landet nichts unter einem echten Konto.
export const lk = (k) => `${k}:${uid || "_"}`;

// Beim Anmelden/Kontowechsel aufrufen (src/main.jsx), bevor Mein Bereich liest.
export function setLokalKonto(id) {
  const next = id || null;
  if (next === uid) return;
  uid = next;
  if (uid) umziehen(uid);
  // Konto-Knopf im Seitenkopf neu lesen lassen (src/Rang.jsx, useMe)
  try { window.dispatchEvent(new CustomEvent("ub-me")); } catch { /* egal */ }
}

// Einmalig: Werte aus der Zeit vor der Trennung gehören dem Konto, das beim ersten Laden der neuen Version
// angemeldet ist (das Konto, das sie geschrieben hat). Danach werden die alten Schlüssel entfernt,
// damit kein weiteres Konto sie übernimmt. Vorhandene Werte des Kontos werden nie überschrieben.
function umziehen(id) {
  try {
    if (localStorage.getItem(UMZUG_KEY)) return;
    for (const k of PRO_KONTO) {
      const alt = localStorage.getItem(k);
      if (alt === null) continue;
      const neu = `${k}:${id}`;
      if (localStorage.getItem(neu) === null) localStorage.setItem(neu, alt);
      localStorage.removeItem(k);
    }
    localStorage.setItem(UMZUG_KEY, id);
  } catch { /* privater Modus oder voll: dann bleibt alles, wie es ist */ }
}
