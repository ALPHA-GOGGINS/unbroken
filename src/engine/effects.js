// Was eine gefeuerte Regel bewirkt.
// - Mental-Modul früher freischalten (ab Tier 2)
// - Hinweistext als Mitteilung (Tier 3), nur bei Regeln, deren Text nichts behauptet,
//   was die App noch nicht tut (z. B. Übung tauschen, Volumen senken).

export const TEXT_REGELN = new Set(["R05", "R08", "R18", "R20", "R21", "R22", "R23", "R24", "R26", "R27"]);
// Regeln ohne Textbaustein, deren eigene Nachricht als Hinweis kommt.
// Planändernde Regeln (Übung tauschen, Volumen, Tag verschieben) schreiben ihre Mitteilung in src/engine/plan.js.
export const NACHRICHT_REGELN = new Set(["R25"]);

export const GRUND = {
  comeback: { de: "Weil du eine längere Pause hattest.", en: "Because you had a longer break." },
  erholung: { de: "Weil deine Leistung gerade einbricht.", en: "Because your performance is dropping right now." },
  stagnation: { de: "Weil mehrere Übungen gerade stagnieren.", en: "Because several exercises are stalling right now." },
  motivation: { de: "Weil zuletzt Einheiten ausgefallen sind.", en: "Because some sessions were missed lately." },
  challenge: { de: "Weil ein Challenge-Tag ausgefallen ist.", en: "Because a challenge day was missed." },
};

const TITEL = {
  motivation: { de: "Dranbleiben", en: "Keep going" },
  stagnation: { de: "Fortschritt", en: "Progress" },
  comeback: { de: "Willkommen zurück", en: "Welcome back" },
  challenge: { de: "40 Days Unbroken", en: "40 Days Unbroken" },
  meilenstein: { de: "Meilenstein", en: "Milestone" },
  system: { de: "Fortschritt", en: "Progress" },
};

const STREAK_BAUSTEIN = { 3: "ST01", 7: "ST02", 14: "ST03", 30: "ST04", 40: "ST05", 66: "ST06", 100: "ST07" };

function fill(str, values) {
  let ok = true;
  const out = str.replace(/\{(\w+)\}/g, (_, k) => {
    if (values[k] === undefined || values[k] === null) { ok = false; return ""; }
    return String(values[k]);
  });
  return ok ? out : null;
}

function pickBaustein(rule, metrics) {
  if (rule.regel_id === "R18") return STREAK_BAUSTEIN[metrics.streak_tage];
  return rule.textbausteine?.[0];
}

// ctx: { tier, tone, today, modulTitel: {M05: {de,en}}, offen: Set(modul_id) , bausteine: [] }
export function effectsFor(fired, metrics, ctx) {
  const unlocks = {};
  const notes = [];
  const { tier = 0, tone = "standard", today, offen = new Set(), modulTitel = {}, bausteine = [] } = ctx;
  const values = {
    offene_einheiten: metrics["woche.offene_einheiten"],
    streak: metrics.streak_tage,
    tage_pause: metrics.letzte_pause_tage ?? metrics.tage_seit_letzter_einheit,
  };

  for (const r of fired) {
    const mod = r.mental_modul;

    if (mod && tier >= 2 && !offen.has(mod) && !unlocks[mod]) {
      unlocks[mod] = { datum: today, grund: r.kategorie, regel: r.regel_id };
      const t = modulTitel[mod] || { de: "", en: "" };
      const g = GRUND[r.kategorie] || { de: "", en: "" };
      notes.push({
        art: "modul", regel_id: r.regel_id, modul_id: mod,
        titel: { de: "Neues Mental-Modul für dich", en: "New mental module for you" },
        text: { de: `„${t.de}“ ist ab jetzt offen. ${g.de}`, en: `"${t.en}" is open now. ${g.en}` },
      });
    }

    if (tier >= 3 && NACHRICHT_REGELN.has(r.regel_id)) {
      const v = r.nachricht?.[tone] || r.nachricht?.standard;
      if (v?.de && v?.en) notes.push({ art: "hinweis", regel_id: r.regel_id, modul_id: null, titel: TITEL[r.kategorie] || TITEL.motivation, text: { de: v.de, en: v.en } });
    }

    if (tier >= 3 && TEXT_REGELN.has(r.regel_id)) {
      const id = pickBaustein(r, metrics);
      const b = bausteine.find((x) => x.baustein_id === id);
      const v = b && (b[tone] || b.standard);
      if (v) {
        const de = fill(v.de, values), en = fill(v.en, values);
        if (de && en) notes.push({ art: "hinweis", regel_id: r.regel_id, modul_id: null, titel: TITEL[["R18", "R27"].includes(r.regel_id) ? "meilenstein" : r.kategorie] || TITEL.motivation, text: { de, en } });
      }
    }
  }
  return { unlocks, notes };
}
