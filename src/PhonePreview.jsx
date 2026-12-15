import { useState } from "react";

import PREVIEW from "./previewData";
import { Icon, FlameIcon } from "./Icons";
import Md from "./Md";
import "./phone-preview.css";
import { MEILENSTEINE, flammenStufe } from "./engine/flamme.js";

// Klickbare Handy-Vorschau von "Mein Bereich" (Startseite und Warteliste).
// Spiegelt den echten Bereich: Flamme, Wochenpunkte, Reiter mit Farben, Satzarten, Fortschritt, Kopf, Plan.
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
    tabs: ["Heute", "Woche", "Fortschritt", "Kopf", "Plan"],
    todayLabel: "HEUTE",
    sets: (a, b) => `${a}/${b} Sätze`,
    meta: (n, min) => `${n} Übungen · ca. ${min} Min`,
    pause: (p) => `Pause ${p}`,
    warm: "A", drop: "D",
    legend: ["A = Aufwärmsatz", "D = Dropsatz", "Bis zum Muskelversagen"],
    task: "AUFGABE FÜR DEN KOPF",
    flameTitle: "DEINE FLAMME",
    flameLit: "Heute angezündet. Komm morgen wieder, dann wächst sie.",
    flameNext: (n, r) => `Noch ${r} ${r === 1 ? "Tag" : "Tage"} bis ${n}`,
    flameHow: "Jeder Tag, an dem du Mein Bereich öffnest, zählt. Ruhetage auch.",
    last7: "LETZTE 7 TAGE",
    close: "Schließen",
    week: "DEINE WOCHE",
    weekTip: "Ruhetage sind eingeplant. Deine Flamme brennt trotzdem weiter.",
    rest: "Ruhetag",
    min: (m) => `~${m} Min`,
    forYou: "DIESE WOCHE FÜR DICH",
    read: (n) => `${n} Min lesen`,
    progress: "DIESE WOCHE",
    tiles: [["EINHEITEN", "2", "/4"], ["SÄTZE", "31", ""], ["VOLUMEN", "4.820", " kg"], ["SERIE", "11", " Tage"]],
    history: "VERLAUF",
    last8: "Letzte 8 Wochen",
    records: "REKORDE",
    lift: "Bankdrücken · 8 Wochen",
    modules: "MENTAL-MODULE",
    modCount: (a, b) => `${a} von ${b} offen · alle 3 Tage ein neues`,
    fromDay: (n) => `ab Tag ${n}`,
    howTrain: "WIE WILLST DU TRAINIEREN?",
    modes: [["Fertige Vorlage", "Einer der 30 Pläne, passend zu Ausstattung, Level und Tagen."], ["Selbst bauen", "Trainingstage und Übungen aus über 400 Übungen selbst zusammenstellen."]],
    yourPlan: "DEIN PLAN",
    block: (w, d) => `${w}-Wochen-Block · Entlastung in Woche ${d}`,
    adapt: "PLAN PASST SICH AN",
    adaptText: "Zu schwer gemeldet, Schmerz oder ein verpasster Tag: Dein Plan reagiert und sagt dir, was sich geändert hat.",
    sample: "Beispieldaten",
  },
  en: {
    head: (d, w) => `DAY ${d} · WEEK ${w}`,
    greeting: "Good evening.",
    unit: (n) => (n === 1 ? "day" : "days"),
    inbox: "Inbox",
    days: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
    daysLong: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    legTrain: "Training", legFlame: "Flame",
    tabs: ["Today", "Week", "Progress", "Mind", "Plan"],
    todayLabel: "TODAY",
    sets: (a, b) => `${a}/${b} sets`,
    meta: (n, min) => `${n} exercises · approx. ${min} min`,
    pause: (p) => `Rest ${p}`,
    warm: "W", drop: "D",
    legend: ["W = Warm-up set", "D = Drop set", "To failure"],
    task: "TASK FOR YOUR MIND",
    flameTitle: "YOUR FLAME",
    flameLit: "Lit today. Come back tomorrow and it grows.",
    flameNext: (n, r) => `${r} more ${r === 1 ? "day" : "days"} to ${n}`,
    flameHow: "Every day you open My Area counts. Rest days too.",
    last7: "LAST 7 DAYS",
    close: "Close",
    week: "YOUR WEEK",
    weekTip: "Rest days are planned. Your flame keeps burning.",
    rest: "Rest day",
    min: (m) => `~${m} min`,
    forYou: "THIS WEEK FOR YOU",
    read: (n) => `${n} min read`,
    progress: "THIS WEEK",
    tiles: [["SESSIONS", "2", "/4"], ["SETS", "31", ""], ["VOLUME", "4,820", " kg"], ["STREAK", "11", " days"]],
    history: "HISTORY",
    last8: "Last 8 weeks",
    records: "RECORDS",
    lift: "Bench press · 8 weeks",
    modules: "MENTAL MODULES",
    modCount: (a, b) => `${a} of ${b} open · a new one every 3 days`,
    fromDay: (n) => `from day ${n}`,
    howTrain: "HOW DO YOU WANT TO TRAIN?",
    modes: [["Ready-made plan", "One of 30 plans, matched to equipment, level and days."], ["Build your own", "Put together training days from more than 400 exercises."]],
    yourPlan: "YOUR PLAN",
    block: (w, d) => `${w}-week block · deload in week ${d}`,
    adapt: "YOUR PLAN ADAPTS",
    adaptText: "Too hard, pain or a missed day: your plan reacts and tells you what changed.",
    sample: "Sample data",
  },
};

const TABS = [["heute", "heute"], ["woche", "woche"], ["fortschritt", "fortschritt"], ["kopf", "kopf"], ["plan", "plan"]];
const BENCH = [62.5, 62.5, 65, 65, 67.5, 70, 70, 72.5];
const WEEKS = [3, 4, 4, 2, 4, 3, 4, 2];

// Beispielsätze für "Heute": Satzarten wie im echten Bereich (Aufwärmen, normal, Drop, Versagen).
function initialSets() {
  return PREVIEW.heute.uebungen.map((u, i) => {
    const normal = Array.from({ length: u.anzahl || 3 }, () => ({ art: "normal", done: false }));
    if (i === 0) return [{ art: "warm", done: true }, { art: "warm", done: true }, ...normal.map((s) => ({ ...s, done: true }))];
    if (i === 1) return normal.map((s, j) => ({ ...s, done: j < 2, failure: j === 1 }));
    if (i === 3) return [...normal, { art: "drop", done: false }];
    return normal;
  });
}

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

function ScreenToday({ t, l }) {
  const ex = PREVIEW.heute.uebungen;
  const [sets, setSets] = useState(initialSets);
  const all = sets.flat().filter((s) => s.art !== "warm");
  const done = all.filter((s) => s.done).length;
  const toggle = (i, j) => setSets((st) => st.map((row, a) => (a !== i ? row : row.map((s, b) => (b === j ? { ...s, done: !s.done } : s)))));
  let nr = 0;
  return (
    <>
      {PREVIEW.plan.hinweis && <p className="pp-weeknote">{tx(PREVIEW.plan.hinweis, l)}</p>}
      <div className="pp-card">
        <div className="pp-card-top">
          <span className="pp-label"><span className="pp-live" />{t.todayLabel}</span>
          <span className="pp-count">{t.sets(done, all.length)}</span>
        </div>
        <div className="pp-title">{tx(PREVIEW.heute.name, l)}</div>
        <div className="pp-meta">{t.meta(ex.length, PREVIEW.heute.dauer)}</div>
        <div className="pp-bar"><span style={{ width: `${(done / all.length) * 100}%` }} /></div>
      </div>
      <ul className="pp-list">
        {ex.map((e, i) => {
          nr = 0;
          const finished = sets[i].every((s) => s.done);
          return (
            <li key={i} className={`pp-exr${finished ? " is-done" : ""}`}>
              <div className="pp-ex-name">{tx(e.name, l)}</div>
              <div className="pp-ex-sets">{tx(e.saetze, l)}</div>
              <div className="pp-setrow">
                {sets[i].map((s, j) => {
                  const label = s.art === "warm" ? null : ++nr;
                  return (
                    <button key={j} type="button" aria-pressed={s.done}
                      className={`pp-set${s.done ? " is-on" : ""}${s.art === "drop" ? " is-drop" : ""}`}
                      data-art={s.art === "warm" ? t.warm : s.art === "drop" ? t.drop : undefined}
                      onClick={() => toggle(i, j)}>
                      {s.failure && <em className="pp-fail" />}
                      {label ?? "·"}
                    </button>
                  );
                })}
                <span className="pp-ex-load">{t.pause(tx(e.pause, l))}</span>
              </div>
              {i === 0 && (
                <div className="pp-setlegend"><span>{t.legend[0]}</span><span>{t.legend[1]}</span><span><em className="pp-fail" />{t.legend[2]}</span></div>
              )}
            </li>
          );
        })}
      </ul>
      <div className="pp-task pp-task-mind">
        <div className="pp-label"><Icon name="kopf" size={11} />{t.task}</div>
        <p>{tx(PREVIEW.aufgabe, l)}</p>
      </div>
    </>
  );
}

function ScreenWeek({ t, l }) {
  const mod = PREVIEW.module[0];
  return (
    <>
      <div className="pp-section pp-c-week"><Icon name="woche" size={11} />{t.week}</div>
      <ul className="pp-plan">
        {PREVIEW.wochenplan.map((w, i) => (
          <li key={i} className={`${w.typ === "ruhe" ? "is-rest" : ""}${i === H ? " is-today" : ""}`}>
            <span className="pp-plan-day">{t.daysLong[i]}</span>
            <Icon name={w.typ === "ruhe" ? "mond" : "hantel"} size={12} className="pp-plan-ico" />
            <span className="pp-plan-name">{tx(w.name, l)}{DONE[i] && <Icon name="haken" size={12} className="pp-ok" />}</span>
            {w.dauer && <span className="pp-ex-load">{t.min(w.dauer)}</span>}
          </li>
        ))}
      </ul>
      <p className="pp-note">{t.weekTip}</p>
      <div className="pp-task pp-task-mind">
        <div className="pp-label"><Icon name="stern" size={11} />{t.forYou}</div>
        <p className="pp-task-title">{tx(mod.titel, l)}</p>
        <p>{tx(mod.untertitel, l)} · {t.read(tx(mod.lesezeit, l))}</p>
      </div>
    </>
  );
}

function ScreenProgress({ t }) {
  const min = 60, max = 75;
  return (
    <>
      <div className="pp-section pp-c-progress"><Icon name="fortschritt" size={11} />{t.progress}</div>
      <div className="pp-tiles">
        {t.tiles.map(([k, v, u]) => <div key={k}><span>{k}</span><b>{v}<small>{u}</small></b></div>)}
      </div>
      <div className="pp-card pp-gap">
        <div className="pp-card-top"><span className="pp-label">{t.history}</span><span className="pp-count">{t.last8}</span></div>
        <div className="pp-chart pp-chart-green" aria-hidden="true">
          {WEEKS.map((v, i) => <span key={i} style={{ height: `${(v / 4) * 100}%` }} className={i === WEEKS.length - 1 ? "is-last" : ""} />)}
        </div>
      </div>
      <div className="pp-card pp-gap">
        <div className="pp-card-top"><span className="pp-label"><Icon name="pokal" size={11} />{t.records}</span><span className="pp-delta">+10 kg</span></div>
        <div className="pp-meta">{t.lift}</div>
        <div className="pp-chart pp-chart-small" aria-hidden="true">
          {BENCH.map((v, i) => <span key={i} style={{ height: `${((v - min) / (max - min)) * 100}%` }} className={i === BENCH.length - 1 ? "is-last" : ""} />)}
        </div>
      </div>
    </>
  );
}

function ScreenMind({ t, l }) {
  const [open, setOpen] = useState(0);
  const mods = PREVIEW.module;
  return (
    <>
      <div className="pp-section pp-c-mind"><Icon name="kopf" size={11} />{t.modules}</div>
      <p className="pp-note pp-note-top">{t.modCount(mods.filter((m) => m.offen).length, PREVIEW.modulAnzahl)}</p>
      <ul className="pp-mods">
        {mods.map((m, i) => (
          <li key={i} className={m.offen ? "" : "is-locked"}>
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

function ScreenPlan({ t, l }) {
  const [mode, setMode] = useState(0);
  const p = PREVIEW.plan;
  return (
    <>
      <div className="pp-section pp-c-plan"><Icon name="plan" size={11} />{t.howTrain}</div>
      <div className="pp-modes">
        {t.modes.map(([a, b], i) => (
          <button key={i} type="button" aria-pressed={mode === i} className={mode === i ? "is-on" : ""} onClick={() => setMode(i)}>
            <b>{a}</b><span>{b}</span>
          </button>
        ))}
      </div>
      <div className="pp-card pp-gap">
        <span className="pp-label">{t.yourPlan}</span>
        <div className="pp-title">{tx(p.split, l)}</div>
        <p className="pp-meta pp-lh">{tx(p.begruendung, l)}</p>
        <p className="pp-meta pp-strong">{t.block(p.wochen, p.deload)}</p>
      </div>
      <div className="pp-task pp-task-plan">
        <div className="pp-label"><Icon name="einstellungen" size={11} />{t.adapt}</div>
        <p>{t.adaptText}</p>
      </div>
    </>
  );
}

const SCREENS = { heute: ScreenToday, woche: ScreenWeek, fortschritt: ScreenProgress, kopf: ScreenMind, plan: ScreenPlan };

export default function PhonePreview({ lang }) {
  const l = lang === "de" ? "de" : "en";
  const t = TEXT[l];
  const [tab, setTab] = useState("heute");
  const [flame, setFlame] = useState(false);
  const Screen = SCREENS[tab];

  return (
    <div className="pp-phone" role="group" aria-label={l === "de" ? "Vorschau von Mein Bereich mit Beispieldaten" : "Preview of My Area with sample data"}>
      <div className="pp-screen">
        <div className="pp-status" aria-hidden="true">
          <span>9:41</span>
          <span className="pp-island" />
          <span className="pp-icons"><i /><i /><i /></span>
        </div>
        <div className="pp-body" key={tab}>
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
          <Screen t={t} l={l} />
          <p className="pp-sample">{t.sample}</p>
        </div>
        <nav className="pp-tabs">
          {TABS.map(([id, icon], i) => (
            <button key={id} type="button" data-tab={id} className={tab === id ? "is-on" : ""} aria-pressed={tab === id} onClick={() => setTab(id)}>
              <Icon name={icon} size={15} />
              <span>{t.tabs[i]}</span>
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}
