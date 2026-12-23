import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "./supabase";
import { tx } from "./tx";
import Md from "./Md";
import AdminContent from "./AdminContent";
import MailTest from "./MailTest";
import Progress from "./Progress";
import { useProgress } from "./useProgress";
import { lk } from "./lokal.js";
import { isoDay, addDays, diffDays, weekdayIdx, weekStart, dayNrOf } from "./engine/dates.js";
import { moduleStatus, weeklySuggestion } from "./engine/mental.js";
import { pendingTriggers } from "./engine/run.js";
import { GRUND } from "./engine/effects.js";
import { normAnp, effectiveDay, effectiveMuster, effectiveIndex, answerProposal } from "./engine/plan.js";
import { PlanCard, ExerciseChanges } from "./PlanAnpassungen";
import { SwapSheet, EquipmentPicker, Sheet } from "./PlanBuilder";
import PlanTab from "./PlanTab";
import { schmerzStellen } from "./engine/gelenke.js";
import { ExerciseMuscles } from "./MuscleMap";
import { SATZARTEN, SATZART_TEXT, SATZART_KURZ, SATZART_OPTION, FAILURE_TEXT, isWarmup, PROFIL, editableCopy } from "./engine/bibliothek.js";
import { Icon, FlameIcon } from "./Icons";
import { FlameChip, FlamePanel, IgniteToast } from "./Flamme";
import { besuch, vereinen, spurenTage, normFlamme, flammenStatus } from "./engine/flamme.js";
import { cycleOf, isPlanned, openUnit, upcoming, gapDays } from "./engine/folge.js";
import { dateTxt } from "./engine/plan.js";
import { plannedSets, logEntry, countDone, countPlanned, logFor, editSets, addSet, volumeOf, durationOf, lastPerformance, clock } from "./engine/session.js";
import Workout, { fmtKg, setText } from "./Workout";
import { useSearchParams } from "react-router-dom";
import Konto from "./Konto";
import Kalorien from "./Kalorien";
import "./kalorien.css";
import { publishMe } from "./Rang";
import { konto as kontoStand } from "./engine/rang.js";

// "Mein Bereich" im Mattschwarz-Design. Liest Plan und Inhalte aus Supabase (Content-Paket v4).
// Fortschritt, Einheiten und Mitteilungen liegen in Supabase (sql/04_mental_engine.sql).
// Die Regel-Engine (src/engine) schaltet Mental-Module frei und schreibt Mitteilungen.

const EQUIPMENT_FROM_PROFILE = { gym: "gym", home_gym: "homegym", bodyweight: "bodyweight" };
const LEVEL_FROM_PROFILE = { beginner: "anfaenger", intermediate: "fortgeschritten", experienced: "fortgeschritten" };

const PLAN_KEY = "ub_plan_wahl";
const FLAMME_KEY = "ub_flamme";
const WORKOUT_KEY = "ub_workout_open";
const KONTO_KEY = "ub_konto";
const TAB_ICON = { heute: "heute", fortschritt: "fortschritt", kopf: "kopf", plan: "plan", kalorien: "teller" };

const T = {
  de: {
    tabs: [["heute", "Heute"], ["plan", "Plan"], ["fortschritt", "Fortschritt"], ["kopf", "Kopf"], ["kalorien", "Kalorien"]],
    greet: (h) => (h < 11 ? "Guten Morgen" : h < 18 ? "Hallo" : "Guten Abend"),
    day: (n) => `Tag ${n}`,
    today: "HEUTE",
    rest: "Ruhetag",
    restTitle: "Heute ist Ruhetag.",
    restText: "Erholung ist Teil des Plans. Sie bricht deine Serie nicht. Mach die Aufgabe für den Kopf und schlaf genug.",
    nextUp: "Als Nächstes",
    meta: (n, min) => `${n} Übungen · ca. ${min} Min`,
    setsDone: (a, b) => `${a}/${b} Sätze`,
    rest_: "Pause",
    muscles: "Muskeln",
    technique: "Technik",
    progression: "Progression",
    level: (a, b) => `Stufe ${a} von ${b}`,
    finished: "Einheit erledigt. Stark.",
    reset: "Zurücksetzen",
    weekdays: ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"],
    short: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"],
    legTrain: "Training", legFlame: "Flamme",
    dayState: { done: "Training erledigt", missed: "Training verpasst", rest: "Ruhetag", open: "Training geplant", flame: "Flamme an" },
    task: "AUFGABE FÜR DEN KOPF",
    challenge: (n) => `40 Days Unbroken · Tag ${n} von 40`,
    milestone: "MEILENSTEIN",
    modules: "MENTAL-MODULE",
    unlocked: (a, b) => `${a} von ${b} freigeschaltet · alle 3 Tage ein neues`,
    locked: (n) => `ab Tag ${n}`,
    read: (n) => `${n} Min lesen`,
    back: "Zurück",
    weekHint: (w) => `Woche ${w}`,
    setup: "Setup",
    setupTitle: "PLAN EINSTELLEN",
    where_: "WO TRAINIERST DU?",
    levelLabel: "ERFAHRUNG",
    daysLabel: "TRAININGSTAGE PRO WOCHE",
    chooseHint: "Daraus wählen wir die passende Vorlage. Als Admin kannst du hier jede Kombination testen.",
    ownNote: "Du hast den Plan angepasst. Eine andere Vorlage ersetzt ihn, du kannst aber jederzeit zurück.",
    backToOwn: "Zurück zu deinem angepassten Plan",
    planFrom: (e, lv, n) => `${e} · ${lv} · ${n} Tage`,
    equipment: [["gym", "Gym"], ["homegym", "Home-Gym"], ["bodyweight", "Körpergewicht"]],
    levels: [["anfaenger", "Anfänger"], ["fortgeschritten", "Fortgeschritten"]],
    startDate: "STARTDATUM",
    startHint: "Ab hier zählen Tag, Challenge und Mental-Module.",
    restart: "Heute neu starten",
    admin: "Inhalte prüfen (nur Admin)",
    loading: "Lädt …",
    noPlan: "Für diese Kombination gibt es keinen Plan.",
    reps: "Wdh.", kg: "kg", set: (n) => `Satz ${n}`, sec: "Sek.", mins: "Min.",
    setType: "Satzart", failure: "Versagen", removeSet: "Satz entfernen", oneSet: "Satz",
    swap: "Übung tauschen",
    swapped: (a, b) => `${a} statt ${b}.`,
    swapBack: (a) => `Wieder ${a}.`,
    howWas: "Wie war die Übung?",
    fb: [["zu_leicht", "Zu leicht"], ["passt", "Passt"], ["zu_schwer", "Zu schwer"], ["schmerz", "Schmerz"]],
    where: "Wo tut es weh?",
    areas: [["schulter", "Schulter"], ["ellbogen", "Ellbogen"], ["handgelenk", "Handgelenk"], ["unterer_ruecken", "Unterer Rücken"], ["knie", "Knie"], ["huefte", "Hüfte"], ["sonstiges", "Sonstiges"]],
    finish: "Einheit abschließen",
    finishPartial: (a, b) => `Mit ${a} von ${b} Sätzen abschließen`,
    finishedDone: "Abgeschlossen. Stark.",
    reopen: "Wieder öffnen",
    running: "TRAINING LÄUFT",
    start: "Training starten",
    resume: (a, b) => `Weiter trainieren · ${a}/${b} Sätze`,
    view: "Ansehen",
    lastShort: (s) => `zuletzt ${s}`,
    sumDur: "Dauer", sumSets: "Sätze", sumVol: "Volumen",
    openSince: (d) => `Diese Einheit ist seit ${d} offen. Dein Plan hat gewartet, die Woche rückt nach.`,
    restOpen: (u, d, nx) => `${u} ist seit ${d} offen. Du kannst sie heute machen, sonst ist sie ${nx ? `am ${nx}` : "beim nächsten Training"} dran.`,
    doToday: "Heute machen",
    nextOn: (u, d) => `${u} · ${d}`,
    logPastAsk: "Trainiert, aber nicht eingetragen?",
    logPast: "Einheit nachtragen",
    logPastTitle: "EINHEIT NACHTRAGEN",
    logPastHint: "Wähl den Tag, an dem du trainiert hast. Danach geht dein Plan mit der nächsten Einheit weiter.",
    pastLabel: (d) => `NACHTRAGEN · ${d}`,
    pastState: { geplant: "Training geplant", ruhe: "Ruhetag", angefangen: "Angefangen" },
    taskDone: "Erledigt",
    taskOpen: "Als erledigt markieren",
    suggestion: "DIESE WOCHE FÜR DICH",
    allRead: "Du hast alles gelesen, was bisher offen ist.",
    unlockedNew: (a, b) => `${a} von ${b} offen · alle 3 Tage ein neues, manche früher, wenn sie gerade passen`,
    reason: { start: "Ab Tag 1", zeitplan: (n) => `Seit Tag ${n}`, ereignis: "Früher freigeschaltet" },
    isNew: "Neu",
    readMark: "Gelesen",
    tierLock: "Die Mental-Module gibt es ab Operator.",
    inbox: "Mitteilungen",
    inboxEmpty: "Noch keine Mitteilungen.",
    toModule: "Modul lesen",
    close: "Schließen",
    notify: "BENACHRICHTIGUNGEN",
    mailWeekly: "Wöchentliche Mail am Montag",
    mailHint: "Neue Module der Woche, dein Vorschlag und ein kurzer Wochenrückblick. An die Adresse, mit der du dich anmeldest.",
    mailTier: "Ab Operator verfügbar.",
    engine: "Regel-Engine (nur Admin)",
    engineRun: "Jetzt prüfen",
    engineNone: "Bisher hat keine Regel gefeuert.",
    engineUnnamed: "Regel ohne Namen",
    lastRun: (d) => `Letzter Lauf: ${d}`,
  },
  en: {
    tabs: [["heute", "Today"], ["plan", "Plan"], ["fortschritt", "Progress"], ["kopf", "Mind"], ["kalorien", "Calories"]],
    greet: (h) => (h < 11 ? "Good morning" : h < 18 ? "Hello" : "Good evening"),
    day: (n) => `Day ${n}`,
    today: "TODAY",
    rest: "Rest day",
    restTitle: "Today is a rest day.",
    restText: "Recovery is part of the plan. It doesn't break your streak. Do the mind task and get enough sleep.",
    nextUp: "Up next",
    meta: (n, min) => `${n} exercises · approx. ${min} min`,
    setsDone: (a, b) => `${a}/${b} sets`,
    rest_: "Rest",
    muscles: "Muscles",
    technique: "Technique",
    progression: "Progression",
    level: (a, b) => `Level ${a} of ${b}`,
    finished: "Session done. Strong.",
    reset: "Reset",
    weekdays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    short: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
    legTrain: "Training", legFlame: "Flame",
    dayState: { done: "Session done", missed: "Session missed", rest: "Rest day", open: "Session planned", flame: "Flame lit" },
    task: "TASK FOR YOUR MIND",
    challenge: (n) => `40 Days Unbroken · day ${n} of 40`,
    milestone: "MILESTONE",
    modules: "MENTAL MODULES",
    unlocked: (a, b) => `${a} of ${b} unlocked · a new one every 3 days`,
    locked: (n) => `from day ${n}`,
    read: (n) => `${n} min read`,
    back: "Back",
    weekHint: (w) => `Week ${w}`,
    setup: "Setup",
    setupTitle: "PLAN SETTINGS",
    where_: "WHERE DO YOU TRAIN?",
    levelLabel: "EXPERIENCE",
    daysLabel: "TRAINING DAYS PER WEEK",
    chooseHint: "We pick the matching template from this. As admin you can test any combination here.",
    ownNote: "You've adjusted your plan. Another template replaces it, but you can always go back.",
    backToOwn: "Back to your adjusted plan",
    planFrom: (e, lv, n) => `${e} · ${lv} · ${n} days`,
    equipment: [["gym", "Gym"], ["homegym", "Home gym"], ["bodyweight", "Bodyweight"]],
    levels: [["anfaenger", "Beginner"], ["fortgeschritten", "Advanced"]],
    startDate: "START DATE",
    startHint: "Day count, challenge and mental modules count from here.",
    restart: "Restart today",
    admin: "Check content (admin only)",
    loading: "Loading …",
    noPlan: "There is no plan for this combination.",
    reps: "reps", kg: "kg", set: (n) => `Set ${n}`, sec: "sec", mins: "min",
    setType: "Set type", failure: "Failure", removeSet: "Remove set", oneSet: "Set",
    swap: "Swap exercise",
    swapped: (a, b) => `${a} instead of ${b}.`,
    swapBack: (a) => `Back to ${a}.`,
    howWas: "How did it feel?",
    fb: [["zu_leicht", "Too easy"], ["passt", "Right"], ["zu_schwer", "Too hard"], ["schmerz", "Pain"]],
    where: "Where does it hurt?",
    areas: [["schulter", "Shoulder"], ["ellbogen", "Elbow"], ["handgelenk", "Wrist"], ["unterer_ruecken", "Lower back"], ["knie", "Knee"], ["huefte", "Hip"], ["sonstiges", "Other"]],
    finish: "Finish session",
    finishPartial: (a, b) => `Finish with ${a} of ${b} sets`,
    finishedDone: "Finished. Strong.",
    reopen: "Reopen",
    running: "WORKOUT RUNNING",
    start: "Start workout",
    resume: (a, b) => `Continue workout · ${a}/${b} sets`,
    view: "View",
    lastShort: (s) => `last ${s}`,
    sumDur: "Duration", sumSets: "Sets", sumVol: "Volume",
    openSince: (d) => `This session has been open since ${d}. Your plan waited, the rest of the week moves back.`,
    restOpen: (u, d, nx) => `${u} has been open since ${d}. You can do it today, otherwise it's up ${nx ? `on ${nx}` : "at your next session"}.`,
    doToday: "Do it today",
    nextOn: (u, d) => `${u} · ${d}`,
    logPastAsk: "Trained but didn't log it?",
    logPast: "Log a past session",
    logPastTitle: "LOG A PAST SESSION",
    logPastHint: "Pick the day you trained. Your plan then continues with the next session.",
    pastLabel: (d) => `LOGGING · ${d}`,
    pastState: { geplant: "Session planned", ruhe: "Rest day", angefangen: "Started" },
    taskDone: "Done",
    taskOpen: "Mark as done",
    suggestion: "THIS WEEK FOR YOU",
    allRead: "You've read everything that's open so far.",
    unlockedNew: (a, b) => `${a} of ${b} open · a new one every 3 days, some earlier when they fit`,
    reason: { start: "From day 1", zeitplan: (n) => `Since day ${n}`, ereignis: "Unlocked early" },
    isNew: "New",
    readMark: "Read",
    tierLock: "Mental modules are part of Operator.",
    inbox: "Messages",
    inboxEmpty: "No messages yet.",
    toModule: "Read module",
    close: "Close",
    notify: "NOTIFICATIONS",
    mailWeekly: "Weekly email on Monday",
    mailHint: "New modules of the week, your suggestion and a short weekly review. Sent to the address you sign in with.",
    mailTier: "Available from Operator.",
    engine: "Rule engine (admin only)",
    engineRun: "Check now",
    engineNone: "No rule has fired yet.",
    engineUnnamed: "Unnamed rule",
    lastRun: (d) => `Last run: ${d}`,
  },
};

const read = (k, fallback) => { try { const v = localStorage.getItem(lk(k)); return v ? JSON.parse(v) : fallback; } catch { return fallback; } };

const sessionTier = (profile) => profile?.tier || (profile?.is_admin ? 3 : 0);

// Höchstens eine Einheit pro Tag: gibt es (aus älteren Daten) mehrere, zählt die abgeschlossene bzw. die mit den meisten Sätzen.
const pickSession = (list) => [...list].sort((a, b) => (b.abgeschlossen - a.abgeschlossen) || (countDone(b) - countDone(a)))[0] || null;
function emptySession(datum, vorlage, tag, planId) {
  const s = { datum, vorlage, plan_id: planId || null, abgeschlossen: false, saetze_erledigt: 0, uebungen: tag.uebungen.map(logEntry) };
  return { ...s, saetze_geplant: countPlanned(s) };
}

// ---------- Übung: Sätze, Wiederholungen, Gewicht, Satzart, Feedback ----------
function chipText(st, i, sets, l) {
  if (st?.done && st.wdh) return st.wdh;
  if (isWarmup(st)) return tx(SATZART_KURZ.aufwaermen, l);
  if (st?.art === "drop" || st?.art === "backoff") return tx(SATZART_KURZ[st.art], l);
  return sets.slice(0, i + 1).filter((x) => !isWarmup(x)).length;
}

function Exercise({ ex, log, l, t, readOnly, showKg, stellen, onSet, onAddSet, onRemoveSet, onFeedback, onSwap }) {
  const [open, setOpen] = useState(false);
  const [askArea, setAskArea] = useState(false);
  const a = ex.anzeige || {};
  const sets = log?.saetze || plannedSets(ex);
  const counted = sets.filter((x) => !isWarmup(x));
  const count = counted.filter((x) => x?.done).length;
  const complete = count === counted.length && sets.every((x) => x?.done || isWarmup(x));
  const unit = ex.einheit === "sek" ? t.sec : ex.einheit === "min" ? t.mins : t.reps;
  const hasTypes = sets.some((x) => x?.art && x.art !== "normal") || sets.some((x) => x?.failure);
  return (
    <li className={`mb-ex${complete ? " is-done" : ""}`}>
      <button type="button" className="mb-ex-head" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="mb-ex-name">{tx(a.uebung, l)}</span>
        <span className="mb-ex-sets">{tx(a.saetze_wdh, l)}{a.stufe ? ` · ${tx(a.stufe, l)}` : ""}</span>
        <span className="mb-ex-chev" aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      <ExerciseChanges ex={ex} l={l} />
      <div className="mb-ex-row">
        <div className="mb-setchips" role="group" aria-label={t.setsDone(count, counted.length)}>
          {sets.map((st, i) => (
            <button key={i} type="button" disabled={readOnly}
              className={`mb-chip${st?.done ? " is-on" : ""}${isWarmup(st) ? " is-warm" : ""}${st?.art === "drop" ? " is-drop" : ""}${st?.art === "backoff" ? " is-backoff" : ""}${st?.failure ? " is-fail" : ""}`}
              aria-pressed={!!st?.done} data-art={st?.art && st.art !== "normal" ? tx(SATZART_KURZ[st.art], l) : undefined} title={`${tx(SATZART_TEXT[st?.art || "normal"], l)}${st?.failure ? ` · ${tx(FAILURE_TEXT, l)}` : ""}`}
              onClick={() => onSet(i, { done: !st?.done })}>
              {chipText(st, i, sets, l)}
            </button>
          ))}
        </div>
        <span className="mb-ex-rest">{t.rest_} {tx(ex.pause?.anzeige, l)}</span>
      </div>
      {hasTypes && (
        <div className="mb-legend">
          {sets.some(isWarmup) && <span>{tx(SATZART_KURZ.aufwaermen, l)} = {tx(SATZART_TEXT.aufwaermen, l)}</span>}
          {sets.some((x) => x?.art === "drop") && <span>D = {tx(SATZART_TEXT.drop, l)}</span>}
          {sets.some((x) => x?.art === "backoff") && <span>B = {tx(SATZART_TEXT.backoff, l)}</span>}
          {sets.some((x) => x?.failure) && <span><i className="mb-faildot" /> {tx(FAILURE_TEXT, l)}</span>}
        </div>
      )}
      {open && (
        <div className="mb-ex-more">
          {!readOnly && (
            <div className="mb-setlog">
              {sets.map((st, i) => (
                <div key={i} className="mb-setrow">
                  <select className="mb-art" aria-label={t.setType} value={st?.art || "normal"} onChange={(e) => onSet(i, { art: e.target.value === "normal" ? null : e.target.value })}>
                    {SATZARTEN.map((k) => <option key={k} value={k}>{tx(SATZART_OPTION[k], l)}</option>)}
                  </select>
                  <label><input type="number" inputMode="numeric" min="0" value={st?.wdh ?? ""} placeholder={unit} aria-label={unit}
                    onChange={(e) => onSet(i, { wdh: e.target.value === "" ? null : Number(e.target.value), done: e.target.value !== "" || !!st?.done })} /> <span className="mb-unit">{unit}</span></label>
                  {showKg && (
                    <label><input type="number" inputMode="decimal" min="0" step="0.5" value={st?.kg ?? ""} placeholder={ex.ziel_kg && !isWarmup(st) ? String(ex.ziel_kg) : t.kg} aria-label={t.kg}
                      onChange={(e) => onSet(i, { kg: e.target.value === "" ? null : Number(e.target.value) })} /> <span className="mb-unit">{t.kg}</span></label>
                  )}
                  {!isWarmup(st) && (
                    <button type="button" className={`mb-fail${st?.failure ? " is-on" : ""}`} aria-pressed={!!st?.failure}
                      title={tx(FAILURE_TEXT, l)} onClick={() => onSet(i, { failure: !st?.failure })}>{t.failure}</button>
                  )}
                  {isWarmup(st) && <span className="mb-fail-ph" />}
                  {st?.extra ? <button type="button" className="mb-setdel" aria-label={t.removeSet} onClick={() => onRemoveSet(i)}>×</button> : <span className="mb-setdel-ph" />}
                </div>
              ))}
              <div className="mb-setadd">
                <button type="button" className="mb-pill" onClick={() => onAddSet("aufwaermen")}>+ {tx(SATZART_TEXT.aufwaermen, l)}</button>
                <button type="button" className="mb-pill" onClick={() => onAddSet("normal")}>+ {t.oneSet}</button>
                <button type="button" className="mb-pill" onClick={() => onAddSet("drop")}>+ {tx(SATZART_TEXT.drop, l)}</button>
              </div>
              <div className="mb-label" style={{ marginTop: 6 }}>{t.howWas}</div>
              <div className="mb-fb">
                {t.fb.map(([id, label]) => (
                  <button key={id} type="button" className={`mb-pill${log?.feedback === id ? " is-on" : ""}${id === "schmerz" ? " is-warn" : ""}`}
                    onClick={() => { if (id === "schmerz") setAskArea(true); else { setAskArea(false); onFeedback(id, null); } }}>{label}</button>
                ))}
              </div>
              {askArea && (
                <>
                  <div className="mb-dim mb-small">{t.where}</div>
                  <div className="mb-fb">
                    {t.areas.filter(([id]) => !stellen || stellen.includes(id)).map(([id, label]) => (
                      <button key={id} type="button" className={`mb-pill${log?.stelle === id ? " is-on" : ""}`} onClick={() => { setAskArea(false); onFeedback("schmerz", id); }}>{label}</button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
          {onSwap && <div className="mb-ex-tools"><button type="button" className="mb-link" onClick={onSwap}>{t.swap}</button></div>}
          {ex.hinweis && <p><Md inline text={tx(ex.hinweis, l)} /></p>}
          {ex.technik && <p><b>{t.technique}:</b> {tx(ex.technik, l)}</p>}
          <ExerciseMuscles id={ex.uebung_id} l={l} fallback={a.muskeln ? <p className="mb-dim"><b>{t.muscles}:</b> {tx(a.muskeln, l)}</p> : null} />
          {ex.stufen?.length > 0 && !ex.getauscht && (
            <div className="mb-steps">
              <div className="mb-label">{t.progression}</div>
              <ol>
                {ex.stufen.map((s) => (
                  <li key={s.stufe} className={s.stufe === ex.start_stufe ? "is-current" : ""}>
                    <span>{tx(s.anzeige, l)}</span>
                    <span className="mb-dim">{s.wdh}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}
    </li>
  );
}

function Session({ tag, sess, l, t, label, note, noteAction, readOnly, showKg, stellenOf, onChange, onFinish, onReopen, onFeedback, onSwap }) {
  // Gezählt wird gegen die Übungen, die heute im Plan stehen (der Plan kann nach dem Loggen bearbeitet werden)
  const logs = tag.uebungen.map((ex) => logFor(sess, ex));
  const total = tag.uebungen.reduce((a, ex, i) => a + (logs[i]?.saetze || plannedSets(ex)).filter((x) => !isWarmup(x)).length, 0);
  const count = logs.reduce((a, lg) => a + (lg ? lg.saetze.filter((x) => x?.done && !isWarmup(x)).length : 0), 0);
  const edit = (nr, fn) => onChange(editSets(sess, tag, nr, fn));
  const setPatch = (nr, i, patch) => edit(nr, (s) => s.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const addSetTo = (nr, art) => edit(nr, (s) => addSet(s, art));
  const removeSet = (nr, i) => edit(nr, (s) => s.filter((_, j) => j !== i));
  return (
    <>
      <div className="mb-card">
        <div className="mb-card-top">
          <span className="mb-label">{label ? label : <><span className="mb-live" />{t.today}</>}</span>
          <span className="mb-dim mb-small">{t.setsDone(count, total)}</span>
        </div>
        <h2 className="mb-session-title">{tx(tag.anzeige, l)}</h2>
        <div className="mb-dim mb-small">{t.meta(tag.uebungen.length, tag.dauer_min_geschaetzt)}</div>
        {note && <div className="mb-shift"><Icon name="verlauf" size={14} /><span>{note}{noteAction}</span></div>}
        <div className="mb-bar"><span style={{ width: `${total ? Math.min(100, (count / total) * 100) : 0}%` }} /></div>
        {!readOnly && (sess.abgeschlossen ? (
          <div className="mb-finished">
            <span><Icon name="haken" size={16} /> {t.finishedDone}</span>
            <button type="button" className="mb-link" onClick={onReopen}>{t.reopen}</button>
          </div>
        ) : count > 0 && (
          <button type="button" className={`btn ${count >= total ? "btn-primary" : "btn-outline"} btn-sm mb-finish`} onClick={onFinish}>
            {count >= total ? t.finish : t.finishPartial(count, total)}
          </button>
        ))}
      </div>
      <ul className="mb-exlist">
        {tag.uebungen.map((ex) => {
          const log = logFor(sess, ex);
          return (
            <Exercise key={`${ex.nr}_${ex.uebung_id}`} ex={ex} log={log} l={l} t={t} readOnly={readOnly || sess.abgeschlossen} showKg={showKg} stellen={stellenOf?.(ex)}
              onSet={(i, patch) => setPatch(ex.nr, i, patch)} onAddSet={(art) => addSetTo(ex.nr, art)} onRemoveSet={(i) => removeSet(ex.nr, i)}
              onFeedback={(fb, stelle) => onFeedback(ex, fb, stelle)}
              onSwap={onSwap && !sess.abgeschlossen ? () => onSwap(ex, log) : null} />
          );
        })}
      </ul>
    </>
  );
}

// ---------- Heute: Einheit ansehen und live starten ----------
// Kein Abhaken mehr direkt in der Liste: Das Training startet in der Trainingsansicht (src/Workout.jsx)
// mit Pausentimer, Gewicht und Wiederholungen je Satz.
function TodayWorkout({ tag, sess, sessions, l, t, showKg, note, noteAction, onStart, onResume, onReopen }) {
  const [, tick] = useState(0);
  const logs = tag.uebungen.map((ex) => logFor(sess, ex));
  const total = tag.uebungen.reduce((a, ex, i) => a + (logs[i]?.saetze || plannedSets(ex)).filter((x) => !isWarmup(x)).length, 0);
  const count = logs.reduce((a, lg) => a + (lg ? lg.saetze.filter((x) => x?.done && !isWarmup(x)).length : 0), 0);
  // Ältere Einheiten ohne Startzeit, aber mit abgehakten Sätzen, gelten auch als begonnen
  const running = !sess.abgeschlossen && (!!sess.gestartet || count > 0);
  const dur = durationOf(sess);
  const vol = volumeOf(sess);
  useEffect(() => {
    if (!running || !sess.gestartet) return;
    const id = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [running, sess.gestartet]);
  const unitOf = (ex) => (ex.einheit === "sek" ? t.sec : ex.einheit === "min" ? t.mins : t.reps);
  return (
    <div className={`mb-card mb-today${running ? " is-running" : ""}${sess.abgeschlossen ? " is-finished" : ""}`}>
      <div className="mb-card-top">
        <span className="mb-label">{running ? <><span className="mb-live is-green" />{t.running}</> : <><span className="mb-live" />{t.today}</>}</span>
        <span className="mb-dim mb-small">{running && dur != null ? <b className="mb-clock">{clock(dur)}</b> : t.setsDone(count, total)}</span>
      </div>
      <h2 className="mb-session-title">{tx(tag.anzeige, l)}</h2>
      <div className="mb-dim mb-small">{t.meta(tag.uebungen.length, tag.dauer_min_geschaetzt)}</div>
      {note && <div className="mb-shift"><Icon name="verlauf" size={14} /><span>{note}{noteAction}</span></div>}
      {(running || sess.abgeschlossen) && <div className="mb-bar is-green"><span style={{ width: `${total ? Math.min(100, (count / total) * 100) : 0}%` }} /></div>}

      {sess.abgeschlossen ? (
        <>
          <div className="mb-sumrow">
            {dur != null && <span><b>{clock(dur)}</b>{t.sumDur}</span>}
            <span><b>{count}</b>{t.sumSets}</span>
            {showKg && vol > 0 && <span><b>{fmtKg(vol, l)} kg</b>{t.sumVol}</span>}
          </div>
          <div className="mb-finished">
            <span><Icon name="haken" size={16} /> {t.finishedDone}</span>
            <span className="mb-finished-links">
              <button type="button" className="mb-link" onClick={onResume}>{t.view}</button>
              <button type="button" className="mb-link" onClick={onReopen}>{t.reopen}</button>
            </span>
          </div>
        </>
      ) : running ? (
        <button type="button" className="btn btn-primary mb-startbtn" onClick={onResume}><Icon name="play" size={16} />{t.resume(count, total)}</button>
      ) : (
        <button type="button" className="btn btn-primary mb-startbtn" onClick={onStart}><Icon name="play" size={16} />{t.start}</button>
      )}

      <ol className="mb-preview">
        {tag.uebungen.map((ex, i) => {
          const lg = logs[i];
          const sets = lg?.saetze || plannedSets(ex);
          const doneSets = sets.filter((x) => x?.done && !isWarmup(x));
          const last = !sess.abgeschlossen && !doneSets.length ? lastPerformance(sessions, sess.datum, ex) : null;
          const all = sets.filter((x) => !isWarmup(x)).length;
          return (
            <li key={`${ex.nr}_${ex.uebung_id}`} className={doneSets.length && doneSets.length >= all ? "is-done" : ""}>
              <span className="mb-preview-nr">{String(i + 1).padStart(2, "0")}</span>
              <span className="mb-preview-main">
                <b>{tx(ex.anzeige?.uebung, l)}</b>
                <span>
                  {doneSets.length
                    ? doneSets.map((x) => setText(x, showKg ? "" : unitOf(ex), l)).join(" · ")
                    : <>{tx(ex.anzeige?.saetze_wdh, l)}{ex.pause?.anzeige ? ` · ${t.rest_} ${tx(ex.pause.anzeige, l)}` : ""}{last && <em> · {t.lastShort(last.sets.map((x) => setText(x, "", l)).slice(0, 3).join(", "))}</em>}</>}
                </span>
              </span>
              {doneSets.length > 0 && doneSets.length >= all && <Icon name="haken" size={15} className="mb-preview-ok" />}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

// ---------- Kopf: Challenge-Aufgabe + Module ----------
function MindTask({ challenge, dayNr, l, t, done, onToggle }) {
  if (!challenge?.tage?.length) return null;
  const cDay = ((dayNr - 1) % 40) + 1;
  const day = challenge.tage.find((d) => d.tag === cDay);
  if (!day) return null;
  return (
    <div className={`mb-task${done ? " is-done" : ""}`}>
      <div className="mb-label mb-ic-mind"><Icon name="kopf" size={14} />{t.task}</div>
      <p className="mb-task-text"><Md inline text={tx(day.mental_aufgabe?.text, l)} /></p>
      <div className="mb-task-foot">
        <span className="mb-dim mb-small">{t.challenge(cDay)}</span>
        {onToggle && (
          <button type="button" className={`mb-pill${done ? " is-on" : ""}`} aria-pressed={!!done} onClick={onToggle}>{done ? `✓ ${t.taskDone}` : t.taskOpen}</button>
        )}
      </div>
      {day.meilenstein && (
        <div className="mb-milestone">
          <div className="mb-label"><Icon name="pokal" size={14} />{t.milestone}</div>
          <p><Md inline text={tx(day.meilenstein.standard, l)} /></p>
        </div>
      )}
    </div>
  );
}

function ModuleReader({ mod, l, t, tier, onBack }) {
  return (
    <article className="mb-article">
      <button type="button" className="mb-link" onClick={onBack}>← {t.back}</button>
      <h2 className="mb-article-title">{tx(mod.anzeige?.titel, l)}</h2>
      <p className="mb-dim">{tx(mod.anzeige?.untertitel, l)} · {t.read(tx(mod.lesezeit_min, l))}</p>
      <Md className="mb-article-body" text={tx(mod.text, l)} unlocked={tier >= 3} />
    </article>
  );
}

function reasonLabel(s, t, l) {
  if (s.grund === "ereignis") return [t.reason.ereignis, tx(GRUND[s.kategorie], l)].filter(Boolean).join(" · ");
  if (s.grund === "zeitplan") return t.reason.zeitplan(s.tag);
  return t.reason[s.grund] || "";
}

function Modules({ status, tierOk, l, t, onOpen }) {
  if (!status.length) return null;
  const visible = tierOk ? status : [];
  const openCount = status.filter((s) => s.open).length;
  const sugg = tierOk ? weeklySuggestion(status) : null;
  return (
    <div>
      {tierOk && (
        <div className="mb-suggest">
          <div className="mb-label mb-ic-mind"><Icon name="stern" size={14} />{t.suggestion}</div>
          {sugg ? (
            <button type="button" className="mb-suggest-btn" onClick={() => onOpen(sugg.id)}>
              <span className="mb-mod-title">{tx(sugg.modul.anzeige?.titel, l)}</span>
              <span className="mb-dim mb-small">{tx(sugg.modul.anzeige?.untertitel, l)} · {t.read(tx(sugg.modul.lesezeit_min, l))}</span>
              {sugg.grund === "ereignis" && <span className="mb-small">{tx(GRUND[sugg.kategorie], l)}</span>}
            </button>
          ) : <p className="mb-dim mb-small">{t.allRead}</p>}
        </div>
      )}
      <div className="mb-label mb-ic-mind" style={{ marginTop: 24 }}><Icon name="kopf" size={14} />{t.modules}</div>
      <p className="mb-dim mb-small" style={{ margin: "6px 0 14px" }}>{tierOk ? t.unlockedNew(openCount, status.length) : t.tierLock}</p>
      <ul className="mb-modlist">
        {visible.map((s, i) => (
          <li key={s.id}>
            <button type="button" disabled={!s.open} className={`mb-mod${s.open ? "" : " is-locked"}${s.gelesen ? " is-read" : ""}`} onClick={() => onOpen(s.id)}>
              <span className="mb-mod-nr">{String(i + 1).padStart(2, "0")}</span>
              <span className="mb-mod-text">
                <span className="mb-mod-title">{tx(s.modul.anzeige?.titel, l)}{s.neu && !s.gelesen && <span className="mb-badge">{t.isNew}</span>}</span>
                <span className="mb-dim mb-small">{s.open ? `${reasonLabel(s, t, l)}${s.gelesen ? ` · ${t.readMark}` : ""}` : t.locked(s.tag)}</span>
              </span>
              <span aria-hidden="true">{s.open ? "→" : "·"}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Inbox({ notes, l, t, onClose, onModule }) {
  return (
    <div className="mb-inbox" role="dialog" aria-label={t.inbox}>
      <div className="mb-card-top">
        <span className="mb-label mb-ic-week"><Icon name="glocke" size={14} />{t.inbox}</span>
        <button type="button" className="mb-link" onClick={onClose}>{t.close}</button>
      </div>
      {!notes.length && <p className="mb-dim mb-small" style={{ marginTop: 12 }}>{t.inboxEmpty}</p>}
      <ul>
        {notes.map((n) => (
          <li key={n.id} className={`mb-note is-${n.art}${n.gelesen_at ? "" : " is-unread"}`}>
            <div className="mb-note-head">
              <b>{tx(n.titel, l)}</b>
              <span className="mb-dim mb-small">{new Date(n.created_at).toLocaleDateString(l === "de" ? "de-DE" : "en-GB")}</span>
            </div>
            <Md className="mb-note-text" text={tx(n.text, l)} />
            {n.modul_id && <button type="button" className="mb-link" onClick={() => onModule(n.modul_id)}>{t.toModule}</button>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Segmented({ options, value, onChange }) {
  return (
    <div className="segmented mb-seg" role="group">
      {options.map(([id, label]) => (
        <button key={id} type="button" className={value === id ? "is-on" : ""} aria-pressed={value === id} onClick={() => onChange(id)}>{label}</button>
      ))}
    </div>
  );
}


// ---------- Hauptkomponente ----------
export default function MeinBereich({ lang, setLang, profile }) {
  const l = lang === "de" ? "de" : "en";
  const t = T[l];
  const today = isoDay();
  const tier = sessionTier(profile);
  const { ready, progress, sessions, notes, rules, patchProgress, saveFlame, saveSession, saveAnp, saveOwnPlan, runEngine, markNotesRead } = useProgress(profile?.id);
  const start = progress?.start_datum || today;
  const dayNr = dayNrOf(start, today);

  const fallbackChoice = {
    equipment: EQUIPMENT_FROM_PROFILE[profile?.equipment] || "gym",
    level: LEVEL_FROM_PROFILE[profile?.training_level] || "anfaenger",
    tage: Math.min(7, Math.max(3, Number(profile?.days_per_week) || 4)),
  };
  const choice = progress?.plan_wahl || read(PLAN_KEY, null) || fallbackChoice;
  const setChoiceKey = (k, v) => patchProgress({ plan_wahl: { ...choice, [k]: v } });
  // Eigener Plan (sql/06) statt Vorlage, wenn gewählt und gespeichert
  const ownPlan = progress?.eigener_plan && Object.keys(progress.eigener_plan.trainingstage || {}).length ? progress.eigener_plan : null;
  const useOwn = choice.modus === "eigen" && !!ownPlan;
  const profil = PROFIL[choice.equipment] || "gym";
  const ausstattung = choice.ausstattung || null;
  const bib = rules.bib;

  const [tpl, setTpl] = useState(null);
  const [setupOpen, setSetupOpen] = useState(false);
  const [swapFor, setSwapFor] = useState(null);
  const [docs, setDocs] = useState({});
  const [tab, setTab] = useState("heute");
  const [openId, setOpenId] = useState(null);
  const [inbox, setInbox] = useState(false);
  const todayIdx = weekdayIdx(today);
  const [planSel, setPlanSel] = useState(todayIdx);
  const [restTrain, setRestTrain] = useState(false);
  const [pastOpen, setPastOpen] = useState(false);
  const [pastDay, setPastDay] = useState(null);
  // Trainingsansicht offen? Bleibt über ein Neuladen erhalten, solange das Training läuft.
  const [workoutOpen, setWorkoutOpenState] = useState(() => { try { return localStorage.getItem(lk(WORKOUT_KEY)) === today; } catch { return false; } });
  const setWorkoutOpen = useCallback((v) => { setWorkoutOpenState(v); try { if (v) localStorage.setItem(lk(WORKOUT_KEY), today); else localStorage.removeItem(lk(WORKOUT_KEY)); } catch { /* egal */ } }, [today]);
  const choiceKey = `${choice.equipment}_${choice.level}_${choice.tage}`;

  // Vorlage immer laden: als Plan oder als Startpunkt für den Baukasten
  const [tplState, setTplState] = useState("loading");
  useEffect(() => {
    let off = false;
    setTplState("loading");
    const [equipment, level, tage] = choiceKey.split("_");
    supabase.from("training_plans").select("daten")
      .eq("equipment", equipment).eq("level", level).eq("tage", Number(tage)).maybeSingle()
      .then(({ data, error }) => {
        if (off) return;
        if (error || !data) { setTpl(null); setTplState("missing"); } else { setTpl(data.daten); setTplState("ok"); }
      });
    return () => { off = true; };
  }, [choiceKey]);
  const plan = useOwn ? ownPlan : tpl;
  const state = useOwn ? "ok" : tplState;

  useEffect(() => {
    supabase.from("content_docs").select("doc_id, daten").in("doc_id", ["mental_module", "challenge_40_tage", "ui_labels"])
      .then(({ data }) => setDocs(Object.fromEntries((data || []).map((r) => [r.doc_id, r.daten]))));
  }, []);

  const mods = useMemo(() => docs.mental_module?.module || [], [docs]);
  // Flexibler Plan: Anpassungen aus der Regel-Engine (src/engine/plan.js)
  const anp = useMemo(() => normAnp(progress?.plan_anpassungen), [progress?.plan_anpassungen]);
  const db = rules.tausch;
  const muster = useMemo(() => effectiveMuster(plan, anp), [plan, anp]);
  const blockStart = anp.block_start && anp.block_start > start ? anp.block_start : start;
  const blockWeek = plan ? ((Math.floor((dayNrOf(blockStart, today) - 1) / 7)) % plan.block.wochen) + 1 : 1;
  const deload = !!plan?.block?.wochen_modifikatoren?.find((w) => w.woche === blockWeek)?.deload;
  const exIndex = useMemo(() => effectiveIndex(plan, anp, { datum: today, db }), [plan, anp, today, db]);
  const engineCtx = useMemo(() => ({
    muster, equipment: choice.equipment, blockWeek, deload, tier, tone: profile?.tone === "knallhart" ? "knallhart" : "standard", mods, exIndex,
    planCtx: plan ? { plan, level: choice.level, tage: choice.tage, blockStart, ausstattung } : null,
  }), [muster, choice.equipment, choice.level, choice.tage, blockWeek, deload, tier, profile?.tone, mods, exIndex, plan, blockStart, ausstattung]);
  // Ein Trainingstag ohne Übungen (gerade im Plan-Reiter geleert) zählt als Ruhetag
  const dayOn = (vorlage, datum) => (vorlage && plan?.trainingstage?.[vorlage]?.uebungen?.length ? effectiveDay(plan.trainingstage[vorlage], anp, { datum, db, sessions }) : null);

  // Sprache für Mails merken
  useEffect(() => {
    if (ready && progress && progress.sprache !== l) patchProgress({ sprache: l });
  }, [ready, progress, l, patchProgress]);

  // Regel-Engine beim Öffnen einmal laufen lassen
  const ranRef = useRef(false);
  useEffect(() => {
    if (ranRef.current || !ready || !plan || !mods.length || !rules.regeln.length) return;
    ranRef.current = true;
    runEngine(pendingTriggers({ today, start, letzterLauf: progress.letzter_lauf }), engineCtx);
  }, [ready, plan, mods, rules, runEngine, engineCtx, today, start, progress]);

  const status = useMemo(() => moduleStatus({ mods, dayNr, start, today, events: progress?.module_freigeschaltet || {}, gelesen: progress?.module_gelesen || {} }),
    [mods, dayNr, start, today, progress]);
  const openModule = (id) => {
    setOpenId(id); setTab("kopf"); setInbox(false);
    if (!progress?.module_gelesen?.[id]) patchProgress({ module_gelesen: { ...(progress?.module_gelesen || {}), [id]: today } });
  };

  // Plan als Reihenfolge (src/engine/folge.js): Heute ist die nächste offene Einheit dran,
  // auch wenn ihr Wochentag schon vorbei ist. Höchstens eine Einheit pro Tag.
  const isTrainingTpl = (v) => !!plan?.trainingstage?.[v]?.uebungen?.length;
  const cycle = cycleOf(muster, isTrainingTpl);
  const folge = openUnit({ cycle, sessions, from: blockStart, before: today });
  const sessOn = (d) => pickSession(sessions.filter((s) => s.datum === d && isTrainingTpl(s.vorlage)));
  const todayExisting = sessOn(today);
  const plannedToday = isPlanned(cycle, today);
  const todayVorlage = todayExisting?.vorlage || (folge && (plannedToday || restTrain) ? folge.vorlage : null);
  const todayTag = dayOn(todayVorlage, today);
  const todaySess = todayTag ? todayExisting || emptySession(today, todayVorlage, todayTag, plan?.plan_id) : null;
  const overdue = !!folge?.seit && folge.seit < today;
  // Kommende Plantage mit der Einheit, die dort dran ist (die Woche rückt nach, wenn etwas offen war)
  const afterToday = folge ? (todayExisting ? (folge.idx + 1) % cycle.length : folge.idx) : 0;
  const ahead = folge ? upcoming({ cycle, startIdx: afterToday, from: addDays(today, 1), to: addDays(today, 7) }) : [];
  const weekAhead = folge ? upcoming({ cycle, startIdx: todayExisting ? afterToday : folge.idx, from: todayExisting ? addDays(today, 1) : today, to: addDays(weekStart(today), 6) }) : [];
  const weekStartIdx = folge ? (todayExisting ? afterToday : folge.idx) : 0;
  const afterWeek = folge ? upcoming({ cycle, startIdx: (weekStartIdx + weekAhead.length) % cycle.length, from: addDays(weekStart(today), 7), to: addDays(weekStart(today), 13) })[0] : null;
  const nextEntry = ahead[0] ? { ...ahead[0], anzeige: plan.trainingstage[ahead[0].vorlage]?.anzeige } : null;
  const weekMod = plan?.block?.wochen_modifikatoren?.find((w) => w.woche === blockWeek);
  const showKg = choice.equipment !== "bodyweight";
  const doneSet = useMemo(() => new Set(sessions.filter((s) => s.abgeschlossen).map((s) => s.datum)), [sessions]);
  const wkStart = weekStart(today);
  const mentalDone = (progress?.mental_erledigt || []).includes(today);
  const unread = notes.filter((n) => !n.gelesen_at).length;
  const currentMod = openId ? mods.find((m) => m.modul_id === openId) : null;

  // Abschließen gilt auch für nachgetragene Einheiten (sess.datum in der Vergangenheit).
  const finish = async (sess) => {
    const s = { ...sess, abgeschlossen: true };
    const past = s.datum !== today;
    await saveSession(s, { now: true });
    if (past) { setPastDay(null); setPastOpen(false); }
    runEngine([
      { typ: "einheit_abgeschlossen", key: `${s.datum}_${s.vorlage}`, datum: s.datum, session: s },
      ...(past ? [] : [{ typ: "tag_abgeschlossen", key: today }]),
    ], engineCtx);
  };
  const feedback = async (sess, ex, fb, stelle) => {
    const log = logFor(sess, ex);
    const uebungen = log ? sess.uebungen.map((u) => (u === log ? { ...u, feedback: fb, stelle } : u)) : [...sess.uebungen, { ...logEntry(ex), feedback: fb, stelle }];
    const s = { ...sess, uebungen };
    await saveSession(s, { now: true });
    if (fb !== "passt") runEngine([{ typ: "feedback_uebung", key: `${s.datum}_${s.vorlage}_${ex.nr}_${fb}_${stelle || ""}`, feedback: fb, stelle,
      uebung: { nr: ex.nr, slot: ex.slot, uebung_id: ex.uebung_id, basis: ex.basis || ex.uebung_id } }], engineCtx);
  };
  // Vorschlag des flexiblen Plans beantworten. Gilt sofort, außer die heutige Einheit läuft schon.
  const answer = (id, optionId) => {
    const started = todaySess && (todaySess.abgeschlossen || countDone(todaySess) > 0);
    const res = answerProposal(anp, id, optionId, { today, ab: started ? addDays(today, 1) : today });
    saveAnp(res.anp);
    res.ui.forEach((op) => {
      if (op.typ === "plan_wahl") patchProgress({ plan_wahl: { ...choice, ...op.patch } });
      if (op.typ === "tab") setTab(op.tab);
    });
  };
  const toggleMental = () => {
    const list = new Set(progress?.mental_erledigt || []);
    if (list.has(today)) list.delete(today); else list.add(today);
    patchProgress({ mental_erledigt: [...list].sort().slice(-120) });
  };
  // Training live starten: Startzeit merken, Trainingsansicht öffnen
  const startWorkout = () => {
    if (!todaySess) return;
    saveSession({ ...todaySess, gestartet: todaySess.gestartet || new Date().toISOString() }, { now: true });
    setWorkoutOpen(true);
  };
  // Verwerfen (nur ohne abgehakten Satz): Einheit zurück auf geplant
  const discardWorkout = () => {
    if (!todayTag || !todaySess) return;
    saveSession({ ...emptySession(today, todaySess.vorlage, todayTag, plan?.plan_id), gestartet: null, beendet: null }, { now: true });
    setWorkoutOpen(false);
  };
  // Übung tauschen (Vorlage und eigener Plan). Gilt sofort, wenn die Übung heute noch nicht begonnen ist,
  // sonst ab morgen. Wird wie eine Anpassung des flexiblen Plans gespeichert (regel "NUTZER").
  const swapInfo = swapFor && (() => {
    const basis = swapFor.ex.basis || swapFor.ex.uebung_id;
    const log = todaySess?.uebungen.find((u) => (u.basis || u.uebung_id) === basis);
    return { log, sofort: !log || !log.saetze.some((x) => x?.done) };
  })();
  const doSwap = (uid, zurueck) => {
    const { ex } = swapFor;
    const basis = ex.basis || ex.uebung_id;
    const ab = swapInfo.sofort ? today : addDays(today, 1);
    const alt = ex.anzeige?.uebung || {};
    const neu = bib?.uebungen?.[uid]?.anzeige || {};
    const text = zurueck
      ? { de: T.de.swapBack(neu.de), en: T.en.swapBack(neu.en) }
      : { de: T.de.swapped(neu.de, alt.de), en: T.en.swapped(neu.en, alt.en) };
    const next = normAnp(anp);
    next.uebung[basis] = [...(next.uebung[basis] || []).filter((r) => !(r.regel === "NUTZER" && r.ab === ab)),
      { ab, regel: "NUTZER", prio: 0, tausch: uid, stufe: null, technik: null, kg_ziel: null, weg: ex.uebung_id }].slice(-12);
    next.verlauf = [{ datum: today, regel: "NUTZER", text }, ...next.verlauf].slice(0, 40);
    saveAnp(next);
    // Heutige Einheit: Log der Übung auf die neue Übung umstellen, solange noch nichts abgehakt ist
    const log = swapInfo.log;
    if (swapInfo.sofort && log && sessions.some((x) => x.datum === today && x.vorlage === todaySess.vorlage)) {
      saveSession({ ...todaySess, uebungen: todaySess.uebungen.map((u) => (u === log ? { ...u, uebung_id: uid } : u)) }, { now: true });
    }
    setSwapFor(null);
  };
  // Plan direkt bearbeiten (Plan-Reiter). Die erste Änderung an einer Vorlage macht daraus eine eigene Kopie,
  // gespeichert wie ein selbst gebauter Plan (user_progress.eigener_plan, plan_id "eigen").
  // opts.muster: das Wochenmuster wurde von Hand geändert (Tage getauscht), verschobene Tage des flexiblen Plans gelten nicht mehr
  const editPlan = (fn, opts = {}) => {
    const base = useOwn ? ownPlan : tpl ? editableCopy(tpl) : null;
    if (!base) return;
    const next = fn(JSON.parse(JSON.stringify(base)));
    next.version = (base.version || 1) + 1;
    saveOwnPlan(next);
    if (!useOwn) patchProgress({ plan_wahl: { ...choice, modus: "eigen" } });
    // Verschobene Tage des flexiblen Plans gehören zum alten Wochenmuster
    if ((!useOwn || opts.muster) && anp.muster) saveAnp({ ...anp, muster: null });
  };
  const restoreTemplate = () => {
    if (anp.muster) saveAnp({ ...anp, muster: null });
    patchProgress({ plan_wahl: { ...choice, modus: "vorlage" } });
  };
  // Andere Vorlage im Setup: gilt sofort als Plan. Ein angepasster Plan bleibt gespeichert (Zurück-Knopf).
  const pickTemplate = (k, v) => patchProgress({ plan_wahl: { ...choice, [k]: v, modus: "vorlage", ...(k === "equipment" ? { ausstattung: null } : {}) } });
  // Tauschen ändert den Plan ab heute, deshalb nicht beim Nachtragen
  // „Wo?“ beim Schmerz: nur Stellen, die die Übung belastet (src/engine/gelenke.js)
  const stellenOf = (ex) => schmerzStellen(bib?.uebungen?.[ex.uebung_id]);
  const sessionProps = (sess, past = false) => ({ l, t, showKg, stellenOf, onChange: (s) => saveSession(s), onFinish: () => finish(sess),
    onReopen: () => saveSession({ ...sess, abgeschlossen: false }, { now: true }), onFeedback: (ex, fb, stelle) => feedback(sess, ex, fb, stelle),
    onSwap: bib && !past ? (ex) => setSwapFor({ ex, datum: today }) : null });

  // Tägliche Flamme: erster Besuch des Tages zündet sie an (src/engine/flamme.js).
  // Gespeichert in user_progress.flamme (sql/06_flamme.sql), lokale Kopie als Rückfall.
  const [flame, setFlame] = useState(null);
  const [flameOpen, setFlameOpen] = useState(false);
  const [ignite, setIgnite] = useState(null);
  const flameDay = useRef(null);
  useEffect(() => {
    if (flameDay.current === today || !ready || !progress) return;
    flameDay.current = today;
    // Nie nur den neueren Stand nehmen: Supabase, lokale Kopie und Spuren (Training, Kopf, Mitteilungen) vereinen.
    const lokal = read(FLAMME_KEY, null);
    const spuren = spurenTage({ progress, sessions, notes, today, lokalerTag: (ts) => isoDay(new Date(ts)) });
    const res = besuch(vereinen([progress.flamme, lokal], spuren), today);
    setFlame(res.flamme);
    try { localStorage.setItem(lk(FLAMME_KEY), JSON.stringify(res.flamme)); } catch { /* egal */ }
    // Immer abgleichen, wenn Supabase etwas anderes hat (z. B. weil ein Speichern vorher scheiterte).
    if (JSON.stringify(normFlamme(progress.flamme)) !== JSON.stringify(res.flamme)) saveFlame(res.flamme);
    if (res.neu) setIgnite(res);
  }, [ready, progress, sessions, notes, today, saveFlame]);
  const flameSt = useMemo(() => (flame ? flammenStatus(flame, today) : null), [flame, today]);
  const flameDays = useMemo(() => new Set(flame?.tage || []), [flame]);
  const closeIgnite = useCallback(() => setIgnite(null), []);

  // Konto (src/Konto.jsx): erreichbar über den Konto-Knopf oben rechts in der Navigation (/plan?ansicht=konto).
  // Name, Motto und Bild in user_progress.konto (sql/13_konto.sql), lokale Kopie als Rückfall. Der neuere Stand gilt.
  const [params, setParams] = useSearchParams();
  const kontoOpen = params.get("ansicht") === "konto";
  const setKontoOpen = useCallback((v) => {
    setParams((p) => { const n = new URLSearchParams(p); if (v) n.set("ansicht", "konto"); else n.delete("ansicht"); return n; });
    window.scrollTo(0, 0);
  }, [setParams]);
  const [kontoLokal, setKontoLokal] = useState(() => read(KONTO_KEY, null));
  const kontoDaten = useMemo(() => {
    const a = progress?.konto, b = kontoLokal;
    if (!a) return b || {};
    if (!b) return a;
    return (a.geaendert || "") >= (b.geaendert || "") ? a : b;
  }, [progress?.konto, kontoLokal]);
  // Liegt im Browser ein neuerer Stand als in Supabase (z. B. weil ein Speichern scheiterte oder die Spalte
  // aus sql/13 fehlte), einmal nachreichen. Sonst fehlen Name, Motto und Bild auf anderen Geräten.
  const kontoSync = useRef(false);
  useEffect(() => {
    if (!ready || !progress || kontoSync.current) return;
    kontoSync.current = true;
    const a = progress.konto, b = kontoLokal;
    if (b && (!a || (b.geaendert || "") > (a.geaendert || ""))) patchProgress({ konto: b });
  }, [ready, progress, kontoLokal, patchProgress]);
  const saveKonto = (k) => {
    const next = { ...kontoDaten, ...k, geaendert: new Date().toISOString() };
    setKontoLokal(next);
    try { localStorage.setItem(lk(KONTO_KEY), JSON.stringify(next)); } catch { /* zu groß oder privat: bleibt in Supabase */ }
    patchProgress({ konto: next });
  };
  // Sprache direkt im Konto umschalten (wie auf der Einstellungsseite: lokal + im Profil)
  const changeLang = (v) => {
    setLang?.(v);
    if (profile?.id) supabase.from("profiles").update({ language: v }).eq("id", profile.id).then(() => {}, () => {});
  };
  const [email, setEmail] = useState("");
  useEffect(() => { supabase.auth.getUser().then(({ data }) => setEmail(data?.user?.email || "")).catch(() => {}); }, []);
  const acc = useMemo(() => kontoStand({ sessions, muster, start, today, withKg: choice.equipment !== "bodyweight",
    flamme: flame || progress?.flamme, progress: progress || {}, modulAnzahl: mods.length }),
  [sessions, muster, start, today, choice.equipment, flame, progress, mods.length]);
  const meName = kontoDaten.name || (email ? email.split("@")[0] : "");
  // Konto-Knopf sitzt oben rechts in der Navigation (src/AppRouter.jsx): Stand dorthin melden
  useEffect(() => {
    if (ready) publishMe({ name: meName, bild: kontoDaten.bild || null, idx: acc.idx, anteil: acc.anteil });
  }, [ready, meName, kontoDaten.bild, acc.idx, acc.anteil]);

  if (!ready) return <div className="mb"><p className="mb-dim">{t.loading}</p></div>;

  const goPlanDay = (i) => { setTab("plan"); setOpenId(null); setPlanSel(i); };
  const labelOf = (list, v) => (list.find(([k]) => k === v) || [])[1] || "";
  const choiceText = t.planFrom(labelOf(t.equipment, choice.equipment), labelOf(t.levels, choice.level), choice.tage);
  const todayStarted = !!todaySess && (todaySess.abgeschlossen || countDone(todaySess) > 0);
  const doneDays = new Set(muster.map((_, i) => i).filter((i) => doneSet.has(addDays(wkStart, i))));
  // Innerhalb einer Woche Wochentag, sonst Datum
  const dayName = (iso) => (Math.abs(diffDays(today, iso)) < 7 ? t.weekdays[weekdayIdx(iso)] : dateTxt(iso, l));
  const unitName = (v) => tx(plan?.trainingstage?.[v]?.anzeige, l);
  // Nachtragen: Tage nach der letzten erledigten Einheit, solange heute noch nichts begonnen ist
  const gap = folge && !todayStarted ? gapDays({ letzte: folge.letzte, start: blockStart, today }) : [];
  const pastSel = pastDay && gap.includes(pastDay) ? pastDay : null;
  const pastExisting = pastSel ? sessOn(pastSel) : null;
  const pastVorlage = pastExisting?.vorlage || folge?.vorlage;
  const pastTag = pastSel ? dayOn(pastVorlage, pastSel) : null;
  const pastSess = pastTag ? pastExisting || emptySession(pastSel, pastVorlage, pastTag, plan?.plan_id) : null;
  const logPastLink = gap.length > 0 ? (
    <span className="mb-logpast"> {t.logPastAsk}{" "}
      <button type="button" className="mb-link" onClick={() => { setPastOpen(true); setPastDay(gap.find((d) => isPlanned(cycle, d)) || gap[0]); }}>{t.logPast}</button>
    </span>
  ) : null;
  const shiftedWeek = weekAhead.some((x) => x.verschoben)
    ? [...weekAhead.map((x) => ({ wd: weekdayIdx(x.datum), anzeige: plan.trainingstage[x.vorlage]?.anzeige, verschoben: x.verschoben })),
      ...(afterWeek?.verschoben ? [{ wd: weekdayIdx(afterWeek.datum), anzeige: plan.trainingstage[afterWeek.vorlage]?.anzeige, verschoben: true, naechste: true }] : [])]
    : null;

  // Admin-Werkzeuge stehen im Konto, nicht mehr im Plan-Fenster
  const adminTools = profile?.is_admin ? (
    <>
                <details className="mb-admin">
                  <summary>{t.engine}</summary>
                  <div className="mb-engine">
                    <p className="mb-dim mb-small">{t.lastRun(progress?.letzter_lauf || "–")}</p>
                    {Object.keys(progress?.regel_log || {}).length === 0 ? <p className="mb-dim mb-small">{t.engineNone}</p> : (
                      <ul>
                        {Object.entries(progress.regel_log).sort((a, b) => (a[1].datum < b[1].datum ? 1 : -1)).map(([id, v]) => {
                          const r = rules.regeln.find((x) => x.regel_id === id);
                          return <li key={id}>{tx(r?.name, l) || t.engineUnnamed} · <span className="mb-dim">{new Date(v.datum + "T00:00:00").toLocaleDateString(l === "de" ? "de-DE" : "en-GB")}</span></li>;
                        })}
                      </ul>
                    )}
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => runEngine(pendingTriggers({ today, start, letzterLauf: progress?.letzter_lauf }), engineCtx)}>{t.engineRun}</button>
                  </div>
                </details>
                <MailTest lang={l} />
                <details className="mb-admin">
                  <summary>{t.admin}</summary>
                  <div style={{ marginTop: 16 }}><AdminContent lang={lang} /></div>
                </details>
    </>
  ) : null;

  const setupSheet = (
        <Sheet label={t.setupTitle} closeLabel={t.close} onClose={() => setSetupOpen(false)}>
          <div className="mb-setup">
            <section>
              <div className="mb-label">{t.where_}</div>
              <Segmented options={t.equipment} value={choice.equipment} onChange={(v) => pickTemplate("equipment", v)} />
              <div className="mb-label">{t.levelLabel}</div>
              <Segmented options={t.levels} value={choice.level} onChange={(v) => pickTemplate("level", v)} />
              <div className="mb-label">{t.daysLabel}</div>
              <Segmented options={[3, 4, 5, 6, 7].map((n) => [n, String(n)])} value={choice.tage} onChange={(v) => pickTemplate("tage", v)} />
              <p className="mb-dim mb-small">{useOwn ? t.ownNote : profile?.is_admin ? t.chooseHint : ""}</p>
              {!useOwn && ownPlan && (
                <button type="button" className="btn btn-outline btn-sm" onClick={() => patchProgress({ plan_wahl: { ...choice, modus: "eigen" } })}>
                  <Icon name="zurueck" size={15} /> {t.backToOwn}
                </button>
              )}
            </section>
            <section><EquipmentPicker bib={bib} profil={profil} value={ausstattung} l={l} onChange={(v) => setChoiceKey("ausstattung", v)} /></section>
          </div>
        </Sheet>
  );

  if (kontoOpen) {
    return (
      <div className="mb">
        <Konto lang={l} acc={acc} daten={kontoDaten} email={email} tier={tier} start={start} today={today}
          onSave={saveKonto} onBack={() => setKontoOpen(false)} onLang={changeLang}
          mail={!!progress?.mail_woechentlich} onMail={(v) => patchProgress({ mail_woechentlich: v })}
          onRestart={() => patchProgress({ start_datum: today })} admin={adminTools} />
      </div>
    );
  }

  return (
    <div className="mb">
      <header className="mb-top">
        <div>
          <div className="mb-label">{t.day(dayNr)} · {t.weekHint(blockWeek)}</div>
          <h1 className="mb-h1">{t.greet(new Date().getHours())}.</h1>
          {plan && <p className="mb-dim">{tx(plan.anzeige?.titel, l)}</p>}
        </div>
        <div className="mb-top-right">
          <div className="mb-top-actions">
            {flameSt && <FlameChip st={flameSt} l={l} open={flameOpen} onClick={() => { setFlameOpen((v) => !v); setInbox(false); }} />}
            <button type="button" className={`mb-bell${unread ? " has-unread" : ""}`} aria-expanded={inbox}
              onClick={() => { setInbox((v) => !v); setFlameOpen(false); if (!inbox) markNotesRead(); }}>
              <Icon name="glocke" size={16} /><span className="mb-bell-txt">{t.inbox}</span>{unread > 0 && <span className="mb-count">{unread}</span>}
            </button>
          </div>
          {/* Kreis = Training (grün erledigt, gepunktet verpasst, gestrichelt Ruhetag), kleine Flamme = an dem Tag da gewesen.
              Antippen öffnet den Tag im Plan-Reiter. */}
          <div className="mb-weekstrip">
            {t.short.map((d, i) => {
              const w = muster[i];
              const iso = addDays(wkStart, i);
              const state = !w ? "" : doneSet.has(iso) ? "done" : !dayOn(w.vorlage, iso) ? "rest" : i < todayIdx ? "missed" : "open";
              const cls = { rest: "is-rest", done: "is-past", missed: "is-missed" }[state] || "";
              const lit = flameDays.has(iso);
              const label = `${t.weekdays[i]}: ${[state && t.dayState[state], lit && t.dayState.flame].filter(Boolean).join(" · ")}`;
              return (
                <button type="button" key={d} className={`mb-wd ${cls}${i === todayIdx ? " is-today" : ""}${lit ? " is-lit" : ""}`} title={label} aria-label={label} onClick={() => goPlanDay(i)}>
                  <span aria-hidden="true">{d}</span><i aria-hidden="true">{lit && <FlameIcon an stufe={1} size={13} />}</i>
                </button>
              );
            })}
          </div>
          <div className="mb-wd-legend" aria-hidden="true">
            <span><i className="mb-wd-leg-train" />{t.legTrain}</span>
            <span><FlameIcon an stufe={1} size={11} />{t.legFlame}</span>
          </div>
        </div>
      </header>

      {flameOpen && flameSt && <FlamePanel st={flameSt} l={l} onClose={() => setFlameOpen(false)} />}
      {ignite && <IgniteToast ev={ignite} l={l} onClose={closeIgnite} />}
      {inbox && <Inbox notes={notes} l={l} t={t} onClose={() => setInbox(false)} onModule={openModule} />}

      <nav className="mb-tabs" aria-label="Mein Bereich">
        {t.tabs.map(([id, label]) => (
          <button key={id} type="button" className={tab === id ? "is-on" : ""} aria-pressed={tab === id} data-tab={id}
            onClick={() => { setTab(id); setOpenId(null); if (id === "plan" && tab !== "plan") setPlanSel(todayIdx); }}>
            <Icon name={TAB_ICON[id]} size={16} /><span className="mb-tab-txt">{label}</span>
          </button>
        ))}
      </nav>

      {state === "loading" && tab !== "kopf" && tab !== "kalorien" && <p className="mb-dim">{t.loading}</p>}
      {state === "missing" && tab !== "kopf" && tab !== "kalorien" && <p className="mb-dim">{t.noPlan}</p>}

      {state === "ok" && tab === "heute" && (
        <div className="mb-grid">
          <section>
            {weekMod?.hinweis && tx(weekMod.hinweis, l) && <p className="mb-weeknote"><Md inline text={tx(weekMod.hinweis, l)} /></p>}
            <PlanCard anp={anp} volumen={todayTag?.volumen || []} pausiert={todayTag?.pausiert || []} sessions={sessions} today={today} l={l} onAnswer={answer} />
            {todayTag ? (
              <TodayWorkout tag={todayTag} sess={todaySess} sessions={sessions} l={l} t={t} showKg={showKg}
                note={overdue && todaySess.vorlage === folge.vorlage && !todaySess.abgeschlossen ? t.openSince(dayName(folge.seit)) : null} noteAction={logPastLink}
                onStart={startWorkout} onResume={() => setWorkoutOpen(true)}
                onReopen={() => { saveSession({ ...todaySess, abgeschlossen: false, beendet: null }, { now: true }); setWorkoutOpen(true); }} />
            ) : (
              <div className="mb-card">
                <span className="mb-label"><Icon name="mond" size={14} className="mb-rest-ic" />{t.today}</span>
                <h2 className="mb-session-title">{t.restTitle}</h2>
                <p className="mb-dim">{t.restText}</p>
                {overdue ? (
                  <>
                    <div className="mb-shift"><Icon name="verlauf" size={14} /><span>{t.restOpen(unitName(folge.vorlage), dayName(folge.seit), nextEntry ? dayName(nextEntry.datum) : null)}{logPastLink}</span></div>
                    <button type="button" className="btn btn-outline btn-sm mb-finish" onClick={() => setRestTrain(true)}>{t.doToday}</button>
                  </>
                ) : nextEntry && <p className="mb-small" style={{ marginTop: 12 }}>{t.nextUp}: <b>{t.nextOn(tx(nextEntry.anzeige, l), dayName(nextEntry.datum))}</b></p>}
              </div>
            )}

          </section>
          <aside>
            <MindTask challenge={docs.challenge_40_tage} dayNr={dayNr} l={l} t={t} done={mentalDone} onToggle={toggleMental} />
          </aside>
        </div>
      )}

      {state === "ok" && tab === "plan" && (
        <PlanTab plan={plan} isOwn={useOwn} choiceText={choiceText} bib={bib} profil={profil} ausstattung={ausstattung} l={l}
          todayIdx={todayIdx} sel={planSel} onSel={(i, o) => { setPlanSel(i); if (!o?.quiet && window.innerWidth < 900) requestAnimationFrame(() => document.getElementById("pt-detail")?.scrollIntoView({ behavior: "smooth", block: "start" })); }}
          doneDays={doneDays} runningId={todayStarted ? todaySess.vorlage : null} shiftedWeek={shiftedWeek} anp={anp}
          db={db} datum={todayStarted ? addDays(today, 1) : today}
          onEdit={editPlan} onRestore={restoreTemplate} onSetup={() => setSetupOpen(true)} onResetAnp={() => saveAnp(normAnp(null))} />
      )}

      {state === "ok" && tab === "fortschritt" && (
        <Progress lang={l} sessions={sessions} muster={muster} start={start} today={today} showKg={showKg}
          abzeichen={acc.abzeichen} onKonto={() => { setKontoOpen(true); setInbox(false); setFlameOpen(false); }} />
      )}

      {tab === "kopf" && (
        <div className="mb-kopf">
          {currentMod && tier >= 2
            ? <ModuleReader mod={currentMod} l={l} t={t} tier={tier} onBack={() => setOpenId(null)} />
            : <Modules status={status} tierOk={tier >= 2} l={l} t={t} onOpen={openModule} />}
        </div>
      )}

      {tab === "kalorien" && (
        <Kalorien lang={l} planTage={muster ? muster.filter((w) => isTrainingTpl(w?.vorlage)).length || null : null}
          gespeichert={progress?.kalorien || null} onSave={(k) => patchProgress({ kalorien: k })} />
      )}

      {setupOpen && setupSheet}

      {pastOpen && folge && (
        <Sheet label={t.logPastTitle} closeLabel={t.close} onClose={() => { setPastOpen(false); setPastDay(null); }} wide>
          <div className="mb-past">
            <p className="mb-dim mb-small">{t.logPastHint}</p>
            <div className="mb-pastdays" role="group" aria-label={t.logPastTitle}>
              {gap.map((d) => {
                const ex = sessOn(d);
                const st = ex && countDone(ex) > 0 ? "angefangen" : isPlanned(cycle, d) ? "geplant" : "ruhe";
                return (
                  <button key={d} type="button" className={`mb-pastday${pastSel === d ? " is-on" : ""}`} aria-pressed={pastSel === d} onClick={() => setPastDay(d)}>
                    <b>{t.weekdays[weekdayIdx(d)]}</b><span>{dateTxt(d, l)} · {t.pastState[st]}</span>
                  </button>
                );
              })}
            </div>
            {pastSess && <Session key={pastSel} tag={pastTag} sess={pastSess} label={t.pastLabel(`${t.weekdays[weekdayIdx(pastSel)]} ${dateTxt(pastSel, l)}`)} {...sessionProps(pastSess, true)} />}
          </div>
        </Sheet>
      )}

      {workoutOpen && todayTag && todaySess && (
        <Workout tag={todayTag} sess={todaySess} sessions={sessions} l={l} showKg={showKg} stellenOf={stellenOf}
          onChange={(x) => saveSession(x)} onFinish={(x) => finish(x)} onDiscard={discardWorkout}
          onClose={() => setWorkoutOpen(false)} onFeedback={(ex, fb, stelle) => feedback(todaySess, ex, fb, stelle)}
          onSwap={bib ? (ex) => setSwapFor({ ex, datum: today }) : null} />
      )}

      {swapFor && bib && (
        <SwapSheet bib={bib} ex={swapFor.ex} original={swapFor.ex.getauscht ? swapFor.ex.basis : null}
          profil={profil} ausstattung={ausstattung} l={l} sofort={swapInfo?.sofort}
          onPick={doSwap} onClose={() => setSwapFor(null)} />
      )}
    </div>
  );
}
