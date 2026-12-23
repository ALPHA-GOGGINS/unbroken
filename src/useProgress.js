import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "./supabase";
import { isoDay, addDays } from "./engine/dates.js";
import { evaluate } from "./engine/run.js";
import { normAnp } from "./engine/plan.js";
import { mergeDb } from "./engine/bibliothek.js";
import { setMuskelBib } from "./muskelBib";
import { lk } from "./lokal.js";

// Daten für "Mein Bereich" in Supabase: Fortschritt, Einheiten, Mitteilungen.
// Ältere Werte aus dem Browser-Speicher des Kontos (Startdatum, Planwahl, src/lokal.js) werden beim ersten Laden übernommen.

const TIMES_KEY = "ub_einheit_zeiten";
function writeTimes(k, gestartet, beendet) {
  try {
    const all = JSON.parse(localStorage.getItem(lk(TIMES_KEY)) || "{}");
    all[k] = { gestartet, beendet };
    const keys = Object.keys(all).sort().slice(-60);
    localStorage.setItem(lk(TIMES_KEY), JSON.stringify(Object.fromEntries(keys.map((x) => [x, all[x]]))));
  } catch { /* egal */ }
}
// Lokal gemerkte Start-/Endzeiten in Einheiten ohne diese Felder einsetzen
function withTimes(list) {
  let all = {};
  try { all = JSON.parse(localStorage.getItem(lk(TIMES_KEY)) || "{}"); } catch { /* egal */ }
  return list.map((s) => {
    const z = all[`${s.datum}_${s.vorlage}`];
    return z && !s.gestartet ? { ...s, gestartet: z.gestartet, beendet: s.beendet || z.beendet } : s;
  });
}

const readLocal = (k) => { try { const v = localStorage.getItem(lk(k)); return v ? JSON.parse(v) : null; } catch { return null; } };

export function useProgress(userId) {
  const [progress, setProgress] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [notes, setNotes] = useState([]);
  const [rules, setRules] = useState({ regeln: [], bausteine: [], tausch: null, bib: null });
  const [ready, setReady] = useState(false);
  const progressRef = useRef(null);
  const sessionsRef = useRef([]);
  const timers = useRef({});

  useEffect(() => {
    if (!userId) return;
    let off = false;
    (async () => {
      const today = isoDay();
      const [p, s, n, d] = await Promise.all([
        supabase.from("user_progress").select("*").eq("user_id", userId).maybeSingle(),
        supabase.from("training_sessions").select("*").eq("user_id", userId).gte("datum", addDays(today, -180)).order("datum"),
        supabase.from("notifications").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(40),
        supabase.from("content_docs").select("doc_id, daten").in("doc_id", ["regeln", "textbausteine", "plan_tausch", "uebungsbibliothek"]),
      ]);
      if (off) return;
      let prog = p.data;
      if (!prog) {
        prog = {
          user_id: userId,
          start_datum: readLocal("ub_start_datum") || today,
          plan_wahl: readLocal("ub_plan_wahl"),
          module_freigeschaltet: {}, module_gelesen: {}, mental_erledigt: [], regel_log: {},
          mail_woechentlich: false, letzter_lauf: null,
        };
        const ins = await supabase.from("user_progress").insert(prog).select().maybeSingle();
        if (ins.data) prog = ins.data;
      }
      const docs = Object.fromEntries((d.data || []).map((r) => [r.doc_id, r.daten]));
      // tausch: Rotation aus v4 + alle Übungen der Bibliothek (Namen, Hinweise, Tausch-Pool)
      setRules({ regeln: docs.regeln?.regeln || [], bausteine: docs.textbausteine?.bausteine || [],
        tausch: mergeDb(docs.plan_tausch, docs.uebungsbibliothek), bib: docs.uebungsbibliothek || null });
      setMuskelBib(docs.uebungsbibliothek || null);
      progressRef.current = prog;
      sessionsRef.current = withTimes(s.data || []);
      setProgress(prog);
      setSessions(sessionsRef.current);
      setNotes(n.data || []);
      setReady(true);
      supabase.from("user_progress").update({ letzte_oeffnung: new Date().toISOString() }).eq("user_id", userId).then(() => {});
    })();
    return () => { off = true; };
  }, [userId]);

  const patchProgress = useCallback((patch) => {
    progressRef.current = { ...progressRef.current, ...patch };
    setProgress(progressRef.current);
    // Supabase-Abfragen laufen erst mit then(); deshalb hier sofort ausführen.
    return supabase.from("user_progress").update({ ...patch, updated_at: new Date().toISOString() }).eq("user_id", userId)
      .then(({ error }) => { if (error) console.error("user_progress:", error.message); });
  }, [userId]);

  // Flamme: eigene Abfrage, damit sie nie an einer anderen Spalte scheitert. Schlägt das Speichern fehl
  // (Spalte fehlt, offline), bleibt die lokale Kopie und wird beim nächsten Öffnen erneut abgeglichen.
  const saveFlame = useCallback((flamme) => {
    progressRef.current = { ...progressRef.current, flamme };
    return supabase.from("user_progress").update({ flamme }).eq("user_id", userId)
      .then(({ error }) => { if (error) console.error("flamme:", error.message); return !error; });
  }, [userId]);

  // Einheit lokal sofort, in Supabase leicht verzögert speichern.
  const saveSession = useCallback((sess, { now = false } = {}) => {
    const row = { ...sess, user_id: userId, updated_at: new Date().toISOString() };
    const next = [...sessionsRef.current.filter((x) => !(x.datum === row.datum && x.vorlage === row.vorlage)), row]
      .sort((a, b) => (a.datum < b.datum ? -1 : 1));
    sessionsRef.current = next;
    setSessions(next);
    const k = `${row.datum}_${row.vorlage}`;
    clearTimeout(timers.current[k]);
    // Start- und Endzeit (Training live) auch lokal merken: Fehlen die Spalten noch (sql/12 nicht ausgeführt),
    // wird ohne sie gespeichert und die lokale Kopie beim Laden wieder eingesetzt.
    if (row.gestartet || row.beendet) writeTimes(k, row.gestartet || null, row.beendet || null);
    const send = () => {
      const { id: _id, created_at: _c, ...body } = row;
      const up = (b) => supabase.from("training_sessions").upsert(b, { onConflict: "user_id,datum,vorlage" });
      return up(body).then(({ error }) => {
        if (error && /gestartet|beendet|PGRST204|schema cache/i.test(`${error.code} ${error.message}`)) {
          const { gestartet: _g, beendet: _b, ...rest } = body;
          return up(rest).then(({ error: e2 }) => { if (e2) console.error("training_sessions:", e2.message); });
        }
        if (error) console.error("training_sessions:", error.message);
      });
    };
    if (now) return send();
    timers.current[k] = setTimeout(send, 600);
    return Promise.resolve();
  }, [userId]);

  // Flexibler Plan: eigene Abfrage, damit ein Fehler (z. B. Spalte fehlt, sql/05 noch nicht ausgeführt)
  // den Rest des Fortschritts nicht blockiert. Lokal gilt die Änderung trotzdem sofort.
  const saveAnp = useCallback((anp) => {
    progressRef.current = { ...progressRef.current, plan_anpassungen: anp };
    setProgress(progressRef.current);
    return supabase.from("user_progress").update({ plan_anpassungen: anp }).eq("user_id", userId)
      .then(({ error }) => { if (error) console.error("plan_anpassungen:", error.message); });
  }, [userId]);

  // Selbst gebauter Plan: eigene Spalte (sql/07_eigene_plaene.sql), eigene Abfrage wie bei saveAnp.
  // Lokal sofort, in Supabase leicht verzögert: im Plan-Reiter wird direkt bearbeitet (auch beim Tippen).
  const saveOwnPlan = useCallback((plan, { now = false } = {}) => {
    progressRef.current = { ...progressRef.current, eigener_plan: plan };
    setProgress(progressRef.current);
    clearTimeout(timers.current.eigener_plan);
    const send = () => supabase.from("user_progress").update({ eigener_plan: progressRef.current.eigener_plan }).eq("user_id", userId)
      .then(({ error }) => { if (error) console.error("eigener_plan:", error.message); return !error; });
    if (now) return send();
    timers.current.eigener_plan = setTimeout(send, 700);
    return Promise.resolve(true);
  }, [userId]);

  // Regel-Engine laufen lassen und Ergebnis speichern.
  const runEngine = useCallback(async (triggers, ctx) => {
    const p = progressRef.current;
    if (!p || !triggers.length) return [];
    const today = isoDay();
    const res = evaluate({
      ...ctx,
      start: p.start_datum, today,
      sessions: ctx.sessions || sessionsRef.current,
      mentalDone: p.mental_erledigt || [],
      regeln: rules.regeln, bausteine: rules.bausteine,
      events: p.module_freigeschaltet || {}, regelLog: p.regel_log || {},
      anpassungen: normAnp(p.plan_anpassungen),
      planCtx: ctx.planCtx ? { ...ctx.planCtx, db: rules.tausch } : null,
    }, triggers);
    const patch = { regel_log: res.log, module_freigeschaltet: res.events };
    if (triggers.some((t) => t.typ === "plan_geladen")) patch.letzter_lauf = today;
    await patchProgress(patch);
    if (ctx.planCtx && JSON.stringify(res.anpassungen) !== JSON.stringify(normAnp(p.plan_anpassungen))) await saveAnp(res.anpassungen);
    if (res.notes.length) {
      const rows = res.notes.map((n) => ({ ...n, user_id: userId }));
      const ins = await supabase.from("notifications").insert(rows).select();
      const saved = ins.data?.length ? ins.data : rows.map((r, i) => ({ ...r, id: `lokal_${Date.now()}_${i}`, created_at: new Date().toISOString() }));
      setNotes((old) => [...saved.reverse(), ...old]);
    }
    return res;
  }, [rules, patchProgress, saveAnp, userId]);

  const markNotesRead = useCallback(() => {
    const open = notes.filter((n) => !n.gelesen_at);
    if (!open.length) return;
    const ts = new Date().toISOString();
    setNotes((ns) => ns.map((n) => (n.gelesen_at ? n : { ...n, gelesen_at: ts })));
    supabase.from("notifications").update({ gelesen_at: ts }).eq("user_id", userId).is("gelesen_at", null).then(() => {});
  }, [notes, userId]);

  return { ready, progress, sessions, notes, rules, patchProgress, saveFlame, saveSession, saveAnp, saveOwnPlan, runEngine, markNotesRead };
}
