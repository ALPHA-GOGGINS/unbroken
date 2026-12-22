// Flexibler Plan: setzt die planändernden Regelaktionen aus regeln.json um.
// Reine Funktionen, laufen im Browser. Der Zustand liegt in user_progress.plan_anpassungen:
// {
//   uebung:      { [basis]: [{ ab, regel, prio, tausch?, stufe?, kg_ziel?, wdh_reset?, technik?, saetze_plus?, bis?, pausiert_bis?, sperre_bis?, weg? }] },
//   volumen:     [{ regel, ab, bis?, einheiten?, faktor?, runden?, min_haupt?, delta?, rir?, progression }],
//   muster:      { plan_id, tage: [7 Einträge wie wochenmuster] } | null,
//   block_start: "YYYY-MM-DD" | null,
//   vorschlaege: [{ id, regel, datum, text, optionen: [{ id, label, ops, verlauf }] }],
//   verlauf:     [{ datum, regel, text }]
// }
// basis = uebung_id der Übung im Originalplan (bei Körpergewicht die Startstufe).
// Einträge mit "ab" in der Zukunft gelten erst ab der nächsten Einheit, damit eine laufende
// Einheit nicht mitten im Training umgebaut wird.

import { addDays, diffDays, weekStart } from "./dates.js";
import { parseWdh } from "./metrics.js";
import { swapPool, isWarmup, fits } from "./bibliothek.js";
import { belastung, entlastet, STELLE_DEIN, AUSWEICH_MUSTER, BEVORZUGT } from "./gelenke.js";

export const UNTERKOERPER = new Set(["SQ", "QUAD2", "LUNGE", "QISO", "HCURL", "HINGE", "GLUTE", "CALF"]);
// Assistierte Übungen: mehr kg heißt hier leichter. Gewichtsregeln lassen sie aus.
const ASSISTIERT = new Set(["P8", "L6"]);
const ZUSATZGEWICHT = ["A2", "A7"];
// Geräte, mit denen Last aufgelegt wird
const GEWICHT = ["langhantel", "kurzhanteln", "kettlebell", "gym", "trap_bar", "rucksack"];
const TECHNIK_REIHE = ["tempo_3_1_1", "pause_2_sek", "wdh_spanne_plus_5"];
export const TECHNIK = {
  tempo_3_1_1: { de: "Tempo 3-1-1: drei Sekunden ablassen, kurz halten, kontrolliert hoch", en: "Tempo 3-1-1: three seconds down, short hold, controlled up" },
  pause_2_sek: { de: "2 Sekunden Pause im schwersten Punkt", en: "2-second pause at the hardest point" },
  wdh_spanne_plus_5: { de: "Wiederholungsspanne +5", en: "Rep range +5" },
};
const WD = {
  de: ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"],
  en: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
};

export const TITEL_PLAN = { de: "Dein Plan wurde angepasst", en: "Your plan was adjusted" };
export const TITEL_VORSCHLAG = { de: "Vorschlag für deinen Plan", en: "Suggestion for your plan" };

export function normAnp(a) {
  const x = a && typeof a === "object" ? a : {};
  return {
    uebung: { ...(x.uebung || {}) },
    volumen: [...(x.volumen || [])],
    muster: x.muster || null,
    block_start: x.block_start || null,
    vorschlaege: [...(x.vorschlaege || [])],
    verlauf: [...(x.verlauf || [])],
  };
}

const both = (f) => ({ de: f("de"), en: f("en") });
const kgTxt = (n, l) => `${l === "de" ? String(n).replace(".", ",") : n} kg`;
export const dateTxt = (iso, l) => { const [, m, d] = iso.split("-"); return l === "de" ? `${Number(d)}.${Number(m)}.` : `${Number(d)}/${Number(m)}`; };
const roundKg = (x) => Math.max(0, Math.round(x * 2) / 2);

// Alle Übungen des Originalplans nach basis (erste Fundstelle).
export function planIndex(plan) {
  const out = {};
  Object.values(plan?.trainingstage || {}).forEach((t) => (t.uebungen || []).forEach((e) => { if (!out[e.uebung_id]) out[e.uebung_id] = e; }));
  return out;
}

// Zusammengeführter Zustand einer Übung bis einschließlich datum (ohne datum: alles).
export function stateOf(anp, basis, datum) {
  const out = {};
  for (const r of anp?.uebung?.[basis] || []) if (!datum || r.ab <= datum) Object.assign(out, r);
  return out;
}

export function activeVolume(anp, datum, sessions = []) {
  return (anp?.volumen || []).filter((v) => v.ab <= datum && (!v.bis || datum <= v.bis)
    && (!v.einheiten || sessions.filter((s) => s.abgeschlossen && s.datum >= v.ab && s.datum < datum).length < v.einheiten));
}

const nm = (ex) => ex?.anzeige?.uebung || { de: "", en: "" };

// Übung so, wie sie an diesem Tag gilt. aenderungen: kurze Hinweise für die Anzeige.
export function effectiveExercise(ex, anp, { datum, db, vol = [] }) {
  const basis = ex.basis || ex.uebung_id;
  const st = stateOf(anp, basis, datum);
  const out = { ...ex, basis, anzeige: { ...(ex.anzeige || {}) }, aenderungen: [] };
  const plus = (de, en) => out.aenderungen.push({ de, en });

  if (st.pausiert_bis && st.pausiert_bis >= datum) out.pausiert = st.pausiert_bis;
  if (st.sperre_bis && st.sperre_bis >= datum) out.gesperrt = st.sperre_bis;

  const u = st.tausch && db?.uebungen?.[st.tausch];
  if (u && st.tausch !== ex.uebung_id) {
    out.uebung_id = st.tausch;
    out.getauscht = true;
    out.anzeige.uebung = u.anzeige;
    if (u.muskeln) out.anzeige.muskeln = u.muskeln;
    if (u.einheit && u.einheit !== (ex.einheit || "wdh")) { out.einheit = u.einheit; out.wdh = u.einheit === "wdh" ? "8-12" : u.einheit === "sek" ? "30-45" : "5-10"; }
    if (u.pro_seite !== undefined) out.pro_seite = u.pro_seite;
    out.hinweis = u.hinweis || null;
    out.technik = null;
    out.stufen = undefined;
    out.anzeige.stufe = undefined;
    plus(`Statt ${nm(ex).de}`, `Instead of ${nm(ex).en}`);
  } else if (ex.stufen?.length && st.stufe && st.stufe !== ex.start_stufe) {
    const s = ex.stufen.find((x) => x.stufe === st.stufe);
    if (s) {
      out.uebung_id = s.uebung_id;
      out.anzeige.uebung = s.anzeige;
      out.hinweis = s.hinweis || ex.hinweis;
      out.wdh = s.wdh || ex.wdh;
      out.start_stufe = s.stufe;
      out.anzeige.stufe = { de: `Stufe ${s.stufe} von ${ex.stufen.length}`, en: `Stage ${s.stufe} of ${ex.stufen.length}` };
      if (s.stufe > ex.start_stufe) plus("Stufe hoch", "Stage up"); else plus("Stufe leichter", "Easier stage");
    }
  }

  if (st.technik?.length) {
    out.technik_extra = st.technik.map((id) => TECHNIK[id]).filter(Boolean);
    if (st.technik.includes("wdh_spanne_plus_5")) {
      const r = parseWdh(out.wdh);
      if (r) out.wdh = `${Math.min(30, r[0] + 5)}-${Math.min(30, r[1] + 5)}`;
    }
    plus("Technik", "Technique");
  }

  const orig = ex.saetze || 1;
  const haupt = ex.rolle === "main" || ex.rolle === "sec";
  let saetze = orig;
  if (st.saetze_plus && (!st.bis || st.bis >= datum)) saetze += st.saetze_plus;
  for (const v of vol) {
    if (v.faktor) saetze = v.runden === "auf" ? Math.ceil(saetze * v.faktor) : Math.floor(saetze * v.faktor);
    if (v.delta) saetze += v.delta;
    saetze = Math.max(saetze, 1, v.min_haupt && haupt ? Math.min(v.min_haupt, orig) : 1);
  }
  out.saetze = saetze;
  if (saetze !== orig) plus(`${saetze} statt ${orig} Sätze`, `${saetze} instead of ${orig} sets`);

  if (st.kg_ziel) {
    out.ziel_kg = st.kg_ziel;
    plus(`Ziel ${kgTxt(st.kg_ziel, "de")}`, `Target ${kgTxt(st.kg_ziel, "en")}`);
  }
  if (st.wdh_reset && st.ab === datum) {
    const r = parseWdh(out.wdh);
    if (r) plus(`mit ${r[0]} Wdh. starten`, `start at ${r[0]} reps`);
  }

  const swOld = ex.anzeige?.saetze_wdh;
  if (swOld && (saetze !== orig || out.wdh !== ex.wdh)) {
    out.anzeige.saetze_wdh = both((l) => String(swOld[l] ?? swOld.de ?? "").replace(/^\s*\d+/, String(saetze)).replace(ex.wdh, out.wdh));
  }
  return out;
}

// Trainingstag so, wie er an diesem Tag gilt. Pausierte Übungen stehen extra.
export function effectiveDay(tag, anp, { datum, db, sessions = [] }) {
  if (!tag) return tag;
  const vol = activeVolume(anp, datum, sessions);
  const all = (tag.uebungen || []).map((ex) => effectiveExercise(ex, anp, { datum, db, vol }));
  const uebungen = all.filter((e) => !e.pausiert);
  const s0 = (tag.uebungen || []).reduce((a, e) => a + (e.saetze || 1), 0);
  const s1 = uebungen.reduce((a, e) => a + e.saetze, 0);
  const dauer = s0 ? Math.max(10, Math.round(((tag.dauer_min_geschaetzt || 0) * s1) / s0 / 5) * 5) : tag.dauer_min_geschaetzt;
  return { ...tag, uebungen, pausiert: all.filter((e) => e.pausiert), dauer_min_geschaetzt: dauer, volumen: vol };
}

export function effectiveMuster(plan, anp) {
  const m = anp?.muster;
  return m && m.plan_id === plan?.plan_id && Array.isArray(m.tage) && m.tage.length === 7 ? m.tage : plan?.wochenmuster || [];
}

// Index aller Übungen des heutigen Plans (effektiv) nach basis, für die Kennzahlen.
export function effectiveIndex(plan, anp, ctx) {
  const out = {};
  Object.values(plan?.trainingstage || {}).forEach((t) => (t.uebungen || []).forEach((e) => {
    if (!out[e.uebung_id]) out[e.uebung_id] = effectiveExercise(e, anp, { ...ctx, vol: [] });
  }));
  return out;
}

// Trainingstag von i auf einen Ruhetag legen. Die Reihenfolge der Einheiten bleibt gleich.
export function moveDay(muster, i) {
  if (!muster?.[i]?.vorlage) return null;
  const train = muster.map((w, k) => (w.vorlage ? k : -1)).filter((k) => k >= 0);
  const rest = muster.map((w, k) => (!w.vorlage ? k : -1)).filter((k) => k >= 0);
  const restEntry = muster.find((w) => !w.vorlage);
  if (!rest.length || !restEntry) return null;
  const templates = train.map((k) => muster[k]);
  const run = (set) => { let best = 0, cur = 0; for (let k = 0; k < 14; k++) { if (set.has(k % 7)) { cur++; best = Math.max(best, cur); } else cur = 0; } return best; };
  let best = null;
  for (const r of rest) {
    const pos = [...train.filter((k) => k !== i), r].sort((a, b) => a - b);
    const score = run(new Set(pos)) * 10 + Math.min(Math.abs(r - i), 7 - Math.abs(r - i));
    if (!best || score < best.score) best = { r, pos, score };
  }
  const tage = muster.map((_, k) => ({ ...restEntry, position: k + 1 }));
  best.pos.forEach((k, n) => { tage[k] = { ...templates[n], position: k + 1 }; });
  return { tage, ziel: best.r };
}

function lastKg(sessions, uebungId) {
  if (ASSISTIERT.has(uebungId)) return null;
  for (const s of [...sessions].sort((a, b) => (a.datum < b.datum ? 1 : -1))) {
    const u = (s.uebungen || []).find((x) => x.uebung_id === uebungId);
    const kg = Math.max(0, ...((u?.saetze || []).filter((x) => x?.done && !isWarmup(x)).map((x) => Number(x.kg) || 0)));
    if (kg > 0) return kg;
  }
  return null;
}

function stepKg(ex) {
  if (ex.rolle === "acc") return 1;
  const unten = UNTERKOERPER.has(ex.slot);
  if (ex.rolle === "main") return unten ? 5 : 2.5;
  return unten ? 2.5 : 1;
}

function fill(str, values) {
  let ok = true;
  const out = String(str || "").replace(/\{(\w+)\}/g, (_, k) => {
    if (values[k] === undefined || values[k] === null) { ok = false; return ""; }
    return String(values[k]);
  });
  return ok ? out : null;
}

// ctx: { plan, db, equipment, level, tage, today, sessions, tier, tone, bausteine, blockStart, dayNr }
// fired: Regeln aus runRules (mit _treffer). Liefert neuen Zustand und Mitteilungen.
export function planOps(fired, metrics, anpIn, ctx) {
  const anp = normAnp(anpIn);
  const notes = [];
  const { today, sessions = [], db, plan } = ctx;
  if (!plan) return { anp, notes };
  const morgen = addDays(today, 1);
  const ws = weekStart(today);
  const idx = planIndex(plan);
  const jetzt = new Set();
  const tone = ctx.tone === "knallhart" ? "knallhart" : "standard";

  const eff = (basis, datum = morgen) => effectiveExercise(idx[basis], anp, { datum, db });
  const push = (basis, rec) => { anp.uebung[basis] = [...(anp.uebung[basis] || []), rec].slice(-12); jetzt.add(basis); };
  const baustein = (id, vals = {}) => {
    const b = (ctx.bausteine || []).find((x) => x.baustein_id === id);
    const v = b && (b[tone] || b.standard);
    if (!v) return null;
    const de = fill(v.de, vals.de || vals), en = fill(v.en, vals.en || vals);
    return de && en ? { de, en } : null;
  };
  const note = (r, text, intro) => {
    const t = intro ? { de: `${intro.de} ${text.de}`, en: `${intro.en} ${text.en}` } : text;
    notes.push({ art: "plan", regel_id: r.regel_id, modul_id: null, titel: TITEL_PLAN, text: t });
    anp.verlauf = [{ datum: today, regel: r.regel_id, text }, ...anp.verlauf].slice(0, 40);
  };
  const propose = (r, key, text, optionen) => {
    const id = `${r.regel_id}_${key}`;
    anp.vorschlaege = [{ id, regel: r.regel_id, datum: today, text, optionen }, ...anp.vorschlaege.filter((p) => p.id !== id && diffDays(today, p.datum) < 14)].slice(0, 5);
    notes.push({ art: "vorschlag", regel_id: r.regel_id, modul_id: null, titel: TITEL_VORSCHLAG, text });
  };
  const locked = (basis) => {
    const st = stateOf(anp, basis);
    if (st.sperre_bis && st.sperre_bis >= today) return true;
    if ([today, morgen].some((d) => activeVolume(anp, d, sessions).some((v) => v.progression === false))) return true;
    if (jetzt.has(basis)) return true;
    return (anp.uebung[basis] || []).some((x) => x.ab >= ws && (x.prio ?? 9) < 6);
  };
  const nextRotation = (ex, currentId) => {
    const rot = (db?.slots?.[ex.slot]?.[ctx.equipment] || []).filter((id) => db?.uebungen?.[id]);
    const avoid = new Set([currentId, ...(anp.uebung[ex.uebung_id] || []).map((x) => x.weg).filter(Boolean)]);
    // Fortgeschrittene Varianten nur für Fortgeschrittene bei Grundübungen, nie direkt nach einer assistierten Übung
    if (ctx.level !== "fortgeschritten" || ex.rolle !== "main" || ASSISTIERT.has(currentId)) [...(db?.fortgeschritten || []), ...ZUSATZGEWICHT].forEach((id) => avoid.add(id));
    // Ohne Rotation (eigene Pläne, Muster ohne Pool): gleichwertige Übung aus der Bibliothek
    if (!rot.length || !rot.some((c) => !avoid.has(c))) {
      const pool = swapPool(db?.bib, currentId, { profil: ctx.equipment, ausstattung: ctx.ausstattung, ohne: [...avoid] })
        .filter((x) => x.u.level <= (ctx.level === "fortgeschritten" ? 2 : 1));
      return pool[0]?.id || null;
    }
    const i = rot.indexOf(currentId);
    for (let k = 1; k <= rot.length; k++) {
      const c = rot[(Math.max(i, -1) + k + rot.length) % rot.length];
      if (!avoid.has(c)) return c;
    }
    return null;
  };
  // Ersatz nach einer Schmerzmeldung: muss die gemeldete Stelle weniger belasten als die bisherige Übung,
  // passt zur Ausstattung und steht möglichst nicht schon an einem anderen Tag im Plan.
  // Reihenfolge: Rotation des Slots, gleiches Bewegungsmuster, dann gleiche Muskelgruppe.
  const planIds = new Set(Object.keys(idx).map((b) => eff(b).uebung_id));
  // Übungen, die an denselben Tagen schon drankommen (dürfen nicht doppelt rein)
  const tagIds = (basis) => new Set(Object.values(plan.trainingstage || {})
    .filter((t) => (t.uebungen || []).some((e) => (e.basis || e.uebung_id) === basis))
    .flatMap((t) => (t.uebungen || []).map((e) => eff(e.basis || e.uebung_id).uebung_id)));
  // Übungen, die in den Vorlagen als Rotation vorkommen: erprobte Hauptübungen, beim Ausweichen bevorzugt
  const kuratiert = new Set(Object.values(db?.slots || {}).flatMap((p) => Object.values(p || {}).flat()));
  const painSwap = (ex, currentId, stelle) => {
    const sameDay = tagIds(ex.basis || ex.uebung_id);
    const bibU = db?.bib?.uebungen || {};
    const alt = bibU[currentId];
    const avoid = new Set([currentId, ...(anp.uebung[ex.uebung_id] || []).map((x) => x.weg).filter(Boolean)]);
    if (ctx.level !== "fortgeschritten" || ex.rolle !== "main" || ASSISTIERT.has(currentId)) [...(db?.fortgeschritten || []), ...ZUSATZGEWICHT].forEach((id) => avoid.add(id));
    const maxLevel = ctx.level === "fortgeschritten" ? 2 : 1;
    const rot = (db?.slots?.[ex.slot]?.[ctx.equipment] || []).filter((id) => db?.uebungen?.[id]);
    const i0 = Math.max(rot.indexOf(currentId), -1);
    const kand = new Map();
    const add = (id, s) => { if (!kand.has(id) || kand.get(id) > s) kand.set(id, s); };
    rot.forEach((id, k) => add(id, ((k - i0 - 1 + rot.length) % rot.length)));
    if (alt) {
      const opt = { profil: ctx.equipment, ausstattung: ctx.ausstattung, ohne: [...avoid] };
      swapPool(db.bib, currentId, opt).forEach((x, k) => { if (x.u.level <= maxLevel) add(x.id, 100 + k); });
      if (stelle && stelle !== "sonstiges") {
        // Gleiches Bewegungsmuster mit anderem Schwerpunkt (z. B. Sumo statt klassischer Kniebeuge), dann gleiche Muskelgruppe
        Object.entries(bibU).forEach(([id, u]) => { if (u.muster === alt.muster && u.level <= maxLevel) add(id, 200); });
        // Ausweichmuster für die Stelle (z. B. Knie: hüftdominant statt Kniebeuge)
        const aus = AUSWEICH_MUSTER[stelle]?.[alt.muster] || [];
        Object.entries(bibU).forEach(([id, u]) => { if (aus.includes(u.muster) && u.level <= maxLevel) add(id, 220 + 10 * aus.indexOf(u.muster)); });
      }
    }
    let best = null;
    for (const [id, s0] of kand) {
      if (avoid.has(id) || sameDay.has(id)) continue;
      const u = bibU[id];
      if (u && !fits(u, ctx.equipment, ctx.ausstattung)) continue;
      // Mobilität und Ausdauer ersetzen keine Kraftübung
      if (u && alt && ["MOB", "CARDIO"].includes(u.muster) && u.muster !== alt.muster) continue;
      if (!entlastet(u, alt, stelle)) continue;
      // Stärkere Entlastung zuerst, doppelte Übungen im Plan nach hinten
      const b = belastung(u), a = belastung(alt);
      // Gleiche Art (Wiederholungen statt Halten) bevorzugen
      const s = s0 + (planIds.has(id) ? 60 : 0) + (u && alt && (u.einheit || "wdh") !== (alt.einheit || "wdh") ? 80 : 0) - (stelle && a && b && a[stelle] !== undefined ? 40 * (a[stelle] - b[stelle]) : 0)
        // Mit Gewicht trainiert: keine reine Körpergewichts-Leichtvariante (z. B. Liegestütze an der Wand statt Bankdrücken)
        + (alt && u && (alt.equipment || []).some((t) => GEWICHT.includes(t)) && !(u.equipment || []).some((t) => GEWICHT.includes(t) || t === "baender") ? 100 : 0)
        - (kuratiert.has(id) ? 40 : 0)
        - (BEVORZUGT[stelle]?.includes(id) ? 90 - 5 * BEVORZUGT[stelle].indexOf(id) : 0)
        - (u && alt ? 10 * (u.equipment || []).filter((t) => (alt.equipment || []).includes(t)).length : 0)
        // Belastung nicht einfach auf eine andere Stelle schieben
        + (a && b ? 25 * Object.keys(a).filter((k) => k !== stelle).reduce((x, k) => x + Math.max(0, b[k] - a[k]), 0) : 0);
      if (!best || s < best.s) best = { id, s };
    }
    return best?.id || null;
  };
  // Trainingstage, in denen die Übung vorkommt (für die Mitteilung)
  const tageMit = (basis) => Object.values(plan.trainingstage || {})
    .filter((t) => (t.uebungen || []).some((e) => (e.basis || e.uebung_id) === basis)).map((t) => t.anzeige).filter(Boolean);
  const allWeights = (r, faktor, ab) => {
    for (const basis of Object.keys(idx)) {
      const cur = eff(basis, ab);
      if (cur.stufen?.length && !cur.getauscht) {
        if ((cur.start_stufe || 1) > 1) push(basis, { ab, regel: r.regel_id, prio: r.prioritaet, stufe: cur.start_stufe - 1 });
      } else {
        const kg = lastKg(sessions, cur.uebung_id);
        if (kg) push(basis, { ab, regel: r.regel_id, prio: r.prioritaet, kg_ziel: roundKg(kg * faktor) });
      }
    }
  };
  const addVolume = (r, v) => {
    anp.volumen = [...anp.volumen.filter((x) => x.regel !== r.regel_id && (!x.bis || x.bis >= today)), { regel: r.regel_id, progression: false, ...v }].slice(-8);
  };

  // Comeback-Woche und Neustart ersetzen die kleine Volumenregel nach einer Pause.
  const ids = new Set(fired.map((r) => r.regel_id));
  let rotiert = 0;

  for (const r of fired) {
    if (r.regel_id === "R02" && (ids.has("R03") || ids.has("R04"))) continue;
    if (r.regel_id !== "R01" && (ctx.tier ?? 0) < (r.tier ?? 3)) continue;
    const a = r.aktion || {};
    const hits = (r._treffer || []).filter((h) => h._ref && idx[h._ref.basis]);
    const lines = [];

    switch (a.typ) {
      // R01: Schmerz. Ab der nächsten Einheit Alternative, 14 Tage keine Steigerung.
      case "uebung_tauschen": {
        for (const h of hits) {
          const basis = h._ref.basis, ex = idx[basis], cur = eff(basis);
          const stelle = h._stelle && STELLE_DEIN[h._stelle] ? h._stelle : null;
          const sperre = addDays(today, a.progression_sperren_tage || 14);
          const base = { ab: morgen, regel: r.regel_id, prio: r.prioritaet, sperre_bis: sperre, stelle };
          // Wo die Übung vorkommt, z. B. „Oberkörper: “
          const tage = tageMit(basis);
          const wo = (l) => (tage.length ? `${tage.map((t) => (typeof t === "string" ? t : t[l] || t.de)).join(", ")}: ` : "");
          const schont = (l) => (stelle ? (l === "de" ? ` Das schont ${STELLE_DEIN[stelle].de}.` : ` That spares ${STELLE_DEIN[stelle].en}.`) : "");
          const pause = () => {
            push(basis, { ...base, pausiert_bis: sperre });
            lines.push(both((l) => l === "de"
              ? `${wo(l)}${nm(cur).de} pausiert bis ${dateTxt(sperre, l)} Die anderen Übungen machst du normal weiter.`
              : `${wo(l)}${nm(cur).en} is paused until ${dateTxt(sperre, l)}. Keep doing the other exercises as usual.`));
          };
          if (a.eskalation_bei_wiederholung && (metrics.schmerzmeldungen_14t || 0) >= 2) { pause(); continue; }
          const neu = painSwap(ex, cur.uebung_id, stelle);
          if (neu) {
            push(basis, { ...base, tausch: neu, stufe: null, technik: null, kg_ziel: null, weg: cur.uebung_id });
            const n = db.uebungen[neu].anzeige;
            lines.push(both((l) => l === "de"
              ? `${wo(l)}Ab der nächsten Einheit machst du ${n.de} statt ${nm(cur).de}.${schont(l)} Hier steigern wir bis ${dateTxt(sperre, l)} nicht.`
              : `${wo(l)}From your next session you do ${n.en} instead of ${nm(cur).en}.${schont(l)} No increases here until ${dateTxt(sperre, l)}.`));
          } else if (cur.stufen?.length && !cur.getauscht && (cur.start_stufe || 1) > 1) {
            push(basis, { ...base, stufe: cur.start_stufe - 1 });
            const s = cur.stufen.find((x) => x.stufe === cur.start_stufe - 1);
            lines.push(both((l) => l === "de"
              ? `${wo(l)}Ab der nächsten Einheit eine Stufe leichter: ${s.anzeige.de}. Hier steigern wir bis ${dateTxt(sperre, l)} nicht.`
              : `${wo(l)}From your next session one stage easier: ${s.anzeige.en}. No increases here until ${dateTxt(sperre, l)}.`));
          } else {
            pause();
          }
        }
        if (lines.length) note(r, { de: lines.map((x) => x.de).join(" "), en: lines.map((x) => x.en).join(" ") });
        break;
      }

      // R02 (Pause, 7 Tage weniger Sätze) und R07 (Leistungseinbruch, 3 Einheiten ein Satz weniger)
      case "volumen_anpassen": {
        const ab = a.dauer_einheiten ? morgen : today;
        const v = { ab };
        if (a.saetze_faktor) Object.assign(v, { faktor: a.saetze_faktor, runden: "ab", min_haupt: 2 });
        if (a.saetze_delta) v.delta = a.saetze_delta;
        if (a.dauer_tage) v.bis = addDays(ab, a.dauer_tage - 1);
        if (a.dauer_einheiten) v.einheiten = a.dauer_einheiten;
        addVolume(r, v);
        const text = a.dauer_einheiten
          ? both((l) => (l === "de" ? `Die nächsten ${a.dauer_einheiten} Einheiten: ein Satz weniger pro Übung, keine Steigerung. Schlaf und Essen sind jetzt dein Hebel.` : `Next ${a.dauer_einheiten} sessions: one set less per exercise, no increases. Sleep and food are your lever now.`))
          : both((l) => (l === "de" ? `Bis ${dateTxt(v.bis, l)}: weniger Sätze, gleiche Gewichte, keine Steigerung.` : `Until ${dateTxt(v.bis, l)}: fewer sets, same weights, no increases.`));
        note(r, text, baustein(r.regel_id === "R07" ? "SG03" : "CB02"));
        break;
      }

      // R03: Comeback-Woche nach 14–27 Tagen Pause
      case "comeback_woche": {
        addVolume(r, { ab: today, bis: addDays(today, (a.dauer_tage || 7) - 1), delta: a.saetze_delta || -1, rir: a.rir || "3" });
        allWeights(r, a.gewicht_faktor || 0.9, today);
        note(r, both((l) => (l === "de"
          ? `Bis ${dateTxt(addDays(today, 6), l)}: ein Satz weniger pro Übung, Gewichte etwa 10 % leichter (Körpergewicht: eine Stufe zurück), ${a.rir || 3} Wiederholungen im Tank.`
          : `Until ${dateTxt(addDays(today, 6), l)}: one set less per exercise, weights about 10% lighter (bodyweight: one stage back), ${a.rir || 3} reps in the tank.`)), baustein("CB04"));
        break;
      }

      // R04: Neustart nach 28+ Tagen
      case "neustart": {
        anp.block_start = today;
        allWeights(r, a.gewicht_faktor || 0.8, today);
        note(r, both((l) => (l === "de"
          ? "Dein Block startet wieder bei Woche 1. Gewichte etwa 20 % leichter, bei Körpergewicht eine Stufe zurück."
          : "Your block restarts at week 1. Weights about 20% lighter, bodyweight one stage back.")), baustein("CB05"));
        if (a.onboarding_check) {
          propose(r, "check", { de: "Hat sich etwas an Zeit, Ausstattung oder Zielen geändert? Dann stell deinen Plan neu ein.", en: "Has anything changed in your time, equipment or goals? Then set up your plan again." }, [
            { id: "plan", label: { de: "Plan prüfen", en: "Review plan" }, ops: [{ typ: "tab", tab: "plan" }] },
            { id: "passt", label: { de: "Passt so", en: "All good" }, ops: [] },
          ]);
        }
        break;
      }

      // R06: Deload-Woche
      case "deload": {
        addVolume(r, { ab: today, bis: addDays(ws, 6), faktor: a.saetze_faktor || 0.5, runden: "auf", rir: a.rir || "4" });
        note(r, both((l) => (l === "de" ? `Bis Sonntag: halbe Satzzahl, gleiche Gewichte, ${a.rir || 4} Wiederholungen im Tank.` : `Until Sunday: half the sets, same weights, ${a.rir || 4} reps in the tank.`)), baustein("SG06"));
        break;
      }

      // R09: Stagnation einer Übung. Vorschlag mit Bestätigung.
      case "uebung_rotieren": {
        for (const h of hits) {
          const basis = h._ref.basis, ex = idx[basis], cur = eff(basis);
          if (locked(basis) || rotiert >= 2) continue;
          const st = stateOf(anp, basis);
          if (cur.stufen?.length && !cur.getauscht) {
            if ((st.technik || []).includes("pause_2_sek")) continue;
            rotiert++;
            const intro = baustein("SG05", { de: { uebung: nm(cur).de, stufe: cur.start_stufe }, en: { uebung: nm(cur).en, stufe: cur.start_stufe } });
            propose(r, basis, intro || both((l) => (l === "de" ? `${nm(cur).de}: zwei Sekunden Pause im schwersten Punkt einbauen?` : `${nm(cur).en}: add a two-second pause at the hardest point?`)), [
              { id: "ja", label: { de: "Pause einbauen", en: "Add the pause" }, ops: [{ typ: "uebung", basis, rec: { regel: r.regel_id, prio: r.prioritaet, technik: [...(st.technik || []), "pause_2_sek"] } }],
                verlauf: both((l) => (l === "de" ? `${nm(cur).de}: 2 Sekunden Pause im schwersten Punkt.` : `${nm(cur).en}: 2-second pause at the hardest point.`)) },
              { id: "nein", label: { de: "Lieber nicht", en: "Not now" }, ops: [] },
            ]);
          } else {
            const neu = nextRotation(ex, cur.uebung_id);
            if (!neu) continue;
            rotiert++;
            const n = db.uebungen[neu].anzeige;
            const intro = baustein("SG01", { de: { uebung: nm(cur).de }, en: { uebung: nm(cur).en } });
            const frage = both((l) => (l === "de" ? `Vorschlag: ${n.de} statt ${nm(cur).de}.` : `Suggestion: ${n.en} instead of ${nm(cur).en}.`));
            propose(r, basis, intro ? { de: `${intro.de} ${frage.de}`, en: `${intro.en} ${frage.en}` } : frage, [
              { id: "ja", label: { de: "Tauschen", en: "Swap" }, ops: [{ typ: "uebung", basis, rec: { regel: r.regel_id, prio: r.prioritaet, tausch: neu, kg_ziel: null, weg: cur.uebung_id } }],
                verlauf: both((l) => (l === "de" ? `${n.de} statt ${nm(cur).de}.` : `${n.en} instead of ${nm(cur).en}.`)) },
              { id: "nein", label: { de: "Behalten", en: "Keep it" }, ops: [] },
            ]);
          }
        }
        break;
      }

      // R10 (alle Sätze oben) und R14 (zweimal "zu leicht"): Gewicht oder Stufe hoch
      case "gewicht_erhoehen":
      case "stufe_erhoehen": {
        for (const h of hits) {
          const basis = h._ref.basis, ex = idx[basis], cur = eff(basis);
          if (locked(basis)) continue;
          const rec = { ab: morgen, regel: r.regel_id, prio: r.prioritaet };
          if (cur.stufen?.length && !cur.getauscht) {
            if ((cur.start_stufe || 1) >= cur.stufen.length) continue;
            const s = cur.stufen.find((x) => x.stufe === cur.start_stufe + 1);
            push(basis, { ...rec, stufe: s.stufe, wdh_reset: true });
            lines.push(both((l) => `${nm(cur)[l]} → ${s.anzeige[l]}`));
          } else if (a.typ === "gewicht_erhoehen") {
            const kg = lastKg(sessions, cur.uebung_id);
            if (!kg) continue;
            const ziel = roundKg(kg + stepKg(ex));
            if ((stateOf(anp, basis).kg_ziel || 0) >= ziel) continue;
            push(basis, { ...rec, kg_ziel: ziel, wdh_reset: true });
            lines.push(both((l) => `${nm(cur)[l]} → ${kgTxt(ziel, l)}`));
          }
        }
        if (lines.length) {
          const intro = a.erzwungen
            ? { de: "Du hast zweimal „zu leicht“ gemeldet. Nächstes Mal:", en: "You reported \"too easy\" twice. Next time:" }
            : { de: "Alle Sätze oben angekommen. Nächstes Mal:", en: "All sets hit the top of the range. Next time:" };
          note(r, { de: `${lines.map((x) => x.de).join(", ")}. Wiederholungen wieder am unteren Ende beginnen.`, en: `${lines.map((x) => x.en).join(", ")}. Start again at the bottom of the rep range.` }, intro);
        }
        break;
      }

      // R12: keine Stufe mehr übrig: Intensitätstechnik
      case "intensitaetstechnik": {
        for (const h of hits) {
          const basis = h._ref.basis, cur = eff(basis);
          if (locked(basis)) continue;
          const st = stateOf(anp, basis);
          const next = (a.stufen || TECHNIK_REIHE).find((x) => !(st.technik || []).includes(x));
          if (!next) continue;
          push(basis, { ab: morgen, regel: r.regel_id, prio: r.prioritaet, technik: [...(st.technik || []), next] });
          lines.push(both((l) => `${nm(cur)[l]}: ${TECHNIK[next][l]}`));
        }
        if (lines.length) note(r, { de: `${lines.map((x) => x.de).join(". ")}.`, en: `${lines.map((x) => x.en).join(". ")}.` },
          { de: "Mehr Stufen gibt es hier nicht. Ab jetzt steigerst du über die Ausführung:", en: "There are no more stages here. From now on you progress through execution:" });
        break;
      }

      // R13: Einstufung nach der ersten Einheit
      case "stufe_korrigieren": {
        for (const h of hits) {
          const basis = h._ref.basis, cur = eff(basis);
          if (!cur.stufen?.length || cur.getauscht || locked(basis)) continue;
          const d = h["uebung.erste_einheit_wdh"] < h.unteres_ende ? -1 : 1;
          const s = cur.stufen.find((x) => x.stufe === (cur.start_stufe || 1) + d);
          if (!s) continue;
          push(basis, { ab: morgen, regel: r.regel_id, prio: r.prioritaet, stufe: s.stufe });
          lines.push(both((l) => `${nm(cur)[l]} → ${s.anzeige[l]}`));
        }
        if (lines.length) note(r, { de: `${lines.map((x) => x.de).join(", ")}.`, en: `${lines.map((x) => x.en).join(", ")}.` },
          { de: "Nach deiner ersten Einheit haben wir die Stufe passend gemacht:", en: "After your first session we adjusted the stage to fit:" });
        break;
      }

      // R15: zweimal "zu schwer"
      case "gewicht_senken": {
        for (const h of hits) {
          const basis = h._ref.basis, cur = eff(basis);
          const rec = { ab: morgen, regel: r.regel_id, prio: r.prioritaet };
          if (cur.stufen?.length && !cur.getauscht) {
            if ((cur.start_stufe || 1) <= 1) continue;
            const s = cur.stufen.find((x) => x.stufe === cur.start_stufe - 1);
            push(basis, { ...rec, stufe: s.stufe });
            lines.push(both((l) => `${nm(cur)[l]} → ${s.anzeige[l]}`));
          } else {
            const kg = lastKg(sessions, cur.uebung_id);
            if (!kg) continue;
            const ziel = roundKg(kg * (a.faktor || 0.925));
            push(basis, { ...rec, kg_ziel: ziel });
            lines.push(both((l) => `${nm(cur)[l]} → ${kgTxt(ziel, l)}`));
          }
        }
        if (lines.length) note(r, { de: `Nächstes Mal: ${lines.map((x) => x.de).join(", ")}. Achte auf saubere Technik.`, en: `Next time: ${lines.map((x) => x.en).join(", ")}. Focus on clean technique.` }, baustein("DH05"));
        break;
      }

      // R16: Wochentag wird regelmäßig verpasst. Vorschlag mit Bestätigung.
      case "wochenmuster_anpassen": {
        const i = metrics._wochentag;
        const muster = effectiveMuster(plan, anp);
        const mv = i === undefined ? null : moveDay(muster, i);
        if (!mv) break;
        const neueTage = (l) => mv.tage.map((w, k) => (w.vorlage ? WD[l][k] : null)).filter(Boolean);
        const liste = (l) => { const t = neueTage(l); return `${t.slice(0, -1).join(", ")} ${l === "de" ? "und" : "and"} ${t[t.length - 1]}`; };
        const text = both((l) => (l === "de"
          ? `${WD.de[i]}s klappt es bei dir selten. Sollen wir den ${WD.de[i]} fest zum Ruhetag machen? Deine Trainingstage wären dann ${liste(l)}, die Reihenfolge der Einheiten bleibt gleich.`
          : `${WD.en[i]}s rarely work out for you. Shall we make ${WD.en[i]} a fixed rest day? Your training days would be ${liste(l)}, the order of your sessions stays the same.`));
        propose(r, `tag${i}`, text, [
          { id: "ja", label: { de: "Tag verschieben", en: "Move the day" }, ops: [{ typ: "muster", plan_id: plan.plan_id, tage: mv.tage }],
            verlauf: both((l) => (l === "de" ? `${WD.de[i]} ist jetzt Ruhetag. Trainingstage: ${liste(l)}.` : `${WD.en[i]} is now a rest day. Training days: ${liste(l)}.`)) },
          { id: "nein", label: { de: "So lassen", en: "Keep it" }, ops: [] },
        ]);
        break;
      }

      // R19: 14 Tage am Stück und Fortschritt: mehr anbieten
      case "steigerung_anbieten": {
        const wochen = plan.block?.wochen || 8;
        const bs = ctx.blockStart || today;
        const tagImBlock = Math.max(0, diffDays(today, bs));
        const blockEnde = addDays(bs, (Math.floor(tagImBlock / (wochen * 7)) + 1) * wochen * 7 - 1);
        const ersteUebungen = [...new Set(Object.values(plan.trainingstage || {}).map((t) => t.uebungen?.[0]?.uebung_id).filter(Boolean))];
        const optionen = [
          { id: "satz", label: { de: "+1 Satz bei der ersten Übung", en: "+1 set on the first exercise" },
            ops: ersteUebungen.map((basis) => ({ typ: "uebung", basis, rec: { regel: r.regel_id, prio: r.prioritaet, saetze_plus: 1, bis: blockEnde } })),
            verlauf: both((l) => (l === "de" ? `Bis zum Blockende (${dateTxt(blockEnde, l)}) ein Satz mehr bei der ersten Übung jeder Einheit.` : `Until the end of the block (${dateTxt(blockEnde, l)}) one extra set on the first exercise of each session.`)) },
        ];
        if (ctx.level === "anfaenger" && tagImBlock >= wochen * 7) {
          optionen.push({ id: "level", label: { de: "Auf Fortgeschritten wechseln", en: "Switch to Advanced" }, ops: [{ typ: "plan_wahl", patch: { level: "fortgeschritten" } }],
            verlauf: { de: "Plan auf Fortgeschritten umgestellt.", en: "Plan switched to Advanced." } });
        }
        optionen.push({ id: "nein", label: { de: "Erstmal nicht", en: "Not yet" }, ops: [] });
        propose(r, "mehr", { de: "14 Tage am Stück und bei mindestens der Hälfte deiner Übungen geht es nach oben. Willst du mehr?", en: "14 days in a row and at least half of your exercises are moving up. Want more?" }, optionen);
        break;
      }

      // R27: Challenge geschafft: Übergang in den 4-Tage-Plan anbieten
      case "challenge_abschluss": {
        if (Number(ctx.tage) === 4) break;
        propose(r, "uebergang", { de: "40 Tage geschafft. Es geht im regulären 4-Tage-Plan weiter, deine Gewichte und Stufen bleiben. Jetzt umstellen?", en: "40 days done. You continue with the regular 4-day plan, your weights and stages stay. Switch now?" }, [
          { id: "ja", label: { de: "Auf 4 Tage umstellen", en: "Switch to 4 days" }, ops: [{ typ: "plan_wahl", patch: { tage: 4 } }], verlauf: { de: "Plan auf 4 Tage pro Woche umgestellt.", en: "Plan switched to 4 days per week." } },
          { id: "nein", label: { de: "So lassen", en: "Keep it" }, ops: [] },
        ]);
        break;
      }

      default:
        break;
    }
  }
  return { anp, notes };
}

// Vorschlag annehmen oder ablehnen. Liefert den neuen Zustand und Schritte für die Oberfläche
// (plan_wahl ändern, Tab wechseln).
export function answerProposal(anpIn, id, optionId, { today, ab }) {
  const anp = normAnp(anpIn);
  const p = anp.vorschlaege.find((x) => x.id === id);
  anp.vorschlaege = anp.vorschlaege.filter((x) => x.id !== id);
  const o = p?.optionen?.find((x) => x.id === optionId);
  const ui = [];
  if (!o) return { anp, ui };
  for (const op of o.ops || []) {
    if (op.typ === "uebung") anp.uebung[op.basis] = [...(anp.uebung[op.basis] || []), { ab: ab || today, ...op.rec }].slice(-12);
    else if (op.typ === "muster") anp.muster = { plan_id: op.plan_id, tage: op.tage };
    else ui.push(op);
  }
  if (o.verlauf) anp.verlauf = [{ datum: today, regel: p.regel, text: o.verlauf }, ...anp.verlauf].slice(0, 40);
  return { anp, ui };
}
