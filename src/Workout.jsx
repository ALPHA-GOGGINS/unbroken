import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { tx } from "./tx";
import Md from "./Md";
import { Icon } from "./Icons";
import { lk } from "./lokal.js";
import { ExerciseMuscles } from "./MuscleMap";
import { SATZARTEN, SATZART_TEXT, SATZART_KURZ, SATZART_OPTION, FAILURE_TEXT, isWarmup } from "./engine/bibliothek.js";
import {
  plannedSets, logFor, editSets, addSet, countDone, volumeOf, durationOf, lastPerformance, bestKgBefore, targetReps, clock,
} from "./engine/session.js";
import "./workout.css";

// Training live: Einheit starten, Sätze mit Gewicht und Wiederholungen abhaken, Pausentimer, Abschluss mit Zusammenfassung.
// Der Pausentimer rechnet mit einem Endzeitpunkt (nicht mit Ticks), läuft also auch weiter, wenn das Handy kurz gesperrt ist.
// Er liegt in localStorage, damit er ein Neuladen übersteht. Die Einheit selbst speichert MeinBereich (saveSession).

const TIMER_KEY = "ub_workout_timer";
const WARMUP_REST = 60;

export const WT = {
  de: {
    live: "TRAINING LÄUFT",
    minimize: "Minimieren",
    end: "Beenden",
    sets: (a, b) => `${a}/${b} Sätze`,
    volume: (v) => `${fmtKg(v, "de")} kg bewegt`,
    set: "Satz", prev: "Vorher", kg: "kg", reps: "Wdh.", sec: "Sek.", mins: "Min.",
    target: (s) => `Ziel ${s}`,
    restOf: (p) => `Pause ${p}`,
    last: (txt, d) => `Letztes Mal ${d}: ${txt}`,
    noLast: "Erstes Mal. Setz die Marke.",
    check: (n) => `Satz ${n} abhaken`,
    uncheck: (n) => `Satz ${n} wieder öffnen`,
    setMenu: (n) => `Satz ${n}: Satzart und mehr`,
    failure: "Versagen",
    remove: "Satz entfernen",
    addSet: "Satz",
    addWarm: "Aufwärmsatz",
    swap: "Tauschen",
    info: "Technik",
    howWas: "Wie war die Übung?",
    fb: [["zu_leicht", "Zu leicht"], ["passt", "Passt"], ["zu_schwer", "Zu schwer"], ["schmerz", "Schmerz"]],
    where: "Wo?",
    areas: [["schulter", "Schulter"], ["ellbogen", "Ellbogen"], ["handgelenk", "Handgelenk"], ["unterer_ruecken", "Unterer Rücken"], ["knie", "Knie"], ["huefte", "Hüfte"], ["sonstiges", "Sonstiges"]],
    rest: "PAUSE",
    work: "SATZ LÄUFT",
    restDone: "Pause vorbei. Nächster Satz.",
    workDone: "Zeit. Satz erledigt.",
    skip: "Überspringen",
    next: "Als Nächstes",
    nextSet: (name, n) => `${name} · Satz ${n}`,
    allDone: "Alle Sätze erledigt.",
    startRest: "Pausentimer",
    restPick: "PAUSE STARTEN",
    restCustom: (s) => `${clock(s)} Min`,
    startSet: (s) => `${s} Sek. starten`,
    endTitle: "TRAINING BEENDEN?",
    endOpen: (n) => `Noch ${n} ${n === 1 ? "Satz" : "Sätze"} offen. Offene Sätze zählen nicht.`,
    endAll: "Alle Sätze erledigt. Stark.",
    endYes: "Training beenden",
    endNo: "Weiter trainieren",
    discard: "Training verwerfen",
    discardHint: "Noch kein Satz abgehakt. Verwerfen setzt die Einheit zurück, sie bleibt offen.",
    summary: "EINHEIT ERLEDIGT",
    summaryTitle: "Stark. Das zählt.",
    sumDur: "DAUER", sumSets: "SÄTZE", sumVol: "VOLUMEN", sumEx: "ÜBUNGEN",
    records: "NEUE BESTWERTE",
    record: (name, kg, alt) => `${name}: ${fmtKg(kg, "de")} kg${alt ? ` (vorher ${fmtKg(alt, "de")} kg)` : ""}`,
    close: "Fertig",
    readOnly: "Diese Einheit ist abgeschlossen.",
    durTitle: "So lange hat die Einheit gedauert.",
    elapsedTitle: "Laufende Trainingszeit",
  },
  en: {
    live: "WORKOUT RUNNING",
    minimize: "Minimise",
    end: "Finish",
    sets: (a, b) => `${a}/${b} sets`,
    volume: (v) => `${fmtKg(v, "en")} kg moved`,
    set: "Set", prev: "Previous", kg: "kg", reps: "Reps", sec: "Sec", mins: "Min",
    target: (s) => `Target ${s}`,
    restOf: (p) => `Rest ${p}`,
    last: (txt, d) => `Last time ${d}: ${txt}`,
    noLast: "First time. Set the mark.",
    check: (n) => `Tick set ${n}`,
    uncheck: (n) => `Reopen set ${n}`,
    setMenu: (n) => `Set ${n}: set type and more`,
    failure: "Failure",
    remove: "Remove set",
    addSet: "Set",
    addWarm: "Warm-up set",
    swap: "Swap",
    info: "Technique",
    howWas: "How did it feel?",
    fb: [["zu_leicht", "Too easy"], ["passt", "Right"], ["zu_schwer", "Too hard"], ["schmerz", "Pain"]],
    where: "Where?",
    areas: [["schulter", "Shoulder"], ["ellbogen", "Elbow"], ["handgelenk", "Wrist"], ["unterer_ruecken", "Lower back"], ["knie", "Knee"], ["huefte", "Hip"], ["sonstiges", "Other"]],
    rest: "REST",
    work: "SET RUNNING",
    restDone: "Rest's over. Next set.",
    workDone: "Time. Set done.",
    skip: "Skip",
    next: "Up next",
    nextSet: (name, n) => `${name} · set ${n}`,
    allDone: "All sets done.",
    startRest: "Rest timer",
    restPick: "START REST",
    restCustom: (s) => `${clock(s)} min`,
    startSet: (s) => `Start ${s} sec`,
    endTitle: "FINISH WORKOUT?",
    endOpen: (n) => `${n} ${n === 1 ? "set is" : "sets are"} still open. Open sets don't count.`,
    endAll: "All sets done. Strong.",
    endYes: "Finish workout",
    endNo: "Keep training",
    discard: "Discard workout",
    discardHint: "No set ticked yet. Discarding resets the session, it stays open.",
    summary: "SESSION DONE",
    summaryTitle: "Strong. That counts.",
    sumDur: "DURATION", sumSets: "SETS", sumVol: "VOLUME", sumEx: "EXERCISES",
    records: "NEW BESTS",
    record: (name, kg, alt) => `${name}: ${fmtKg(kg, "en")} kg${alt ? ` (was ${fmtKg(alt, "en")} kg)` : ""}`,
    close: "Done",
    readOnly: "This session is finished.",
    durTitle: "How long the session took.",
    elapsedTitle: "Workout time running",
  },
};

export function fmtKg(v, l) {
  return Number(v || 0).toLocaleString(l === "de" ? "de-DE" : "en-GB", { maximumFractionDigits: 1 });
}
const shortDate = (iso, l) => new Date(iso + "T00:00:00").toLocaleDateString(l === "de" ? "de-DE" : "en-GB", { day: "numeric", month: "short" });
// "60 kg × 8" bzw. "× 8" ohne Gewicht, Zeitübungen mit Sekunden
export function setText(x, unit, l = "de") {
  if (!x) return "";
  const r = x.wdh != null ? `${x.wdh}${unit ? ` ${unit}` : ""}` : "";
  return x.kg ? `${fmtKg(x.kg, l)} × ${r || "–"}` : r;
}

const readTimer = () => { try { return JSON.parse(localStorage.getItem(lk(TIMER_KEY)) || "null"); } catch { return null; } };
const writeTimer = (v) => { try { if (v) localStorage.setItem(lk(TIMER_KEY), JSON.stringify(v)); else localStorage.removeItem(lk(TIMER_KEY)); } catch { /* egal */ } };

// Kurzer Ton am Ende der Pause (nur nach einer Berührung erlaubt, daher beim ersten Abhaken vorbereitet)
let audio = null;
const primeAudio = () => { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === "suspended") audio.resume(); } catch { audio = null; } };
function beep() {
  if (!audio) return;
  try {
    [0, 0.22, 0.44].forEach((d, k) => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = k === 2 ? 1175 : 880;
      g.gain.setValueAtTime(0.0001, audio.currentTime + d);
      g.gain.exponentialRampToValueAtTime(0.25, audio.currentTime + d + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + d + 0.18);
      o.connect(g).connect(audio.destination);
      o.start(audio.currentTime + d); o.stop(audio.currentTime + d + 0.2);
    });
  } catch { /* egal */ }
}

// Bildschirm bleibt während des Trainings an (wo der Browser es kann)
function useWakeLock(on) {
  useEffect(() => {
    if (!on || !navigator.wakeLock) return;
    let lock = null, off = false;
    const get = () => { if (document.visibilityState === "visible") navigator.wakeLock.request("screen").then((x) => { if (off) x.release(); else lock = x; }).catch(() => {}); };
    get();
    document.addEventListener("visibilitychange", get);
    return () => { off = true; document.removeEventListener("visibilitychange", get); lock?.release?.().catch?.(() => {}); };
  }, [on]);
}

function useNow(on) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [on]);
  return now;
}

// Satz-Beschriftung: 1, 2, 3 … für Arbeitssätze, A/W für Aufwärmen, D/B für Drop/Back-off
function setLabel(sets, i, l) {
  const st = sets[i];
  if (isWarmup(st)) return tx(SATZART_KURZ.aufwaermen, l);
  if (st?.art === "drop" || st?.art === "backoff") return tx(SATZART_KURZ[st.art], l);
  return sets.slice(0, i + 1).filter((x) => !isWarmup(x) && x?.art !== "drop" && x?.art !== "backoff").length;
}

function ExerciseCard({ ex, idx, log, sess, sessions, l, t, showKg, stellen, readOnly, current, timer, onSet, onAdd, onRemove, onCheck, onWork, onFeedback, onSwap, cardRef }) {
  const [menu, setMenu] = useState(null);
  const [info, setInfo] = useState(false);
  const [askArea, setAskArea] = useState(false);
  const a = ex.anzeige || {};
  const sets = log?.saetze || plannedSets(ex);
  const timed = ex.einheit === "sek" || ex.einheit === "min";
  const unit = ex.einheit === "sek" ? t.sec : ex.einheit === "min" ? t.mins : t.reps;
  const last = useMemo(() => lastPerformance(sessions, sess.datum, ex), [sessions, sess.datum, ex]);
  const lastWork = last?.sets || [];
  const reps = targetReps(ex.wdh);
  const work = sets.filter((x) => !isWarmup(x));
  const doneWork = work.filter((x) => x?.done).length;
  const complete = sets.length > 0 && sets.every((x) => x?.done);
  // Platz unter den Arbeitssätzen (für "Vorher" vom letzten Mal)
  const workPos = sets.map((x, i) => (isWarmup(x) ? -1 : sets.slice(0, i).filter((y) => !isWarmup(y)).length));
  return (
    <li ref={cardRef} className={`wo-ex${complete ? " is-done" : ""}${current ? " is-current" : ""}`}>
      <div className="wo-ex-head">
        <span className="wo-ex-nr">{String(idx + 1).padStart(2, "0")}</span>
        <div className="wo-ex-title">
          <h3>{tx(a.uebung, l)}</h3>
          <p>{t.target(tx(a.saetze_wdh, l))}{ex.pause?.anzeige ? ` · ${t.restOf(tx(ex.pause.anzeige, l))}` : ""}</p>
        </div>
        <span className="wo-ex-count">{complete ? <Icon name="haken" size={16} /> : `${doneWork}/${work.length}`}</span>
      </div>
      <p className="wo-last">{lastWork.length ? t.last(lastWork.map((x) => setText(x, showKg ? "" : unit, l)).join(" · "), shortDate(last.datum, l)) : t.noLast}</p>

      <div className={`wo-table${showKg ? "" : " no-kg"}`} role="table">
        <div className="wo-row wo-row-head" role="row">
          <span role="columnheader">{t.set}</span>
          <span role="columnheader">{t.prev}</span>
          {showKg && <span role="columnheader">{t.kg}</span>}
          <span role="columnheader">{unit}</span>
          <span role="columnheader" className="ub-sr">✓</span>
        </div>
        {sets.map((st, i) => {
          const warm = isWarmup(st);
          const prev = warm ? null : lastWork[workPos[i]];
          const label = setLabel(sets, i, l);
          const phKg = prev?.kg ?? (!warm && ex.ziel_kg ? ex.ziel_kg : null);
          const phReps = prev?.wdh ?? reps;
          const running = timer?.kind === "work" && timer.nr === ex.nr && timer.i === i;
          return (
            <div key={i} className="wo-setwrap">
              <div role="row" className={`wo-row${st?.done ? " is-done" : ""}${warm ? " is-warm" : ""}${st?.art === "drop" ? " is-drop" : ""}${st?.art === "backoff" ? " is-backoff" : ""}`}>
                <button type="button" role="cell" className={`wo-setno${st?.failure ? " is-fail" : ""}`} disabled={readOnly} aria-expanded={menu === i}
                  aria-label={t.setMenu(label)} title={`${tx(SATZART_TEXT[st?.art || "normal"], l)}${st?.failure ? ` · ${tx(FAILURE_TEXT, l)}` : ""}`}
                  onClick={() => setMenu(menu === i ? null : i)}>{label}</button>
                <span role="cell" className="wo-prev">{prev ? setText(prev, "", l) : "–"}</span>
                {showKg && (
                  <span role="cell"><input type="number" inputMode="decimal" min="0" step="0.5" className="wo-in" disabled={readOnly} aria-label={`${t.set} ${label} ${t.kg}`}
                    value={st?.kg ?? ""} placeholder={phKg != null ? String(phKg) : "–"}
                    onChange={(e) => onSet(i, { kg: e.target.value === "" ? null : Number(e.target.value) })} /></span>
                )}
                <span role="cell" className="wo-repcell">
                  <input type="number" inputMode="numeric" min="0" className="wo-in" disabled={readOnly} aria-label={`${t.set} ${label} ${unit}`}
                    value={st?.wdh ?? ""} placeholder={phReps != null ? String(phReps) : "–"}
                    onChange={(e) => onSet(i, { wdh: e.target.value === "" ? null : Number(e.target.value) })} />
                  {timed && !readOnly && !st?.done && (
                    <button type="button" className={`wo-play${running ? " is-on" : ""}`} aria-label={t.startSet(st?.wdh ?? phReps ?? 30)} title={t.startSet(st?.wdh ?? phReps ?? 30)}
                      onClick={() => onWork(i, (st?.wdh ?? phReps ?? 30) * (ex.einheit === "min" ? 60 : 1))}><Icon name="play" size={13} /></button>
                  )}
                </span>
                <span role="cell">
                  <button type="button" className={`wo-check${st?.done ? " is-on" : ""}`} disabled={readOnly} aria-pressed={!!st?.done}
                    aria-label={st?.done ? t.uncheck(label) : t.check(label)}
                    onClick={() => onCheck(i, { kg: phKg, wdh: phReps })}><Icon name="haken" size={18} /></button>
                </span>
              </div>
              {menu === i && !readOnly && (
                <div className="wo-setmenu">
                  <div className="wo-pills">
                    {SATZARTEN.map((k) => (
                      <button key={k} type="button" className={`wo-pill${(st?.art || "normal") === k ? " is-on" : ""}`} onClick={() => onSet(i, { art: k === "normal" ? null : k, ...(k === "aufwaermen" ? { failure: false } : {}) })}>{tx(SATZART_OPTION[k], l)}</button>
                    ))}
                    {!warm && <button type="button" className={`wo-pill is-fail${st?.failure ? " is-on" : ""}`} aria-pressed={!!st?.failure} title={tx(FAILURE_TEXT, l)} onClick={() => onSet(i, { failure: !st?.failure })}>{t.failure}</button>}
                  </div>
                  {sets.length > 1 && <button type="button" className="wo-link is-warn" onClick={() => { setMenu(null); onRemove(i); }}>{t.remove}</button>}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="wo-ex-tools">
        {!readOnly && <button type="button" className="wo-pill" onClick={() => onAdd("normal")}><Icon name="plus" size={13} />{t.addSet}</button>}
        {!readOnly && <button type="button" className="wo-pill" onClick={() => onAdd("aufwaermen")}><Icon name="plus" size={13} />{t.addWarm}</button>}
        <span className="wo-grow" />
        {!readOnly && onSwap && !sets.some((x) => x?.done) && <button type="button" className="wo-pill" onClick={onSwap}><Icon name="tauschen" size={13} />{t.swap}</button>}
        <button type="button" className={`wo-pill${info ? " is-on" : ""}`} aria-expanded={info} onClick={() => setInfo((v) => !v)}><Icon name="info" size={13} />{t.info}</button>
      </div>
      {info && (
        <div className="wo-info">
          {ex.hinweis && <p><Md inline text={tx(ex.hinweis, l)} /></p>}
          {ex.technik && <p>{tx(ex.technik, l)}</p>}
          <ExerciseMuscles id={ex.uebung_id} l={l} fallback={a.muskeln ? <p className="mb-dim">{tx(a.muskeln, l)}</p> : null} />
        </div>
      )}
      {complete && !readOnly && (
        <div className="wo-fb">
          <span className="wo-fb-q">{t.howWas}</span>
          <div className="wo-pills">
            {t.fb.map(([id, label]) => (
              <button key={id} type="button" className={`wo-pill${log?.feedback === id ? " is-on" : ""}${id === "schmerz" ? " is-warn" : ""}`}
                onClick={() => { if (id === "schmerz") setAskArea(true); else { setAskArea(false); onFeedback(id, null); } }}>{label}</button>
            ))}
          </div>
          {askArea && (
            <div className="wo-pills">
              <span className="wo-fb-q">{t.where}</span>
              {t.areas.filter(([id]) => !stellen || stellen.includes(id)).map(([id, label]) => (
                <button key={id} type="button" className={`wo-pill${log?.stelle === id ? " is-on" : ""}`} onClick={() => { setAskArea(false); onFeedback("schmerz", id); }}>{label}</button>
              ))}
            </div>
          )}
        </div>
      )}
    </li>
  );
}

function TimerBar({ timer, now, t, next, onAdd, onSkip }) {
  const left = Math.max(0, (timer.end - now) / 1000);
  const over = left <= 0;
  const pct = timer.total ? Math.min(100, (left / timer.total) * 100) : 0;
  return (
    <div className={`wo-timer is-${timer.kind}${over ? " is-over" : ""}`} role="timer" aria-live="off">
      <div className="wo-timer-bar"><span style={{ width: `${pct}%` }} /></div>
      <div className="wo-timer-main">
        <div className="wo-timer-text">
          <span className="wo-timer-label"><Icon name="stoppuhr" size={14} />{over ? (timer.kind === "work" ? t.workDone : t.restDone) : timer.kind === "work" ? t.work : t.rest}</span>
          <b className="wo-timer-clock">{clock(Math.ceil(left))}</b>
        </div>
        <div className="wo-timer-btns">
          {!over && <button type="button" className="wo-tbtn" onClick={() => onAdd(-15)} aria-label="−15 s">−15</button>}
          {!over && <button type="button" className="wo-tbtn" onClick={() => onAdd(15)} aria-label="+15 s">+15</button>}
          <button type="button" className="wo-tbtn is-skip" onClick={onSkip}>{over ? <Icon name="haken" size={16} /> : <><Icon name="weiter" size={14} />{t.skip}</>}</button>
        </div>
      </div>
      {next && <span className="wo-timer-next">{t.next}: <b>{next}</b></span>}
    </div>
  );
}

function Summary({ tag, sess, sessions, l, t, onClose }) {
  const dur = durationOf(sess);
  const vol = volumeOf(sess);
  const records = tag.uebungen.map((ex) => {
    const log = logFor(sess, ex);
    const best = Math.max(0, ...(log?.saetze || []).filter((x) => x?.done && !isWarmup(x) && x.kg).map((x) => x.kg));
    const alt = bestKgBefore(sessions, sess.datum, ex.uebung_id);
    return best > 0 && alt > 0 && best > alt ? { name: tx(ex.anzeige?.uebung, l), kg: best, alt } : null;
  }).filter(Boolean);
  const exDone = tag.uebungen.filter((ex) => logFor(sess, ex)?.saetze.some((x) => x?.done && !isWarmup(x))).length;
  return (
    <div className="wo-summary">
      <span className="wo-sum-badge"><Icon name="pokal" size={28} /></span>
      <span className="mb-label">{t.summary}</span>
      <h2>{t.summaryTitle}</h2>
      <p className="mb-dim">{tx(tag.anzeige, l)}</p>
      <div className="wo-sum-tiles">
        {dur != null && <div><span>{t.sumDur}</span><b>{clock(dur)}</b></div>}
        <div><span>{t.sumSets}</span><b>{countDone(sess)}</b></div>
        <div><span>{t.sumEx}</span><b>{exDone}<small>/{tag.uebungen.length}</small></b></div>
        {vol > 0 && <div><span>{t.sumVol}</span><b>{fmtKg(vol, l)}<small> kg</small></b></div>}
      </div>
      {records.length > 0 && (
        <div className="wo-sum-rec">
          <span className="mb-label"><Icon name="stern" size={13} />{t.records}</span>
          <ul>{records.map((r) => <li key={r.name}>{t.record(r.name, r.kg, r.alt)}</li>)}</ul>
        </div>
      )}
      <button type="button" className="btn btn-primary wo-sum-close" onClick={onClose}>{t.close}</button>
    </div>
  );
}

export default function Workout({ tag, sess, sessions, l, showKg, stellenOf, onChange, onFinish, onDiscard, onClose, onFeedback, onSwap }) {
  const t = WT[l] || WT.de;
  const [summary, setSummary] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [restMenu, setRestMenu] = useState(false);
  const key = `${sess.datum}_${sess.vorlage}`;
  const [timer, setTimerState] = useState(() => { const x = readTimer(); return x?.key === key && x.end > Date.now() - 5000 ? x : null; });
  const setTimer = useCallback((v) => { setTimerState(v); writeTimer(v); }, []);
  const readOnly = !!sess.abgeschlossen;
  const now = useNow(!sess.abgeschlossen || !!timer);
  useWakeLock(!sess.abgeschlossen);
  const cards = useRef({});
  const sessRef = useRef(sess);
  useLayoutEffect(() => { sessRef.current = sess; }, [sess]);

  // Seite dahinter nicht scrollen, Escape minimiert
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [onClose]);

  const logs = tag.uebungen.map((ex) => logFor(sess, ex));
  const setsOf = (k) => logs[k]?.saetze || plannedSets(tag.uebungen[k]);
  const total = tag.uebungen.reduce((a, _, k) => a + setsOf(k).filter((x) => !isWarmup(x)).length, 0);
  const done = tag.uebungen.reduce((a, _, k) => a + setsOf(k).filter((x) => x?.done && !isWarmup(x)).length, 0);
  const open = total - done;
  // Aktuelle Übung: die erste mit offenen Sätzen
  const curIdx = tag.uebungen.findIndex((_, k) => setsOf(k).some((x) => !x?.done));
  // Nächster offener Satz (für die Anzeige im Timer)
  const nextOpen = (() => {
    for (let k = 0; k < tag.uebungen.length; k++) {
      const s = setsOf(k);
      const i = s.findIndex((x) => !x?.done);
      if (i >= 0) return { k, i, label: setLabel(s, i, l) };
    }
    return null;
  })();
  const nextText = nextOpen ? t.nextSet(tx(tag.uebungen[nextOpen.k].anzeige?.uebung, l), nextOpen.label) : t.allDone;

  // Timer zu Ende: Ton und Vibration, bei Zeitsätzen den Satz abhaken und die Pause starten
  const firedRef = useRef(null);
  useEffect(() => {
    if (!timer || now < timer.end || firedRef.current === timer.end) return;
    firedRef.current = timer.end;
    beep();
    navigator.vibrate?.([220, 120, 220]);
    if (timer.kind === "work") {
      const ex = tag.uebungen.find((e) => e.nr === timer.nr);
      if (ex) completeSet(ex, timer.i, { wdh: Math.round(timer.total / (ex.einheit === "min" ? 60 : 1)) });
    }
  }, [now, timer]); // eslint-disable-line react-hooks/exhaustive-deps
  // Abgelaufene Pause nach ein paar Sekunden ausblenden
  const timerOver = !!timer && now >= timer.end;
  useEffect(() => {
    if (!timerOver || timer?.kind !== "rest") return;
    const id = setTimeout(() => setTimer(null), Math.max(0, 4000 - (Date.now() - timer.end)));
    return () => clearTimeout(id);
  }, [timerOver, timer, setTimer]);

  const change = (s) => onChange(s);
  const patchSet = (ex, i, patch) => change(editSets(sessRef.current, tag, ex.nr, (s) => s.map((x, j) => (j === i ? { ...x, ...patch } : x))));

  // Satz abhaken: leere Felder übernehmen den Vorschlag (letztes Mal oder Ziel), danach startet die Pause
  function completeSet(ex, i, fill) {
    const cur = logFor(sessRef.current, ex)?.saetze || plannedSets(ex);
    const st = cur[i] || {};
    const patch = { done: true, t: new Date().toISOString(), wdh: st.wdh ?? fill.wdh ?? null, ...(showKg ? { kg: st.kg ?? fill.kg ?? null } : {}) };
    const next = editSets(sessRef.current, tag, ex.nr, (s) => s.map((x, j) => (j === i ? { ...x, ...patch } : x)));
    sessRef.current = next;
    change(next);
    // Pause: Aufwärmen kurz, vor einem Dropsatz keine, sonst die Pause der Übung
    const sets = logFor(next, ex)?.saetze || [];
    const following = sets[i + 1];
    const anyOpen = next.uebungen.some((u) => u.saetze.some((x) => !x?.done)) || tag.uebungen.some((e) => !logFor(next, e));
    let sec = isWarmup(st) ? WARMUP_REST : ex.pause?.sekunden || 90;
    if (following?.art === "drop" && !following.done) sec = 0;
    if (!anyOpen) sec = 0;
    if (sec > 0) setTimer({ key, kind: "rest", end: Date.now() + sec * 1000, total: sec });
    else setTimer(null);
    // Übung fertig: zur nächsten scrollen
    if (sets.every((x) => x?.done)) {
      const k = tag.uebungen.findIndex((e) => (logFor(next, e)?.saetze || plannedSets(e)).some((x) => !x?.done));
      if (k >= 0) setTimeout(() => cards.current[k]?.scrollIntoView({ behavior: "smooth", block: "start" }), 450);
    }
  }
  const onCheck = (ex, i, fill) => {
    primeAudio();
    const st = (logFor(sessRef.current, ex)?.saetze || plannedSets(ex))[i];
    if (st?.done) { patchSet(ex, i, { done: false, t: null }); return; }
    completeSet(ex, i, fill);
  };
  const startRest = (sec) => { primeAudio(); setRestMenu(false); setTimer({ key, kind: "rest", end: Date.now() + sec * 1000, total: sec }); };
  const startWork = (ex, i, sec) => { primeAudio(); setTimer({ key, kind: "work", nr: ex.nr, i, end: Date.now() + sec * 1000, total: sec }); };
  const addTime = (d) => timer && setTimer({ ...timer, end: Math.max(Date.now() + 1000, timer.end + d * 1000), total: Math.max(1, timer.total + d) });

  const finish = () => {
    setConfirm(false);
    setTimer(null);
    onFinish({ ...sessRef.current, beendet: new Date().toISOString() });
    setSummary(true);
  };
  const discard = () => { setConfirm(false); setTimer(null); onDiscard(); };

  const elapsed = durationOf(sess, now);
  const curPause = tag.uebungen[curIdx >= 0 ? curIdx : 0]?.pause?.sekunden || 90;
  const restOptions = [...new Set([60, 90, 120, 180, curPause])].sort((a, b) => a - b);

  return createPortal(
    <div className="wo" role="dialog" aria-modal="true" aria-label={tx(tag.anzeige, l)}>
      {summary ? (
        <div className="wo-scroll"><Summary tag={tag} sess={sess} sessions={sessions} l={l} t={t} onClose={onClose} /></div>
      ) : (
        <>
          <header className="wo-head">
            <button type="button" className="wo-iconbtn" onClick={onClose} aria-label={t.minimize} title={t.minimize}><Icon name="minimieren" size={22} /></button>
            <div className="wo-head-mid">
              <span className="wo-head-label">{!sess.abgeschlossen && <span className="mb-live" />}{sess.abgeschlossen ? t.readOnly : t.live}</span>
              <b className="wo-head-title">{tx(tag.anzeige, l)}</b>
            </div>
            {sess.abgeschlossen ? (
              elapsed != null ? <span className="wo-elapsed is-final" title={t.durTitle}><small>{t.sumDur}</small>{clock(elapsed)}</span> : <span />
            ) : (
              <span className="wo-elapsed" aria-label={t.elapsedTitle} title={t.elapsedTitle}>{elapsed != null ? clock(elapsed) : ""}</span>
            )}
            {!sess.abgeschlossen && <button type="button" className="btn btn-primary btn-sm wo-endbtn" onClick={() => setConfirm(true)}>{t.end}</button>}
          </header>
          <div className="wo-progress">
            <div className="wo-progress-bar"><span style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></div>
            <div className="wo-progress-text">
              <span>{t.sets(done, total)}</span>
              {showKg && volumeOf(sess) > 0 && <span>{t.volume(volumeOf(sess))}</span>}
              {!sess.abgeschlossen && (
                <button type="button" className={`wo-restbtn${restMenu ? " is-on" : ""}`} aria-expanded={restMenu} onClick={() => setRestMenu((v) => !v)}>
                  <Icon name="stoppuhr" size={14} />{t.startRest}
                </button>
              )}
            </div>
            {restMenu && (
              <div className="wo-restmenu" role="group" aria-label={t.restPick}>
                <span className="mb-label">{t.restPick}</span>
                <div className="wo-pills">
                  {restOptions.map((s) => <button key={s} type="button" className="wo-pill" onClick={() => startRest(s)}>{t.restCustom(s)}</button>)}
                </div>
              </div>
            )}
          </div>
          <div className="wo-scroll">
            <ol className="wo-list">
              {tag.uebungen.map((ex, k) => (
                <ExerciseCard key={`${ex.nr}_${ex.uebung_id}`} ex={ex} idx={k} log={logs[k]} sess={sess} sessions={sessions} l={l} t={t} showKg={showKg} stellen={stellenOf?.(ex)}
                  readOnly={readOnly} current={k === curIdx} timer={timer} cardRef={(el) => { cards.current[k] = el; }}
                  onSet={(i, patch) => patchSet(ex, i, patch)}
                  onAdd={(art) => change(editSets(sessRef.current, tag, ex.nr, (s) => addSet(s, art)))}
                  onRemove={(i) => change(editSets(sessRef.current, tag, ex.nr, (s) => s.filter((_, j) => j !== i)))}
                  onCheck={(i, fill) => onCheck(ex, i, fill)}
                  onWork={(i, sec) => startWork(ex, i, sec)}
                  onFeedback={(fb, stelle) => onFeedback(ex, fb, stelle)}
                  onSwap={onSwap ? () => onSwap(ex, logs[k]) : null} />
              ))}
            </ol>
            {!sess.abgeschlossen && (
              <button type="button" className={`btn ${open === 0 ? "btn-primary" : "btn-outline"} wo-finish`} onClick={() => setConfirm(true)}>{t.endYes}</button>
            )}
          </div>
          {timer && <TimerBar timer={timer} now={now} t={t} next={timer.kind === "rest" ? nextText : null} onAdd={addTime} onSkip={() => setTimer(null)} />}
          {confirm && (
            <div className="wo-confirm-wrap" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) setConfirm(false); }}>
              <div className="wo-confirm" role="alertdialog" aria-label={t.endTitle}>
                <span className="mb-label">{t.endTitle}</span>
                <p>{done === 0 ? t.discardHint : open > 0 ? t.endOpen(open) : t.endAll}</p>
                <div className="wo-confirm-btns">
                  {done > 0 && <button type="button" className="btn btn-primary" onClick={finish}>{t.endYes}</button>}
                  {done === 0 && <button type="button" className="btn btn-outline wo-danger" onClick={discard}>{t.discard}</button>}
                  <button type="button" className="btn btn-ghost" onClick={() => setConfirm(false)}>{t.endNo}</button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>,
    document.body,
  );
}
