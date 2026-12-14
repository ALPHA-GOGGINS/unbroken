import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "./supabase";
import { tx } from "./tx";
import AdminContent from "./AdminContent";
import Progress from "./Progress";
import { useProgress } from "./useProgress";
import { isoDay, addDays, weekdayIdx, weekStart, dayNrOf } from "./engine/dates.js";
import { moduleStatus, weeklySuggestion } from "./engine/mental.js";
import { pendingTriggers } from "./engine/run.js";
import { GRUND, SCHMERZ_TEXT } from "./engine/effects.js";
import { normAnp, effectiveDay, effectiveMuster, effectiveIndex, answerProposal } from "./engine/plan.js";
import { PlanCard, ExerciseChanges, PlanHistory } from "./PlanAnpassungen";
import { Icon } from "./Icons";
import { FlameChip, FlamePanel, IgniteToast } from "./Flamme";
import { besuch, neuere, flammenStatus } from "./engine/flamme.js";

// "Mein Bereich" im Mattschwarz-Design. Liest Plan und Inhalte aus Supabase (Content-Paket v4).
// Fortschritt, Einheiten und Mitteilungen liegen in Supabase (sql/04_mental_engine.sql).
// Die Regel-Engine (src/engine) schaltet Mental-Module frei und schreibt Mitteilungen.

const EQUIPMENT_FROM_PROFILE = { gym: "gym", home_gym: "homegym", bodyweight: "bodyweight" };
const LEVEL_FROM_PROFILE = { beginner: "anfaenger", intermediate: "fortgeschritten", experienced: "fortgeschritten" };

const PLAN_KEY = "ub_plan_wahl";
const FLAMME_KEY = "ub_flamme";
const TAB_ICON = { heute: "heute", woche: "woche", fortschritt: "fortschritt", kopf: "kopf", plan: "plan" };

const T = {
  de: {
    tabs: [["heute", "Heute"], ["woche", "Woche"], ["fortschritt", "Fortschritt"], ["kopf", "Kopf"], ["plan", "Plan"]],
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
    week: "DEINE WOCHE",
    weekNote: "Tipp einen Tag an, um die Einheit zu sehen.",
    weekdays: ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"],
    short: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"],
    task: "AUFGABE FÜR DEN KOPF",
    challenge: (n) => `40 Days Unbroken · Tag ${n} von 40`,
    milestone: "MEILENSTEIN",
    modules: "MENTAL-MODULE",
    unlocked: (a, b) => `${a} von ${b} freigeschaltet · alle 3 Tage ein neues`,
    locked: (n) => `ab Tag ${n}`,
    read: (n) => `${n} Min lesen`,
    back: "Zurück",
    planTitle: "DEIN PLAN",
    block: (w, d) => `${w}-Wochen-Block · Entlastung in Woche ${d}`,
    weekHint: (w) => `Woche ${w}`,
    choose: "PLAN WÄHLEN",
    chooseHint: "Kommt aus deinem Onboarding. Als Admin kannst du hier jede Kombination testen.",
    equipment: [["gym", "Gym"], ["homegym", "Home-Gym"], ["bodyweight", "Körpergewicht"]],
    levels: [["anfaenger", "Anfänger"], ["fortgeschritten", "Fortgeschritten"]],
    daysPerWeek: "Tage pro Woche",
    startDate: "STARTDATUM",
    startHint: "Ab hier zählen Tag, Challenge und Mental-Module.",
    restart: "Heute neu starten",
    admin: "Inhalte prüfen (nur Admin)",
    loading: "Lädt …",
    noPlan: "Für diese Kombination gibt es keinen Plan.",
    reps: "Wdh.", kg: "kg", set: (n) => `Satz ${n}`,
    howWas: "Wie war die Übung?",
    fb: [["zu_leicht", "Zu leicht"], ["passt", "Passt"], ["zu_schwer", "Zu schwer"], ["schmerz", "Schmerz"]],
    where: "Wo tut es weh?",
    areas: [["schulter", "Schulter"], ["ellbogen", "Ellbogen"], ["handgelenk", "Handgelenk"], ["unterer_ruecken", "Unterer Rücken"], ["knie", "Knie"], ["huefte", "Hüfte"], ["sonstiges", "Sonstiges"]],
    finish: "Einheit abschließen",
    finishPartial: (a, b) => `Mit ${a} von ${b} Sätzen abschließen`,
    finishedDone: "Abgeschlossen. Stark.",
    reopen: "Wieder öffnen",
    previewOnly: "Vorschau. Abhaken geht am jeweiligen Tag.",
    taskDone: "Erledigt",
    taskOpen: "Als erledigt markieren",
    suggestion: "DIESE WOCHE FÜR DICH",
    allRead: "Du hast alles gelesen, was bisher offen ist.",
    unlockedNew: (a, b) => `${a} von ${b} offen · alle 3 Tage ein neues, manche früher, wenn sie gerade passen`,
    reason: { sicherheit: "Immer offen", start: "Ab Tag 1", zeitplan: (n) => `Seit Tag ${n}`, ereignis: "Früher freigeschaltet" },
    isNew: "Neu",
    readMark: "Gelesen",
    tierLock: "Die Mental-Module gibt es ab Operator. Der Text zu Schmerz ist für alle offen, weil er um Sicherheit geht.",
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
    lastRun: (d) => `Letzter Lauf: ${d}`,
  },
  en: {
    tabs: [["heute", "Today"], ["woche", "Week"], ["fortschritt", "Progress"], ["kopf", "Mind"], ["plan", "Plan"]],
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
    week: "YOUR WEEK",
    weekNote: "Tap a day to see its session.",
    weekdays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    short: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
    task: "TASK FOR YOUR MIND",
    challenge: (n) => `40 Days Unbroken · day ${n} of 40`,
    milestone: "MILESTONE",
    modules: "MENTAL MODULES",
    unlocked: (a, b) => `${a} of ${b} unlocked · a new one every 3 days`,
    locked: (n) => `from day ${n}`,
    read: (n) => `${n} min read`,
    back: "Back",
    planTitle: "YOUR PLAN",
    block: (w, d) => `${w}-week block · deload in week ${d}`,
    weekHint: (w) => `Week ${w}`,
    choose: "CHOOSE PLAN",
    chooseHint: "Comes from your onboarding. As admin you can test any combination here.",
    equipment: [["gym", "Gym"], ["homegym", "Home gym"], ["bodyweight", "Bodyweight"]],
    levels: [["anfaenger", "Beginner"], ["fortgeschritten", "Advanced"]],
    daysPerWeek: "Days per week",
    startDate: "START DATE",
    startHint: "Day count, challenge and mental modules count from here.",
    restart: "Restart today",
    admin: "Check content (admin only)",
    loading: "Loading …",
    noPlan: "There is no plan for this combination.",
    reps: "reps", kg: "kg", set: (n) => `Set ${n}`,
    howWas: "How did it feel?",
    fb: [["zu_leicht", "Too easy"], ["passt", "Right"], ["zu_schwer", "Too hard"], ["schmerz", "Pain"]],
    where: "Where does it hurt?",
    areas: [["schulter", "Shoulder"], ["ellbogen", "Elbow"], ["handgelenk", "Wrist"], ["unterer_ruecken", "Lower back"], ["knie", "Knee"], ["huefte", "Hip"], ["sonstiges", "Other"]],
    finish: "Finish session",
    finishPartial: (a, b) => `Finish with ${a} of ${b} sets`,
    finishedDone: "Finished. Strong.",
    reopen: "Reopen",
    previewOnly: "Preview. You can tick sets on the day itself.",
    taskDone: "Done",
    taskOpen: "Mark as done",
    suggestion: "THIS WEEK FOR YOU",
    allRead: "You've read everything that's open so far.",
    unlockedNew: (a, b) => `${a} of ${b} open · a new one every 3 days, some earlier when they fit`,
    reason: { sicherheit: "Always open", start: "From day 1", zeitplan: (n) => `Since day ${n}`, ereignis: "Unlocked early" },
    isNew: "New",
    readMark: "Read",
    tierLock: "Mental modules are part of Operator. The text about pain is open to everyone because it's about safety.",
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
    lastRun: (d) => `Last run: ${d}`,
  },
};

const read = (k, fallback) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; } catch { return fallback; } };

const sessionTier = (profile) => profile?.tier || (profile?.is_admin ? 3 : 0);

function emptySession(datum, vorlage, tag, planId) {
  return {
    datum, vorlage, plan_id: planId || null, abgeschlossen: false,
    saetze_geplant: tag.uebungen.reduce((a, e) => a + (e.saetze || 1), 0), saetze_erledigt: 0,
    uebungen: tag.uebungen.map((e) => ({ nr: e.nr, slot: e.slot, uebung_id: e.uebung_id, basis: e.basis || e.uebung_id, rolle: e.rolle, wdh: e.wdh, saetze: Array.from({ length: e.saetze || 1 }, () => ({ done: false })), feedback: null, stelle: null })),
  };
}
const countDone = (sess) => sess.uebungen.reduce((a, u) => a + u.saetze.filter((x) => x?.done).length, 0);

// ---------- Übung: Sätze, Wiederholungen, Gewicht, Feedback ----------
function Exercise({ ex, log, l, t, readOnly, showKg, onSet, onFeedback, onOpenModule }) {
  const [open, setOpen] = useState(false);
  const [askArea, setAskArea] = useState(false);
  const a = ex.anzeige || {};
  const sets = log?.saetze || Array.from({ length: ex.saetze || 1 }, () => ({ done: false }));
  const count = sets.filter((x) => x?.done).length;
  const complete = count === sets.length;
  const pain = log?.feedback === "schmerz";
  return (
    <li className={`mb-ex${complete ? " is-done" : ""}`}>
      <button type="button" className="mb-ex-head" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="mb-ex-name">{tx(a.uebung, l)}</span>
        <span className="mb-ex-sets">{tx(a.saetze_wdh, l)}{a.stufe ? ` · ${tx(a.stufe, l)}` : ""}</span>
        <span className="mb-ex-chev" aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      <ExerciseChanges ex={ex} l={l} />
      <div className="mb-ex-row">
        <div className="mb-setchips" role="group" aria-label={t.setsDone(count, sets.length)}>
          {sets.map((st, i) => (
            <button key={i} type="button" disabled={readOnly} className={`mb-chip${st?.done ? " is-on" : ""}`} aria-pressed={!!st?.done} onClick={() => onSet(i, { done: !st?.done })}>
              {st?.done && st.wdh ? st.wdh : i + 1}
            </button>
          ))}
        </div>
        <span className="mb-ex-rest">{t.rest_} {tx(ex.pause?.anzeige, l)}</span>
      </div>
      {pain && (
        <div className="mb-safety" role="status">
          <b>{tx(SCHMERZ_TEXT.titel, l)}.</b> {tx(SCHMERZ_TEXT.text, l)}{" "}
          <button type="button" className="mb-link" onClick={() => onOpenModule("M13")}>{t.toModule}</button>
        </div>
      )}
      {open && (
        <div className="mb-ex-more">
          {!readOnly && (
            <div className="mb-setlog">
              {sets.map((st, i) => (
                <div key={i} className="mb-setrow">
                  <span className="mb-dim mb-small">{t.set(i + 1)}</span>
                  <label><input type="number" inputMode="numeric" min="0" value={st?.wdh ?? ""} placeholder="–"
                    onChange={(e) => onSet(i, { wdh: e.target.value === "" ? null : Number(e.target.value), done: e.target.value !== "" || !!st?.done })} /> {t.reps}</label>
                  {showKg && (
                    <label><input type="number" inputMode="decimal" min="0" step="0.5" value={st?.kg ?? ""} placeholder={ex.ziel_kg ? String(ex.ziel_kg) : "–"}
                      onChange={(e) => onSet(i, { kg: e.target.value === "" ? null : Number(e.target.value) })} /> {t.kg}</label>
                  )}
                </div>
              ))}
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
                    {t.areas.map(([id, label]) => (
                      <button key={id} type="button" className={`mb-pill${log?.stelle === id ? " is-on" : ""}`} onClick={() => { setAskArea(false); onFeedback("schmerz", id); }}>{label}</button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
          {ex.hinweis && <p>{tx(ex.hinweis, l)}</p>}
          {ex.technik && <p><b>{t.technique}:</b> {tx(ex.technik, l)}</p>}
          {a.muskeln && <p className="mb-dim"><b>{t.muscles}:</b> {tx(a.muskeln, l)}</p>}
          {ex.stufen?.length > 0 && (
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

function Session({ tag, sess, l, t, label, readOnly, showKg, onChange, onFinish, onReopen, onFeedback, onOpenModule }) {
  const total = sess.saetze_geplant;
  const count = countDone(sess);
  const setPatch = (nr, i, patch) => {
    const uebungen = sess.uebungen.map((u) => (u.nr !== nr ? u : { ...u, saetze: u.saetze.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
    const next = { ...sess, uebungen };
    onChange({ ...next, saetze_erledigt: countDone(next) });
  };
  return (
    <>
      <div className="mb-card">
        <div className="mb-card-top">
          <span className="mb-label">{label ? label : <><span className="mb-live" />{t.today}</>}</span>
          <span className="mb-dim mb-small">{t.setsDone(count, total)}</span>
        </div>
        <h2 className="mb-session-title">{tx(tag.anzeige, l)}</h2>
        <div className="mb-dim mb-small">{t.meta(tag.uebungen.length, tag.dauer_min_geschaetzt)}</div>
        <div className="mb-bar"><span style={{ width: `${(count / total) * 100}%` }} /></div>
        {readOnly && <p className="mb-dim mb-small" style={{ marginTop: 12 }}>{t.previewOnly}</p>}
        {!readOnly && (sess.abgeschlossen ? (
          <div className="mb-finished">
            <span><Icon name="haken" size={16} /> {t.finishedDone}</span>
            <button type="button" className="mb-link" onClick={onReopen}>{t.reopen}</button>
          </div>
        ) : count > 0 && (
          <button type="button" className={`btn ${count === total ? "btn-primary" : "btn-outline"} btn-sm mb-finish`} onClick={onFinish}>
            {count === total ? t.finish : t.finishPartial(count, total)}
          </button>
        ))}
      </div>
      <ul className="mb-exlist">
        {tag.uebungen.map((ex) => (
          <Exercise key={ex.nr} ex={ex} log={sess.uebungen.find((u) => u.nr === ex.nr)} l={l} t={t} readOnly={readOnly || sess.abgeschlossen} showKg={showKg}
            onSet={(i, patch) => setPatch(ex.nr, i, patch)} onFeedback={(fb, stelle) => onFeedback(ex, fb, stelle)} onOpenModule={onOpenModule} />
        ))}
      </ul>
    </>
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
      <p className="mb-task-text">{tx(day.mental_aufgabe?.text, l)}</p>
      <div className="mb-task-foot">
        <span className="mb-dim mb-small">{t.challenge(cDay)}</span>
        {onToggle && (
          <button type="button" className={`mb-pill${done ? " is-on" : ""}`} aria-pressed={!!done} onClick={onToggle}>{done ? `✓ ${t.taskDone}` : t.taskOpen}</button>
        )}
      </div>
      {day.meilenstein && (
        <div className="mb-milestone">
          <div className="mb-label"><Icon name="pokal" size={14} />{t.milestone}</div>
          <p>{tx(day.meilenstein.standard, l)}</p>
        </div>
      )}
    </div>
  );
}

function ModuleReader({ mod, l, t, onBack }) {
  return (
    <article className="mb-article">
      <button type="button" className="mb-link" onClick={onBack}>← {t.back}</button>
      <h2 className="mb-article-title">{tx(mod.anzeige?.titel, l)}</h2>
      <p className="mb-dim">{tx(mod.anzeige?.untertitel, l)} · {t.read(tx(mod.lesezeit_min, l))}</p>
      <div className="mb-article-body">
        {tx(mod.text, l).split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}
      </div>
    </article>
  );
}

function reasonLabel(s, t, l) {
  if (s.grund === "ereignis") return `${t.reason.ereignis} · ${tx(GRUND[s.kategorie], l)}`;
  if (s.grund === "zeitplan") return t.reason.zeitplan(s.tag);
  return t.reason[s.grund] || "";
}

function Modules({ status, tierOk, l, t, onOpen }) {
  if (!status.length) return null;
  const visible = tierOk ? status : status.filter((s) => s.grund === "sicherheit");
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
            <p>{tx(n.text, l)}</p>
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
export default function MeinBereich({ lang, profile }) {
  const l = lang === "de" ? "de" : "en";
  const t = T[l];
  const today = isoDay();
  const tier = sessionTier(profile);
  const { ready, progress, sessions, notes, rules, patchProgress, saveSession, saveAnp, runEngine, markNotesRead } = useProgress(profile?.id);
  const start = progress?.start_datum || today;
  const dayNr = dayNrOf(start, today);

  const fallbackChoice = {
    equipment: EQUIPMENT_FROM_PROFILE[profile?.equipment] || "gym",
    level: LEVEL_FROM_PROFILE[profile?.training_level] || "anfaenger",
    tage: Math.min(7, Math.max(3, Number(profile?.days_per_week) || 4)),
  };
  const choice = progress?.plan_wahl || read(PLAN_KEY, null) || fallbackChoice;
  const setChoiceKey = (k, v) => patchProgress({ plan_wahl: { ...choice, [k]: v } });

  const [plan, setPlan] = useState(null);
  const [docs, setDocs] = useState({});
  const [state, setState] = useState("loading");
  const [tab, setTab] = useState("heute");
  const [openId, setOpenId] = useState(null);
  const [inbox, setInbox] = useState(false);
  const todayIdx = weekdayIdx(today);
  const [weekSel, setWeekSel] = useState(todayIdx);
  const choiceKey = `${choice.equipment}_${choice.level}_${choice.tage}`;

  useEffect(() => {
    let off = false;
    setState("loading");
    const [equipment, level, tage] = choiceKey.split("_");
    supabase.from("training_plans").select("daten")
      .eq("equipment", equipment).eq("level", level).eq("tage", Number(tage)).maybeSingle()
      .then(({ data, error }) => {
        if (off) return;
        if (error || !data) { setPlan(null); setState("missing"); } else { setPlan(data.daten); setState("ok"); }
      });
    return () => { off = true; };
  }, [choiceKey]);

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
    planCtx: plan ? { plan, level: choice.level, tage: choice.tage, blockStart } : null,
  }), [muster, choice.equipment, choice.level, choice.tage, blockWeek, deload, tier, profile?.tone, mods, exIndex, plan, blockStart]);
  const dayOn = (vorlage, datum) => (vorlage && plan?.trainingstage?.[vorlage] ? effectiveDay(plan.trainingstage[vorlage], anp, { datum, db, sessions }) : null);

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

  const todayEntry = muster[todayIdx];
  const todayTag = dayOn(todayEntry?.vorlage, today);
  const todaySess = todayTag
    ? sessions.find((s) => s.datum === today && s.vorlage === todayEntry.vorlage) || emptySession(today, todayEntry.vorlage, todayTag, plan?.plan_id)
    : null;
  const nextEntry = muster.slice(todayIdx + 1).concat(muster.slice(0, todayIdx)).find((w) => w.vorlage);
  const weekMod = plan?.block?.wochen_modifikatoren?.find((w) => w.woche === blockWeek);
  const selEntry = muster[weekSel];
  const selTag = dayOn(selEntry?.vorlage, addDays(weekStart(today), weekSel));
  const disclaimer = docs.ui_labels?.disclaimer;
  const showKg = choice.equipment !== "bodyweight";
  const doneSet = useMemo(() => new Set(sessions.filter((s) => s.abgeschlossen).map((s) => s.datum)), [sessions]);
  const wkStart = weekStart(today);
  const mentalDone = (progress?.mental_erledigt || []).includes(today);
  const unread = notes.filter((n) => !n.gelesen_at).length;
  const currentMod = openId ? mods.find((m) => m.modul_id === openId) : null;

  const finish = async () => {
    const s = { ...todaySess, abgeschlossen: true };
    await saveSession(s, { now: true });
    runEngine([
      { typ: "einheit_abgeschlossen", key: `${today}_${s.vorlage}`, datum: today, session: s },
      { typ: "tag_abgeschlossen", key: today },
    ], engineCtx);
  };
  const feedback = async (ex, fb, stelle) => {
    const s = { ...todaySess, uebungen: todaySess.uebungen.map((u) => (u.nr === ex.nr ? { ...u, feedback: fb, stelle } : u)) };
    await saveSession(s, { now: true });
    if (fb !== "passt") runEngine([{ typ: "feedback_uebung", key: `${today}_${s.vorlage}_${ex.nr}_${fb}_${stelle || ""}`, feedback: fb, stelle,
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
  const sessionProps = { l, t, showKg, onChange: (s) => saveSession(s), onFinish: finish, onReopen: () => saveSession({ ...todaySess, abgeschlossen: false }, { now: true }), onFeedback: feedback, onOpenModule: openModule };

  // Tägliche Flamme: erster Besuch des Tages zündet sie an (src/engine/flamme.js).
  // Gespeichert in user_progress.flamme (sql/06_flamme.sql), lokale Kopie als Rückfall.
  const [flame, setFlame] = useState(null);
  const [flameOpen, setFlameOpen] = useState(false);
  const [ignite, setIgnite] = useState(null);
  const flameRan = useRef(false);
  useEffect(() => {
    if (flameRan.current || !ready || !progress) return;
    flameRan.current = true;
    const res = besuch(neuere(progress.flamme, read(FLAMME_KEY, null)), today);
    setFlame(res.flamme);
    try { localStorage.setItem(FLAMME_KEY, JSON.stringify(res.flamme)); } catch { /* egal */ }
    if (res.neu) { patchProgress({ flamme: res.flamme }); setIgnite(res); }
  }, [ready, progress, today, patchProgress]);
  const flameSt = useMemo(() => (flame ? flammenStatus(flame, today) : null), [flame, today]);
  const closeIgnite = useCallback(() => setIgnite(null), []);

  if (!ready) return <div className="mb"><p className="mb-dim">{t.loading}</p></div>;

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
              <Icon name="glocke" size={16} />{t.inbox}{unread > 0 && <span className="mb-count">{unread}</span>}
            </button>
          </div>
          <div className="mb-weekstrip" aria-hidden="true">
            {t.short.map((d, i) => {
              const w = muster[i];
              const iso = addDays(wkStart, i);
              const cls = !w ? "" : w.typ === "ruhe" ? "is-rest" : doneSet.has(iso) ? "is-past" : i < todayIdx ? "is-missed" : "";
              return (
                <div key={d} className={`mb-wd ${cls}${i === todayIdx ? " is-today" : ""}`}>
                  <span>{d}</span><i />
                </div>
              );
            })}
          </div>
        </div>
      </header>

      {flameOpen && flameSt && <FlamePanel st={flameSt} l={l} onClose={() => setFlameOpen(false)} />}
      {ignite && <IgniteToast ev={ignite} l={l} onClose={closeIgnite} />}
      {inbox && <Inbox notes={notes} l={l} t={t} onClose={() => setInbox(false)} onModule={openModule} />}

      <nav className="mb-tabs" aria-label="Mein Bereich">
        {t.tabs.map(([id, label]) => (
          <button key={id} type="button" className={tab === id ? "is-on" : ""} aria-pressed={tab === id} data-tab={id} onClick={() => { setTab(id); setOpenId(null); }}><Icon name={TAB_ICON[id]} size={16} /><span className="mb-tab-txt">{label}</span></button>
        ))}
      </nav>

      {state === "loading" && <p className="mb-dim">{t.loading}</p>}
      {state === "missing" && tab !== "plan" && tab !== "kopf" && <p className="mb-dim">{t.noPlan}</p>}

      {state === "ok" && tab === "heute" && (
        <div className="mb-grid">
          <section>
            {weekMod?.hinweis && tx(weekMod.hinweis, l) && <p className="mb-weeknote">{tx(weekMod.hinweis, l)}</p>}
            <PlanCard anp={anp} volumen={todayTag?.volumen || []} pausiert={todayTag?.pausiert || []} sessions={sessions} today={today} l={l} onAnswer={answer} />
            {todayTag ? (
              <Session tag={todayTag} sess={todaySess} {...sessionProps} />
            ) : (
              <div className="mb-card">
                <span className="mb-label"><Icon name="mond" size={14} className="mb-rest-ic" />{t.today}</span>
                <h2 className="mb-session-title">{t.restTitle}</h2>
                <p className="mb-dim">{t.restText}</p>
                {nextEntry && <p className="mb-small" style={{ marginTop: 12 }}>{t.nextUp}: <b>{tx(nextEntry.anzeige, l)}</b></p>}
              </div>
            )}
          </section>
          <aside>
            <MindTask challenge={docs.challenge_40_tage} dayNr={dayNr} l={l} t={t} done={mentalDone} onToggle={toggleMental} />
          </aside>
        </div>
      )}

      {state === "ok" && tab === "woche" && (
        <div className="mb-grid">
          <section>
            <div className="mb-label mb-ic-week"><Icon name="woche" size={14} />{t.week}</div>
            <p className="mb-dim mb-small" style={{ margin: "6px 0 14px" }}>{t.weekNote}</p>
            <ul className="mb-weeklist">
              {muster.map((w, i) => (
                <li key={i}>
                  <button type="button"
                    className={`mb-wrow${w.typ === "ruhe" ? " is-rest" : ""}${i === todayIdx ? " is-today" : ""}${i === weekSel ? " is-sel" : ""}`}
                    onClick={() => setWeekSel(i)}>
                    <span className="mb-wrow-day">{t.weekdays[i]}</span>
                    <Icon name={w.typ === "ruhe" ? "mond" : "hantel"} size={16} className="mb-wrow-ic" />
                    <span className="mb-wrow-name">{tx(w.anzeige, l)}{doneSet.has(addDays(wkStart, i)) && <span className="mb-wrow-done" aria-label="✓"><Icon name="haken" size={16} /></span>}</span>
                    {w.vorlage && <span className="mb-dim mb-small">~{dayOn(w.vorlage, addDays(wkStart, i))?.dauer_min_geschaetzt} Min</span>}
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <section>
            {selTag ? (
              weekSel === todayIdx
                ? <Session tag={selTag} sess={todaySess} {...sessionProps} />
                : <Session key={`w_${weekSel}`} tag={selTag} label={t.weekdays[weekSel]} readOnly {...sessionProps}
                    sess={sessions.find((s) => s.datum === addDays(wkStart, weekSel) && s.vorlage === selEntry.vorlage) || emptySession(addDays(wkStart, weekSel), selEntry.vorlage, selTag)} />
            ) : (
              <div className="mb-card">
                <span className="mb-label"><Icon name="mond" size={14} className="mb-rest-ic" />{t.weekdays[weekSel]}</span>
                <h2 className="mb-session-title">{t.rest}</h2>
                <p className="mb-dim">{t.restText}</p>
              </div>
            )}
          </section>
        </div>
      )}

      {state === "ok" && tab === "fortschritt" && (
        <Progress lang={l} sessions={sessions} muster={muster} start={start} today={today} showKg={showKg} />
      )}

      {tab === "kopf" && (
        <div className="mb-grid">
          <section>
            {currentMod && (tier >= 2 || currentMod.modul_id === "M13")
              ? <ModuleReader mod={currentMod} l={l} t={t} onBack={() => setOpenId(null)} />
              : <Modules status={status} tierOk={tier >= 2} l={l} t={t} onOpen={openModule} />}
          </section>
          <aside><MindTask challenge={docs.challenge_40_tage} dayNr={dayNr} l={l} t={t} done={mentalDone} onToggle={toggleMental} /></aside>
        </div>
      )}

      {tab === "plan" && (
        <div className="mb-grid">
          <section>
            {plan && (
              <div className="mb-card">
                <div className="mb-label mb-ic-plan"><Icon name="plan" size={14} />{t.planTitle}</div>
                <h2 className="mb-session-title">{tx(plan.anzeige?.split, l)}</h2>
                <p className="mb-dim">{tx(plan.anzeige?.begruendung, l)}</p>
                <p className="mb-small" style={{ marginTop: 12 }}>{t.block(plan.block.wochen, plan.block.deload_woche)}</p>
                <p className="mb-dim mb-small" style={{ marginTop: 6 }}>{tx(plan.anzeige?.level_beschreibung, l)}</p>
              </div>
            )}
            <div className="mb-settings" style={{ marginTop: 20 }}>
              <div className="mb-label mb-ic-week"><Icon name="glocke" size={14} />{t.notify}</div>
              <label className="mb-toggle">
                <input type="checkbox" disabled={tier < 2} checked={!!progress?.mail_woechentlich} onChange={(e) => patchProgress({ mail_woechentlich: e.target.checked })} />
                <span>{t.mailWeekly}</span>
              </label>
              <p className="mb-dim mb-small">{tier >= 2 ? t.mailHint : t.mailTier}</p>
            </div>
            <div style={{ marginTop: 20 }}><PlanHistory anp={anp} l={l} onReset={() => saveAnp(normAnp(null))} /></div>
            {disclaimer && <p className="mb-disclaimer">{tx(disclaimer.lang, l)}</p>}
          </section>
          <aside className="mb-settings">
            <div className="mb-label mb-ic-plan"><Icon name="einstellungen" size={14} />{t.choose}</div>
            <p className="mb-dim mb-small">{t.chooseHint}</p>
            <Segmented options={t.equipment} value={choice.equipment} onChange={(v) => setChoiceKey("equipment", v)} />
            <Segmented options={t.levels} value={choice.level} onChange={(v) => setChoiceKey("level", v)} />
            <div className="mb-dim mb-small">{t.daysPerWeek}</div>
            <Segmented options={[3, 4, 5, 6, 7].map((n) => [n, String(n)])} value={choice.tage} onChange={(v) => setChoiceKey("tage", v)} />
            <div className="mb-label" style={{ marginTop: 18 }}>{t.startDate}</div>
            <p className="mb-dim mb-small">{new Date(start + "T00:00:00").toLocaleDateString(l === "de" ? "de-DE" : "en-GB")} · {t.startHint}</p>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => patchProgress({ start_datum: today })}>{t.restart}</button>
          </aside>
        </div>
      )}

      {profile?.is_admin && tab === "plan" && (
        <details className="mb-admin">
          <summary>{t.engine}</summary>
          <div className="mb-engine">
            <p className="mb-dim mb-small">{t.lastRun(progress?.letzter_lauf || "–")} · Tier {tier}</p>
            {Object.keys(progress?.regel_log || {}).length === 0 ? <p className="mb-dim mb-small">{t.engineNone}</p> : (
              <ul>
                {Object.entries(progress.regel_log).sort((a, b) => (a[1].datum < b[1].datum ? 1 : -1)).map(([id, v]) => {
                  const r = rules.regeln.find((x) => x.regel_id === id);
                  return <li key={id}><code>{id}</code> {tx(r?.name, l)} · {v.datum} · <span className="mb-dim">{v.key}</span></li>;
                })}
              </ul>
            )}
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => runEngine(pendingTriggers({ today, start, letzterLauf: progress?.letzter_lauf }), engineCtx)}>{t.engineRun}</button>
          </div>
        </details>
      )}
      {profile?.is_admin && tab === "plan" && (
        <details className="mb-admin">
          <summary>{t.admin}</summary>
          <div style={{ marginTop: 16 }}><AdminContent lang={lang} /></div>
        </details>
      )}
    </div>
  );
}
