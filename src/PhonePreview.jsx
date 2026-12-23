import { useState, useEffect, useRef, createContext, useContext } from "react";
import { createPortal } from "react-dom";

import PREVIEW from "./previewData";
import { Icon, FlameIcon } from "./Icons";
import Md from "./Md";
import "./phone-preview.css";
import { MEILENSTEINE, flammenStufe } from "./engine/flamme.js";
import MuscleMap, { MuscleFocus } from "./MuscleMap";
import { useReorder, moveItem, followIndex } from "./useReorder";
import { Avatar, RankEmblem, Medal } from "./Rang";
import { RAENGE } from "./engine/rang.js";
import { berechne } from "./engine/kalorien.js";
import { scheibenJeSeite } from "./engine/stats.js";

// Klickbare Handy-Vorschau von "Mein Bereich" (Startseite und Warteliste).
// Spiegelt den echten Bereich: Flamme, Wochenpunkte, fünf Reiter (Heute, Plan, Fortschritt, Kopf, Kalorien), Konto mit Rang und Abzeichen, Satzarten,
// Plan direkt bearbeiten mit Muskel-Figur.
// Plan, Übungen, Wochenmuster, Tagesaufgabe und Mental-Module kommen echt aus content/v4
// (über src/previewData.js, erzeugt mit node scripts/build-content.mjs). Zahlen zu Flamme und Fortschritt sind Beispielwerte.
// Wenn sich "Mein Bereich" ändert, diese Vorschau mitziehen.
const tx = (v, l) => (v && typeof v === "object" ? v[l] ?? v.de : v);

const FLAMME = 11;
const H = PREVIEW.heuteIndex;
// Woche: Mo + Di trainiert, Mi Ruhetag, Do heute. Flamme brennt an jedem Tag, an dem Mein Bereich offen war.
const FLAME_DAYS = [true, true, true, true, false, false, false];
const DONE = [true, true, false, false, false, false, false];

const TEXT = {
  de: {
    head: (d, w) => `TAG ${d} · WOCHE ${w}`,
    greeting: "Guten Abend.",
    unit: (n) => (n === 1 ? "Tag" : "Tage"),
    inbox: "Mitteilungen",
    days: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"],
    daysLong: ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"],
    legTrain: "Training", legFlame: "Flamme",
    tabs: ["Heute", "Plan", "Fortschritt", "Kopf", "Kalorien"],
    kcal: {
      label: "KALORIENBEDARF", target: "Dein Tagesziel", perDay: "kcal pro Tag",
      who: "82 kg · 181 cm · 28 Jahre · 4× Training",
      goals: { abnehmen: "Abnehmen", halten: "Halten", aufbauen: "Aufbauen" },
      parts: { grund: "Grundumsatz", alltag: "Alltag", training: "Training", anpassung: "Ziel" },
      train: "Trainingstag", rest: "Ruhetag", protein: "Eiweiß", carbs: "Kohlenh.", fat: "Fett",
    },
    todayLabel: "HEUTE",
    sets: (a, b) => `${a}/${b} Sätze`,
    meta: (n, min) => `${n} Übungen · ca. ${min} Min`,
    pause: (p) => `Pause ${p}`,
    start: "Training starten",
    lastShort: (s) => `zuletzt ${s}`,
    running: "TRAINING LÄUFT",
    minimize: "Minimieren",
    set: "Satz", prev: "Vorher", reps: "Wdh.",
    restLbl: "PAUSE", restDone: "Pause vorbei", skip: "Weiter",
    task: "AUFGABE FÜR DEN KOPF",
    flameTitle: "DEINE FLAMME",
    flameLit: "Heute angezündet. Komm morgen wieder, dann wächst sie.",
    flameNext: (n, r) => `Noch ${r} ${r === 1 ? "Tag" : "Tage"} bis ${n}`,
    flameHow: "Jeder Tag, an dem du Mein Bereich öffnest, zählt. Ruhetage auch.",
    last7: "LETZTE 7 TAGE",
    close: "Schließen",
    rest: "Ruhetag",
    min: (m) => `~${m} Min`,
    forYou: "DIESE WOCHE FÜR DICH",
    read: (n) => `${n} Min lesen`,
    progress: "DIESE WOCHE",
    tiles: [["EINHEITEN", "2", "/4"], ["SÄTZE", "31", ""], ["VOLUMEN", "4.820", " kg"], ["SERIE", "11", " Tage"]],
    history: "VERLAUF",
    last8: "Letzte 8 Wochen",
    records: "REKORDE",
    tapLift: "Tipp eine Übung an",
    lifts: [["Bankdrücken", "Bench press"], ["Kniebeuge", "Back squat"], ["Kreuzheben", "Deadlift"]],
    best: "PERSÖNLICHER BESTWERT",
    sinceStart: "seit deinem ersten Wert",
    reps: (n) => `${n} Wdh.`,
    then: "DAMALS", now: "HEUTE",
    recBack: "Alle Rekorde",
    modules: "MENTAL-MODULE",
    modCount: (a, b) => `${a} von ${b} offen · alle 3 Tage ein neues`,
    fromDay: (n) => `ab Tag ${n}`,
    yourPlan: "DEIN PLAN",
    planTag: "Gym · Anfänger · 4 Tage",
    tapDay: "Tipp einen Tag an. Am Griff ziehen tauscht zwei Tage.",
    add: "Übung hinzufügen",
    dragTip: "Am Griff ziehen, um die Reihenfolge zu ändern.",
    drag: (n) => `${n} verschieben`,
    pickMuscle: "Tipp einen Muskel an",
    exCount: (n) => `${n} Übungen`,
    block: (w, d) => `${w}-Wochen-Block · Entlastung in Woche ${d}`,
    sample: "Beispieldaten",
    back: "Mein Bereich",
    acct: "KONTO · DABEI SEIT NOV. 2026",
    motto: "„Kein Puder. Keine Ausreden.“",
    pts: "PUNKTE",
    toNext: (n, r) => `Noch ${n} bis ${r}`,
    accStats: [["14", "Einheiten"], ["11", "Flamme"], ["6", "Rekorde"]],
    yourRank: "DEIN RANG",
    badges: "ABZEICHEN",
    badgeNames: ["Erste Einheit", "10 Einheiten", "Flamme 7", "Perfekte Woche", "Erster Rekord", "Erstes Modul", "25 Einheiten", "Flamme 30"],
    meOpen: "Konto öffnen",
  },
  en: {
    head: (d, w) => `DAY ${d} · WEEK ${w}`,
    greeting: "Good evening.",
    unit: (n) => (n === 1 ? "day" : "days"),
    inbox: "Inbox",
    days: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
    daysLong: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    legTrain: "Training", legFlame: "Flame",
    tabs: ["Today", "Plan", "Progress", "Mind", "Calories"],
    kcal: {
      label: "CALORIE NEEDS", target: "Your daily target", perDay: "kcal per day",
      who: "82 kg · 181 cm · 28 years · 4× training",
      goals: { abnehmen: "Lose fat", halten: "Maintain", aufbauen: "Build" },
      parts: { grund: "Basal rate", alltag: "Daily life", training: "Training", anpassung: "Goal" },
      train: "Training day", rest: "Rest day", protein: "Protein", carbs: "Carbs", fat: "Fat",
    },
    todayLabel: "TODAY",
    sets: (a, b) => `${a}/${b} sets`,
    meta: (n, min) => `${n} exercises · approx. ${min} min`,
    pause: (p) => `Rest ${p}`,
    start: "Start workout",
    lastShort: (s) => `last ${s}`,
    running: "WORKOUT RUNNING",
    minimize: "Minimise",
    set: "Set", prev: "Prev.", reps: "Reps",
    restLbl: "REST", restDone: "Rest's over", skip: "Skip",
    task: "TASK FOR YOUR MIND",
    flameTitle: "YOUR FLAME",
    flameLit: "Lit today. Come back tomorrow and it grows.",
    flameNext: (n, r) => `${r} more ${r === 1 ? "day" : "days"} to ${n}`,
    flameHow: "Every day you open My Area counts. Rest days too.",
    last7: "LAST 7 DAYS",
    close: "Close",
    rest: "Rest day",
    min: (m) => `~${m} min`,
    forYou: "THIS WEEK FOR YOU",
    read: (n) => `${n} min read`,
    progress: "THIS WEEK",
    tiles: [["SESSIONS", "2", "/4"], ["SETS", "31", ""], ["VOLUME", "4,820", " kg"], ["STREAK", "11", " days"]],
    history: "HISTORY",
    last8: "Last 8 weeks",
    records: "RECORDS",
    tapLift: "Tap an exercise",
    lifts: [["Bankdrücken", "Bench press"], ["Kniebeuge", "Back squat"], ["Kreuzheben", "Deadlift"]],
    best: "PERSONAL BEST",
    sinceStart: "since your first entry",
    reps: (n) => `${n} ${n === 1 ? "rep" : "reps"}`,
    then: "THEN", now: "NOW",
    recBack: "All records",
    modules: "MENTAL MODULES",
    modCount: (a, b) => `${a} of ${b} open · a new one every 3 days`,
    fromDay: (n) => `from day ${n}`,
    yourPlan: "YOUR PLAN",
    planTag: "Gym · Beginner · 4 days",
    tapDay: "Tap a day. Drag the handle to swap two days.",
    add: "Add exercise",
    dragTip: "Drag the handle to change the order.",
    drag: (n) => `Move ${n}`,
    pickMuscle: "Tap a muscle",
    exCount: (n) => `${n} exercises`,
    block: (w, d) => `${w}-week block · deload in week ${d}`,
    sample: "Sample data",
    back: "My Area",
    acct: "ACCOUNT · MEMBER SINCE NOV 2026",
    motto: "“No sugarcoat. No excuses.”",
    pts: "POINTS",
    toNext: (n, r) => `${n} to ${r}`,
    accStats: [["14", "Sessions"], ["11", "Flame"], ["6", "Records"]],
    yourRank: "YOUR RANK",
    badges: "BADGES",
    badgeNames: ["First session", "10 sessions", "Flame 7", "Perfect week", "First record", "First module", "25 sessions", "Flame 30"],
    meOpen: "Open account",
  },
};

// Konto (Beispieldaten): Rang Glut, 2.340 Punkte, 6 von 8 gezeigten Abzeichen verdient. Spiegelt src/Konto.jsx.
const ACC = { idx: 2, punkte: 2340, anteil: (2340 - 1500) / 2000 };
const BADGES = [["einheiten", 1], ["einheiten", 1], ["flamme", 1], ["woche", 1], ["rekord", 1], ["modul", 1], ["einheiten", 0.56], ["flamme", 0.37]];

function ScreenAccount({ t, l, onBack }) {
  const r = RAENGE[ACC.idx], next = RAENGE[ACC.idx + 1];
  return (
    <div className="pp-acc" style={{ "--ra": r.farbe[0], "--rb": r.farbe[1] }}>
      <button type="button" className="pp-acc-back" onClick={onBack}><Icon name="zurueck" size={10} />{t.back}</button>
      <div className="pp-acc-hero">
        <i className="pp-acc-aura" aria-hidden="true" />
        <Avatar name="Jonas" idx={ACC.idx} anteil={ACC.anteil} size={62} />
        <div className="pp-acc-kick">{t.acct}</div>
        <div className="pp-acc-name">Jonas</div>
        <div className="pp-acc-motto">{t.motto}</div>
        <div className="pp-acc-xp">
          <span><b><CountUp to={ACC.punkte} l={l} /></b> {t.pts}</span>
          <span>{t.toNext(ACC.punkte < 3500 ? (3500 - ACC.punkte).toLocaleString(l === "de" ? "de-DE" : "en-GB") : 0, next.name[l])}</span>
        </div>
        <div className="pp-acc-bar"><i style={{ "--w": ACC.anteil }} /></div>
      </div>
      <div className="pp-acc-stats">
        {t.accStats.map(([v, k], i) => <div key={k} style={{ "--i": i }}><b><CountUp to={Number(v)} l={l} ms={900 + i * 150} /></b><span>{k}</span></div>)}
      </div>
      <div className="pp-card pp-gap pp-acc-rank">
        <RankEmblem idx={ACC.idx} size={46} />
        <div><span className="pp-label">{t.yourRank}</span><b>{r.name[l]}</b><small>{r.satz[l]}</small></div>
      </div>
      <div className="pp-acc-ladder" aria-hidden="true">
        {RAENGE.map((x, i) => <RankEmblem key={x.id} idx={i} size={i === ACC.idx ? 30 : 22} locked={i > ACC.idx} />)}
      </div>
      <div className="pp-section pp-gap"><Icon name="medaille" size={11} />{t.badges}<span className="pp-acc-count">6/23</span></div>
      <div className="pp-acc-badges">
        {BADGES.map(([g, a], i) => (
          <div key={i} style={{ "--i": i }}><Medal gruppe={g} erreicht={a === 1} anteil={a} size={40} /><span>{t.badgeNames[i]}</span></div>
        ))}
      </div>
    </div>
  );
}

// Zahl hochzählen, sobald der Reiter erscheint (Fortschritt). Ohne Animation, wenn der Nutzer reduzierte Bewegung will.
function CountUp({ to, l, ms = 1100 }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (typeof window === "undefined" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { setV(to); return; }
    let raf, t0;
    const step = (t) => {
      t0 ??= t;
      const k = Math.min(1, (t - t0) / ms);
      setV(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return <>{v.toLocaleString(l === "de" ? "de-DE" : "en-US")}</>;
}

const TABS = [["heute", "heute"], ["plan", "plan"], ["fortschritt", "fortschritt"], ["kopf", "kopf"], ["kalorien", "teller"]];
// Beispiel-Rekorde je Übung: Bestwert für 1, 3 und 5 Wdh. als [Start, heute], dazu ein kurzer Verlauf
const LIFTS = [
  { stufen: { 1: [62.5, 85], 3: [57.5, 80], 5: [52.5, 75] }, verlauf: [62.5, 65, 67.5, 70, 72.5, 77.5, 80, 85] },
  { stufen: { 1: [80, 115], 3: [72.5, 105], 5: [70, 100] }, verlauf: [80, 85, 87.5, 92.5, 97.5, 102.5, 110, 115] },
  { stufen: { 1: [100, 150], 3: [92.5, 140], 5: [85, 130] }, verlauf: [100, 107.5, 112.5, 120, 127.5, 135, 142.5, 150] },
];
const WEEKS = [3, 4, 4, 2, 4, 3, 4, 2];

function WeekStrip({ t }) {
  return (
    <>
      <div className="pp-week" aria-hidden="true">
        {t.days.map((d, i) => {
          const w = PREVIEW.wochenplan[i];
          const cls = w.typ === "ruhe" ? "is-rest" : DONE[i] ? "is-done" : "";
          return (
            <div key={d} className={`pp-day ${cls}${i === H ? " is-today" : ""}`}>
              <span>{d}</span>
              <i>{FLAME_DAYS[i] && <FlameIcon an stufe={1} size={10} />}</i>
            </div>
          );
        })}
      </div>
      <div className="pp-legend" aria-hidden="true">
        <span><i className="pp-leg-train" />{t.legTrain}</span>
        <span><FlameIcon an stufe={1} size={9} />{t.legFlame}</span>
      </div>
    </>
  );
}

function FlameSheet({ t, onClose }) {
  const next = MEILENSTEINE.find((m) => m > FLAMME);
  const prev = [...MEILENSTEINE].reverse().find((m) => m <= FLAMME) || 0;
  const last7 = Array.from({ length: 7 }, (_, i) => (H - 6 + i + 7) % 7);
  return (
    <div className="pp-flame-sheet" role="dialog" aria-label={t.flameTitle}>
      <div className="pp-card-top">
        <span className="pp-label pp-label-flame"><FlameIcon an stufe={2} size={11} />{t.flameTitle}</span>
        <button type="button" className="pp-link" onClick={onClose}>{t.close}</button>
      </div>
      <div className="pp-flame-hero">
        <FlameIcon an stufe={flammenStufe(FLAMME)} size={44} />
        <div>
          <b>{FLAMME}</b> <small>{t.unit(FLAMME)}</small>
          <p>{t.flameLit}</p>
        </div>
      </div>
      <div className="pp-flame-next"><span>{t.flameNext(next, next - FLAMME)}</span><span className="pp-flame-goal"><Icon name="ziel" size={10} />{next}</span></div>
      <div className="pp-flame-bar"><span style={{ width: `${((FLAMME - prev) / (next - prev)) * 100}%` }} /></div>
      <div className="pp-label pp-gap">{t.last7}</div>
      <div className="pp-flame-days">
        {last7.map((d, i) => <div key={i} className="is-an"><i><FlameIcon an stufe={1} size={10} /></i><span>{t.days[d][0]}</span></div>)}
      </div>
      <p className="pp-note">{t.flameHow}</p>
    </div>
  );
}

// Beispielwerte für "Letztes Mal" (kg, Wiederholungen) je Übung des Tages
const PREV = [[15, 8], [22.5, 10], [40, 10], [30, 12], [10, 12], [12.5, 12], [20, 12]];
const fmt = (v, l) => Number(v).toLocaleString(l === "de" ? "de-DE" : "en-GB", { maximumFractionDigits: 1 });
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;

// Heute: Einheit ansehen, "Training starten" öffnet die Trainingsansicht mit Pausentimer (wie src/Workout.jsx)
function ScreenToday({ t, l, demo }) {
  const ex = PREVIEW.heute.uebungen;
  const [live, setLive] = useState(false);
  // Vorführung (Inszenierung): Training startet von selbst, danach haken sich zwei Sätze ab
  useEffect(() => {
    if (!demo || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const id = setTimeout(() => setLive(true), 1600);
    return () => clearTimeout(id);
  }, [demo]);
  if (live) return <LiveWorkout t={t} l={l} demo={demo} onClose={() => setLive(false)} />;
  return (
    <>
      {PREVIEW.plan.hinweis && <p className="pp-weeknote">{tx(PREVIEW.plan.hinweis, l)}</p>}
      <div className="pp-card">
        <div className="pp-card-top">
          <span className="pp-label"><span className="pp-live" />{t.todayLabel}</span>
          <span className="pp-count">{t.sets(0, ex.reduce((a, e) => a + (e.anzahl || 3), 0))}</span>
        </div>
        <div className="pp-title">{tx(PREVIEW.heute.name, l)}</div>
        <div className="pp-meta">{t.meta(ex.length, PREVIEW.heute.dauer)}</div>
        <button type="button" className="pp-start" onClick={() => setLive(true)}><Icon name="play" size={11} />{t.start}</button>
        <ul className="pp-prevlist">
          {ex.map((e, i) => (
            <li key={i}>
              <span className="pp-mod-nr">{String(i + 1).padStart(2, "0")}</span>
              <span><b>{tx(e.name, l)}</b><small>{tx(e.saetze, l)} · {t.pause(tx(e.pause, l))}{PREV[i] && <em> · {t.lastShort(`${fmt(PREV[i][0], l)} × ${PREV[i][1]}`)}</em>}</small></span>
            </li>
          ))}
        </ul>
      </div>
      <div className="pp-task pp-task-mind">
        <div className="pp-label"><Icon name="kopf" size={11} />{t.task}</div>
        <p>{tx(PREVIEW.aufgabe, l)}</p>
      </div>
    </>
  );
}

// Platz unter dem scrollenden Bildschirm (über der Reiterleiste): dort sitzt der Pausentimer wie im echten Training
// als eigene Zeile, statt über den Sätzen zu liegen.
const DockCtx = createContext(null);

// Trainingsansicht in der Vorschau: Sätze abhaken startet den Pausentimer (Beispielwerte, nichts wird gespeichert)
function LiveWorkout({ t, l, demo, onClose }) {
  const ex = PREVIEW.heute.uebungen;
  const [sets, setSets] = useState(() => ex.map((e, i) => Array.from({ length: e.anzahl || 3 }, (_, j) => (i === 0 ? { done: true, kg: PREV[0][0] + 2.5, wdh: PREV[0][1] } : i === 1 && j === 0 ? { done: true, kg: PREV[1][0], wdh: PREV[1][1] + 1 } : { done: false }))));
  const [rest, setRest] = useState(() => ({ end: Date.now() + 74000, total: 105 }));
  const [now, setNow] = useState(() => Date.now());
  const [t0] = useState(() => Date.now() - 14 * 60000 - 32000);
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(id); }, []);
  const total = sets.flat().length;
  const done = sets.flat().filter((x) => x.done).length;
  const cur = sets.findIndex((r) => r.some((x) => !x.done));
  const left = rest ? Math.max(0, Math.ceil((rest.end - now) / 1000)) : 0;
  const toggle = (i, j) => {
    setSets((st) => st.map((r, a) => (a !== i ? r : r.map((x, b) => (b !== j ? x : x.done ? { done: false } : { done: true, kg: PREV[i]?.[0] ?? null, wdh: PREV[i]?.[1] ?? 10 })))));
    if (!sets[i][j].done) setRest({ end: Date.now() + 90000, total: 90 });
  };
  const [fresh, setFresh] = useState(null);
  const tick = useRef(null);
  useEffect(() => { tick.current = () => {
    const i = sets.findIndex((r) => r.some((x) => !x.done));
    if (i < 0) return;
    const j = sets[i].findIndex((x) => !x.done);
    setFresh(`${i}-${j}`);
    toggle(i, j);
  }; });
  useEffect(() => {
    if (!demo || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const ids = [1400, 3200].map((ms) => setTimeout(() => tick.current?.(), ms));
    return () => ids.forEach(clearTimeout);
  }, [demo]);
  const show = [cur < 0 ? 0 : Math.max(0, cur - 1), cur < 0 ? 1 : cur];
  const dock = useContext(DockCtx);
  const timerEl = rest && (
        <div className={`pp-wo-timer${left === 0 ? " is-over" : ""}`}>
          <div className="pp-wo-tbar"><span style={{ width: `${Math.min(100, (left / rest.total) * 100)}%` }} /></div>
          <div className="pp-wo-tmain">
            <span><small><Icon name="stoppuhr" size={9} />{left === 0 ? t.restDone : t.restLbl}</small><b>{mmss(left)}</b></span>
            <span className="pp-wo-tbtns">
              <button type="button" onClick={() => setRest((r) => ({ ...r, end: r.end - 15000 }))}>−15</button>
              <button type="button" onClick={() => setRest((r) => ({ ...r, end: r.end + 15000, total: r.total + 15 }))}>+15</button>
              <button type="button" onClick={() => setRest(null)}>{t.skip}</button>
            </span>
          </div>
        </div>
  );
  return (
    <>
    {dock && timerEl && createPortal(timerEl, dock)}
    <div className="pp-wo">
      <div className="pp-wo-head">
        <button type="button" className="pp-wo-min" onClick={onClose} aria-label={t.minimize}><Icon name="minimieren" size={12} /></button>
        <span className="pp-wo-title"><small><span className="pp-live" />{t.running}</small><b>{tx(PREVIEW.heute.name, l)}</b></span>
        <span className="pp-wo-clock">{mmss(Math.floor((now - t0) / 1000))}</span>
      </div>
      <div className="pp-bar pp-bar-green"><span style={{ width: `${(done / total) * 100}%` }} /></div>
      <div className="pp-meta">{t.sets(done, total)}</div>
      {[...new Set(show)].map((i) => {
        const e = ex[i];
        const finished = sets[i].every((x) => x.done);
        return (
          <div key={i} className={`pp-wo-ex${i === cur ? " is-current" : ""}${finished ? " is-done" : ""}`}>
            <div className="pp-wo-name"><b>{tx(e.name, l)}</b><span>{finished ? <Icon name="haken" size={11} /> : `${sets[i].filter((x) => x.done).length}/${sets[i].length}`}</span></div>
            <div className="pp-wo-row pp-wo-th"><span>{t.set}</span><span>{t.prev}</span><span>kg</span><span>{t.reps}</span><span /></div>
            {sets[i].map((x, j) => (
              <div key={j} className={`pp-wo-row${x.done ? " is-done" : ""}${fresh === `${i}-${j}` && x.done ? " is-fresh" : ""}`}>
                <span className="pp-wo-no">{j + 1}</span>
                <span className="pp-wo-prev">{PREV[i] ? `${fmt(PREV[i][0], l)} × ${PREV[i][1]}` : "–"}</span>
                <span className={`pp-wo-in${x.done ? "" : " is-ph"}`}>{fmt(x.kg ?? PREV[i]?.[0] ?? 0, l)}</span>
                <span className={`pp-wo-in${x.done ? "" : " is-ph"}`}>{x.wdh ?? PREV[i]?.[1] ?? 10}</span>
                <button type="button" className={`pp-wo-check${x.done ? " is-on" : ""}`} aria-pressed={x.done} onClick={() => toggle(i, j)}><Icon name="haken" size={11} /></button>
              </div>
            ))}
          </div>
        );
      })}
      {dock ? null : timerEl}
    </div>
    </>
  );
}

// Rekord-Ansicht in klein (spiegelt src/RecordView.jsx): Liste mit Verlauf, antippen zeigt Hantel, Bestwert, Damals/Heute.
function PreviewRecords({ t, l }) {
  const [sel, setSel] = useState(null);
  const [stufe, setStufe] = useState(1);
  const nf = (v) => v.toLocaleString(l === "de" ? "de-DE" : "en-US");
  const name = (i) => t.lifts[i][l === "de" ? 0 : 1];
  if (sel === null) {
    return (
      <div className="pp-card pp-gap">
        <div className="pp-card-top"><span className="pp-label"><Icon name="pokal" size={11} />{t.records}</span><span className="pp-count">{t.tapLift}</span></div>
        <ul className="pp-lifts">
          {LIFTS.map((x, i) => {
            const v = x.verlauf, lo = v[0], hi = v[v.length - 1];
            const d = v.map((y, k) => `${k ? "L" : "M"}${(2 + (k / (v.length - 1)) * 40).toFixed(1)},${(16 - ((y - lo) / (hi - lo)) * 13).toFixed(1)}`).join(" ");
            return (
              <li key={i} style={{ "--i": i }}>
                <button type="button" onClick={() => { setSel(i); setStufe(1); }}>
                  <span className="pp-lift-name">{name(i)}<small>{nf(x.stufen[1][0])} → {nf(x.stufen[1][1])} kg</small></span>
                  <svg viewBox="0 0 44 18" aria-hidden="true"><path d={d} /></svg>
                  <b>+{nf(x.stufen[1][1] - x.stufen[1][0])} kg</b>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }
  const [a, b] = LIFTS[sel].stufen[stufe];
  const side = scheibenJeSeite(b), start = scheibenJeSeite(a);
  const same = start.every((p, i) => side[i] === p);
  const H = { 25: 44, 20: 44, 15: 38, 10: 32, 5: 24, 2.5: 19, 1.25: 16 }, Wd = { 25: 6, 20: 5, 15: 4.5, 10: 4, 5: 3, 2.5: 2.5, 1.25: 2 };
  let x = 34;
  const plates = side.map((p, i) => { const r = { p, x, h: H[p], w: Wd[p], neu: same && i >= start.length, i }; x += Wd[p] + 1; return r; });
  return (
    <div className="pp-card pp-gap pp-rec">
      <div className="pp-card-top">
        <button type="button" className="pp-rec-back" onClick={() => setSel(null)}><Icon name="pfeil" size={11} className="pp-flip" />{t.recBack}</button>
        <span className="pp-count">{name(sel)}</span>
      </div>
      <div className="pp-rec-stufen">
        {[1, 3, 5].map((n) => <button key={n} type="button" className={stufe === n ? "is-on" : ""} onClick={() => setStufe(n)}>{t.reps(n)}</button>)}
      </div>
      <svg className="pp-rec-bar" viewBox="0 0 160 56" aria-hidden="true" key={`${sel}_${stufe}`}>
        <rect x="14" y="26.5" width="132" height="3" rx="1.5" fill="#bdbab3" />
        {plates.map((r) => [-1, 1].map((dir) => (
          <rect key={`${dir}_${r.i}`} className={`pp-rec-plate${r.neu ? " is-new" : ""}`} style={{ "--i": r.i, "--dx": `${dir * 14}px` }}
            x={dir > 0 ? 80 + r.x : 80 - r.x - r.w} y={28 - r.h / 2} width={r.w} height={r.h} rx="1.2" />
        )))}
      </svg>
      <div className="pp-rec-label">{t.best}</div>
      <div className="pp-rec-val"><b><CountUp key={`${sel}_${stufe}`} to={b} l={l} ms={800} /></b><small>kg</small></div>
      <div className="pp-rec-up">+{nf(b - a)} kg <span>{t.sinceStart}</span></div>
      <div className="pp-rec-tn"><span>{t.then}</span><b>{nf(a)} kg × {stufe}</b></div>
      <div className="pp-rec-tn is-now"><span>{t.now}</span><b>{nf(b)} kg × {stufe}</b></div>
    </div>
  );
}

function ScreenProgress({ t, l }) {
  return (
    <>
      <div className="pp-section pp-c-progress"><Icon name="fortschritt" size={11} />{t.progress}</div>
      <div className="pp-tiles">
        {t.tiles.map(([k, v, u], i) => <div key={k} style={{ "--i": i }}><span>{k}</span><b><CountUp to={Number(v.replace(/[.,]/g, ""))} l={l} ms={900 + i * 150} /><small>{u}</small></b></div>)}
      </div>
      <div className="pp-card pp-gap">
        <div className="pp-card-top"><span className="pp-label">{t.history}</span><span className="pp-count">{t.last8}</span></div>
        <div className="pp-chart pp-chart-green" aria-hidden="true">
          {WEEKS.map((v, i) => <span key={i} style={{ height: `${(v / 4) * 100}%`, "--i": i }} className={i === WEEKS.length - 1 ? "is-last" : ""} />)}
        </div>
      </div>
      <PreviewRecords t={t} l={l} />
    </>
  );
}

// Kalorien-Reiter: Beispielperson, Ziel antippbar, gleiche Rechnung wie im echten Rechner (src/engine/kalorien.js)
export const KCAL_BEISPIEL = { geschlecht: "m", alter: 28, gewicht: 82, groesse: 181, kfa: "", alltag: "etwas", einheiten: 4, dauer: 60 };
function ScreenCalories({ t, l }) {
  const [ziel, setZiel] = useState("abnehmen");
  const k = t.kcal;
  const r = berechne({ ...KCAL_BEISPIEL, ziel });
  const nf = (n) => n.toLocaleString(l === "de" ? "de-DE" : "en-US");
  const total = Math.max(r.bedarf, r.tagesziel);
  const mk = [["protein", r.makros.eiweiss, 4], ["carbs", r.makros.kh, 4], ["fat", r.makros.fett, 9]];
  const mkSum = mk.reduce((s, [, g, f]) => s + g * f, 0);
  return (
    <>
      <div className="pp-section pp-c-kcal"><Icon name="teller" size={11} />{k.label}</div>
      <div className="pp-card pp-kcal">
        <span className="pp-label">{k.target}</span>
        <div className="pp-kcal-big"><b><CountUp key={ziel} to={r.tagesziel} l={l} ms={700} /></b><span>{k.perDay}</span></div>
        <div className="pp-kcal-who">{k.who}</div>
        <div className="pp-kcal-goals" role="group">
          {["abnehmen", "halten", "aufbauen"].map((g) => (
            <button key={g} type="button" aria-pressed={ziel === g} className={ziel === g ? "is-on" : ""} onClick={() => setZiel(g)}>{k.goals[g]}</button>
          ))}
        </div>
        <div className="pp-kcal-stack" aria-hidden="true">
          <i className="is-grund" style={{ "--w": r.grund / total }} />
          <i className="is-alltag" style={{ "--w": r.alltag / total }} />
          <i className="is-training" style={{ "--w": r.training / total }} />
          {r.anpassung > 0 && <i className="is-plus" style={{ "--w": r.anpassung / total }} />}
          {r.anpassung < 0 && <span className="pp-kcal-cut" style={{ "--w": -r.anpassung / total }} />}
        </div>
        <ul className="pp-kcal-parts">
          {["grund", "alltag", "training"].map((p) => <li key={p}><i className={`is-${p}`} />{k.parts[p]}<b>{nf(r[p])}</b></li>)}
          <li><i className="is-adj" />{k.parts.anpassung}<b>{r.anpassung > 0 ? "+" : r.anpassung < 0 ? "−" : "±"}{nf(Math.abs(r.anpassung))}</b></li>
        </ul>
      </div>
      <div className="pp-kcal-days pp-gap">
        <div><Icon name="hantel" size={11} /><span>{k.train}</span><b>{nf(r.trainingstag)}</b></div>
        <div><Icon name="mond" size={11} /><span>{k.rest}</span><b>{nf(r.ruhetag)}</b></div>
      </div>
      <div className="pp-card pp-gap">
        <div className="pp-kcal-mbar" aria-hidden="true">{mk.map(([n, g, f]) => <i key={n} className={`is-${n}`} style={{ "--w": (g * f) / mkSum }} />)}</div>
        <div className="pp-kcal-macros">
          {mk.map(([n, g]) => <div key={n} className={`is-${n}`}><i /><span>{k[n]}</span><b>{nf(g)} g</b></div>)}
        </div>
      </div>
    </>
  );
}

function ScreenMind({ t, l }) {
  const [open, setOpen] = useState(0);
  const mods = PREVIEW.module;
  const sugg = mods[0];
  return (
    <>
      <div className="pp-task pp-task-mind pp-suggest">
        <div className="pp-label"><Icon name="stern" size={11} />{t.forYou}</div>
        <p className="pp-task-title">{tx(sugg.titel, l)}</p>
        <p>{tx(sugg.untertitel, l)} · {t.read(tx(sugg.lesezeit, l))}</p>
      </div>
      <div className="pp-section pp-c-mind"><Icon name="kopf" size={11} />{t.modules}</div>
      <p className="pp-note pp-note-top">{t.modCount(mods.filter((m) => m.offen).length, PREVIEW.modulAnzahl)}</p>
      <ul className="pp-mods">
        {mods.map((m, i) => (
          <li key={i} className={m.offen ? "" : "is-locked"} style={{ "--i": i }}>
            <button type="button" disabled={!m.offen} aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
              <span className="pp-mod-nr">{String(i + 1).padStart(2, "0")}</span>
              <span className="pp-mod-main">
                <span className="pp-mod-title">{tx(m.titel, l)}</span>
                <span className="pp-mod-sub">{m.offen ? t.read(tx(m.lesezeit, l)) : t.fromDay(m.tag)}</span>
              </span>
            </button>
            {open === i && i === 0 && <div className="pp-mod-text"><Md text={tx(PREVIEW.modulAuszug, l)} /></div>}
            {open === i && i !== 0 && <div className="pp-mod-text"><p>{tx(m.untertitel, l)}</p></div>}
          </li>
        ))}
      </ul>
    </>
  );
}

// Plan-Reiter: Woche, Tag antippen, Übungen direkt sehen und über die Figur hinzufügen
function ScreenPlan({ t, l }) {
  const [sel, setSel] = useState(H);
  const [add, setAdd] = useState(false);
  const [mg, setMg] = useState("brust");
  const [openEx, setOpenEx] = useState(0);
  const p = PREVIEW.plan;
  const M = PREVIEW.muskeln;
  // Wochentage tauschen per Griff (wie im echten Plan-Reiter), nur in der Vorschau
  const [week, setWeek] = useState(() => PREVIEW.wochenplan.map((_, i) => i));
  const { listRef: weekRef, handleProps: dayHandle } = useReorder({ mode: "swap", onMove: (from, to) => { setWeek((w) => { const x = [...w]; [x[from], x[to]] = [x[to], x[from]]; return x; }); setSel(to); } });
  const day = PREVIEW.wochenplan[week[sel]];
  const isHeute = week[sel] === H;
  const bib = { muskelgruppen: M.gruppen };
  // Übungen per Griff umsortieren, wie im echten Plan-Reiter (nur in der Vorschau, nichts wird gespeichert)
  const [order, setOrder] = useState(() => PREVIEW.heute.uebungen.map((_, i) => i));
  const { listRef, handleProps } = useReorder({ onMove: (from, to) => { setOrder((o) => moveItem(o, from, to)); setOpenEx((o) => followIndex(o, from, to)); } });
  const exs = order.map((k) => PREVIEW.heute.uebungen[k]);
  return (
    <>
      <div className="pp-card">
        <span className="pp-label pp-c-plan-l"><Icon name="plan" size={11} />{t.yourPlan}</span>
        <div className="pp-title">{tx(p.split, l)}</div>
        <div className="pp-tags"><span>{t.planTag}</span><span>{t.block(p.wochen, p.deload)}</span></div>
      </div>
      <p className="pp-note pp-plan-hint">{t.tapDay}</p>
      <div className="pp-weekgrid">
      <ol className="pp-daycol" aria-hidden="true">{t.days.map((d, i) => <li key={d} className={i === H ? "is-today" : ""}>{d}</li>)}</ol>
      <ul className="pp-plan pp-plan-edit pp-daysort" ref={weekRef}>
        {week.map((k, i) => {
          const w = PREVIEW.wochenplan[k];
          return (
            <li key={i} className={`${w.typ === "ruhe" ? "is-rest" : ""}${sel === i ? " is-sel" : ""}`}>
              <button type="button" className="pp-grip pp-daygrip" aria-label={t.drag(tx(w.name, l))} {...dayHandle(i, 7)}><Icon name="griff" size={11} /></button>
              <button type="button" aria-pressed={sel === i} onClick={() => { setSel(i); setAdd(false); }}
                className={`${w.typ === "ruhe" ? "is-rest" : ""}${i === H ? " is-today" : ""}${sel === i ? " is-sel" : ""}`}>
                <span className="pp-plan-name">{tx(w.name, l)}{DONE[i] && w.typ !== "ruhe" && <Icon name="haken" size={12} className="pp-ok" />}</span>
                {w.dauer && <span className="pp-ex-load">{t.min(w.dauer)}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      </div>
      {isHeute && day.typ !== "ruhe" && (
        <div className="pp-card pp-gap pp-dayedit">
          <span className="pp-label">{t.daysLong[sel]}</span>
          <div className="pp-title">{tx(PREVIEW.heute.name, l)}</div>
          <p className="pp-drag-tip"><Icon name="griff" size={10} />{t.dragTip}</p>
          <ul className="pp-editlist" ref={listRef}>
            {exs.map((e, i) => (
              <li key={i} className={openEx === i ? "is-open" : ""}>
                <div className="pp-edittop">
                  <button type="button" className="pp-grip" aria-label={t.drag(tx(e.name, l))} {...handleProps(i, exs.length)}><Icon name="griff" size={12} /></button>
                  <button type="button" className="pp-editrow" aria-expanded={openEx === i} onClick={() => setOpenEx(openEx === i ? null : i)}>
                    <span className="pp-mod-nr">{String(i + 1).padStart(2, "0")}</span><span><b>{tx(e.name, l)}</b><small>{tx(e.saetze, l)} · {t.pause(tx(e.pause, l))}</small></span><Icon name={openEx === i ? "hoch" : "runter"} size={11} />
                  </button>
                </div>
                {openEx === i && e.mg && <MuscleFocus u={e} gruppen={M.gruppen} l={l} />}
              </li>
            ))}
          </ul>
          <button type="button" className="pp-add" aria-expanded={add} onClick={() => setAdd((v) => !v)}><Icon name="plus" size={11} />{t.add}</button>
          {add && (
            <div className="pp-mm">
              <MuscleMap bib={bib} value={mg} counts={M.anzahl} l={l} onChange={(v) => setMg(v || "brust")} />
              <ul className="pp-mm-list">
                {(M.beispiele[mg] || []).map((n, i) => <li key={i}><span>{tx(n, l)}</span><Icon name="plus" size={10} /></li>)}
              </ul>
            </div>
          )}
        </div>
      )}
    </>
  );
}

const SCREENS = { heute: ScreenToday, plan: ScreenPlan, fortschritt: ScreenProgress, kopf: ScreenMind, kalorien: ScreenCalories, konto: ScreenAccount };

// Ohne Props ist die Vorschau frei klickbar. Die Inszenierung (src/PreviewShowcase.jsx) steuert Reiter und Flamme von außen
// (tab/onTabChange, flameOpen/onFlameChange) und lässt mit `demo` Sätze von selbst abhaken.
export default function PhonePreview({ lang, tab: tabProp, onTabChange, flameOpen, onFlameChange, demo = false }) {
  const l = lang === "de" ? "de" : "en";
  const t = TEXT[l];
  const [tabOwn, setTabOwn] = useState("heute");
  const [flameOwn, setFlameOwn] = useState(false);
  const tab = tabProp ?? tabOwn;
  const flame = flameOpen ?? flameOwn;
  const setTab = (v) => { setTabOwn(v); onTabChange?.(v); };
  const setFlame = (f) => { const v = typeof f === "function" ? f(flame) : f; setFlameOwn(v); onFlameChange?.(v); };
  const Screen = SCREENS[tab];
  const tabIndex = TABS.findIndex(([id]) => id === tab);
  const bodyRef = useRef(null);
  const [dock, setDock] = useState(null);
  // Flamme öffnet sich oben im Bildschirm: dorthin zurückscrollen
  useEffect(() => { if (flame) bodyRef.current?.scrollTo({ top: 0, behavior: "smooth" }); }, [flame]);

  return (
    <div className="pp-phone" role="group" aria-label={l === "de" ? "Vorschau von Mein Bereich mit Beispieldaten" : "Preview of My Area with sample data"}>
      <DockCtx.Provider value={dock}>
      <div className="pp-screen">
        <div className="pp-status" aria-hidden="true">
          <span>9:41</span>
          <span className="pp-island" />
          <span className="pp-icons"><i /><i /><i /></span>
        </div>
        {/* Seitenkopf wie auf der echten Seite: Konto-Knopf oben rechts neben dem Menü */}
        <div className="pp-site">
          <span className="pp-logo">UNBROKEN</span>
          <button type="button" className={`pp-me${tab === "konto" ? " is-on" : ""}`} aria-label={t.meOpen} onClick={() => { setFlame(false); setTab("konto"); }} style={{ "--ra": RAENGE[ACC.idx].farbe[0] }}>
            <Avatar name="Jonas" idx={ACC.idx} anteil={ACC.anteil} size={18} /><RankEmblem idx={ACC.idx} size={12} />
          </button>
          <span className="pp-burger" aria-hidden="true"><i /></span>
        </div>
        <div className="pp-body" key={`${tab}-${demo ? 1 : 0}`} ref={bodyRef}>
          {tab === "konto" ? <ScreenAccount t={t} l={l} onBack={() => setTab("heute")} /> : <>
          <div className="pp-top">
            <div className="pp-kicker">{t.head(PREVIEW.tagNr, PREVIEW.woche)}</div>
            <div className="pp-greet">{t.greeting}</div>
            <div className="pp-sub">{tx(PREVIEW.plan.titel, l)}</div>
            <div className="pp-actions">
              <button type="button" className={`pp-chip${flame ? " is-open" : ""}`} aria-expanded={flame} onClick={() => setFlame((v) => !v)}>
                <FlameIcon an stufe={flammenStufe(FLAMME)} size={13} /><b>{FLAMME}</b><span>{t.unit(FLAMME)}</span>
              </button>
              <span className="pp-bell"><Icon name="glocke" size={11} />{t.inbox}</span>
            </div>
            <WeekStrip t={t} />
          </div>
          {flame && <FlameSheet t={t} onClose={() => setFlame(false)} />}
          <Screen t={t} l={l} demo={demo && tab === "heute"} />
          </>}
          <p className="pp-sample">{t.sample}</p>
        </div>
        <div className="pp-dock" ref={setDock} />
        <nav className={`pp-tabs${tabIndex < 0 ? " is-none" : ""}`} style={{ "--ti": Math.max(0, tabIndex) }}>
          <span className="pp-tab-glow" aria-hidden="true" />
          {TABS.map(([id, icon], i) => (
            <button key={id} type="button" data-tab={id} className={tab === id ? "is-on" : ""} aria-pressed={tab === id} onClick={() => setTab(id)}>
              <Icon name={icon} size={15} />
              <span>{t.tabs[i]}</span>
            </button>
          ))}
        </nav>
      </div>
      </DockCtx.Provider>
    </div>
  );
}
