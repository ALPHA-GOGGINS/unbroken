import { useState } from "react";

import PREVIEW from "./previewData";

// Klickbare Handy-Vorschau von "Mein Bereich".
// Plan, Übungen, Wochenmuster und Tagesaufgabe kommen echt aus content/v4
// (über src/previewData.js). Serie und Fortschritt sind Beispielwerte.
const tx = (v, l) => (v && typeof v === "object" ? v[l] ?? v.de : v);

const TEXT = {
  de: {
    greeting: "Guten Abend",
    sub: (name) => `Heute steht ${name} an. Tag 14 ohne Ausrede.`,
    streakUnit: "Tage",
    days: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"],
    todayLabel: "HEUTE",
    meta: (n, min) => `${n} Übungen · ca. ${min} Min`,
    taskLabel: "KOPF · AUFGABE HEUTE",
    weekTitle: "DEINE WOCHE",
    restNote: "Ruhetage sind eingeplant. Sie brechen deine Serie nicht.",
    moduleLabel: "MENTAL-MODUL DIESER WOCHE",
    progressTitle: "FORTSCHRITT",
    progressLift: "Bankdrücken · 8 Wochen",
    progressDelta: "+10 kg",
    stats: [["31", "Einheiten"], ["14", "Tage Serie"], ["92 %", "Plan erfüllt"]],
    recentTitle: "LETZTE EINHEITEN",
    recent: [["Di", 0, "48 Min"], ["Mo", 1, "52 Min"], ["Fr", 4, "50 Min"]],
    tabs: ["Heute", "Woche", "Fortschritt"],
    done: "erledigt",
  },
  en: {
    greeting: "Good evening",
    sub: (name) => `${name} today. Day 14, no excuses.`,
    streakUnit: "days",
    days: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
    todayLabel: "TODAY",
    meta: (n, min) => `${n} exercises · approx. ${min} min`,
    taskLabel: "MIND · TODAY'S TASK",
    weekTitle: "YOUR WEEK",
    restNote: "Rest days are planned. They don't break your streak.",
    moduleLabel: "MENTAL MODULE THIS WEEK",
    progressTitle: "PROGRESS",
    progressLift: "Bench press · 8 weeks",
    progressDelta: "+10 kg",
    stats: [["31", "sessions"], ["14", "day streak"], ["92 %", "plan done"]],
    recentTitle: "RECENT SESSIONS",
    recent: [["Tu", 0, "48 min"], ["Mo", 1, "52 min"], ["Fr", 4, "50 min"]],
    tabs: ["Today", "Week", "Progress"],
    done: "done",
  },
};

const WEEK_STATE = PREVIEW.woche.map((w, i) =>
  w.typ === "ruhe" ? "rest" : i < PREVIEW.heuteIndex ? "done" : i === PREVIEW.heuteIndex ? "today" : "open");
const BENCH = [62.5, 62.5, 65, 65, 67.5, 70, 70, 72.5];

function Check({ on }) {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      {on && <path d="M2.5 6.2l2.3 2.3 4.7-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}

function ScreenToday({ t, l }) {
  const ex = PREVIEW.heute.uebungen;
  const [checked, setChecked] = useState(() => ex.map((_, i) => i < 2));
  const count = checked.filter(Boolean).length;
  const name = tx(PREVIEW.heute.name, l);
  return (
    <>
      <div className="pp-head">
        <div>
          <div className="pp-greet">{t.greeting}</div>
          <div className="pp-sub">{t.sub(name)}</div>
        </div>
        <div className="pp-streak"><b>14</b> {t.streakUnit}</div>
      </div>

      <div className="pp-week" aria-hidden="true">
        {t.days.map((d, i) => (
          <div key={d} className={`pp-day is-${WEEK_STATE[i]}`}>
            <span>{d}</span><i />
          </div>
        ))}
      </div>

      <div className="pp-card">
        <div className="pp-card-top">
          <span className="pp-label"><span className="pp-live" />{t.todayLabel}</span>
          <span className="pp-count">{count}/{ex.length} {t.done}</span>
        </div>
        <div className="pp-title">{name}</div>
        <div className="pp-meta">{t.meta(ex.length, PREVIEW.heute.dauer)}</div>
        <div className="pp-bar"><span style={{ width: `${(count / ex.length) * 100}%` }} /></div>
      </div>

      <ul className="pp-list">
        {ex.map((e, i) => (
          <li key={i}>
            <button
              type="button"
              className={`pp-ex${checked[i] ? " is-on" : ""}`}
              aria-pressed={checked[i]}
              onClick={() => setChecked((c) => c.map((v, j) => (j === i ? !v : v)))}
            >
              <span className="pp-box"><Check on={checked[i]} /></span>
              <span className="pp-ex-main">
                <span className="pp-ex-name">{tx(e.name, l)}</span>
                <span className="pp-ex-sets">{tx(e.saetze, l)}</span>
              </span>
              <span className="pp-ex-load">{tx(e.pause, l)}</span>
            </button>
          </li>
        ))}
      </ul>

      <div className="pp-task">
        <div className="pp-label">{t.taskLabel}</div>
        <p>{tx(PREVIEW.aufgabe, l)}</p>
      </div>
    </>
  );
}

function ScreenWeek({ t, l }) {
  return (
    <>
      <div className="pp-section">{t.weekTitle}</div>
      <div className="pp-meta pp-plan-title">{tx(PREVIEW.plan.titel, l)}</div>
      <ul className="pp-plan">
        {PREVIEW.woche.map((w, i) => (
          <li key={i} className={`is-${WEEK_STATE[i]}`}>
            <span className="pp-plan-day">{t.days[i]}</span>
            <span className="pp-plan-name">{tx(w.name, l)}</span>
            <span className="pp-plan-dot" />
          </li>
        ))}
      </ul>
      <p className="pp-note">{t.restNote}</p>
      <div className="pp-task">
        <div className="pp-label">{t.moduleLabel}</div>
        <p className="pp-task-title">{tx(PREVIEW.modul.titel, l)}</p>
        <p>{tx(PREVIEW.modul.untertitel, l)}</p>
      </div>
    </>
  );
}

function ScreenProgress({ t, l }) {
  const min = 60, max = 75;
  return (
    <>
      <div className="pp-section">{t.progressTitle}</div>
      <div className="pp-card">
        <div className="pp-card-top">
          <span className="pp-meta">{t.progressLift}</span>
          <span className="pp-delta">{t.progressDelta}</span>
        </div>
        <div className="pp-chart" aria-hidden="true">
          {BENCH.map((v, i) => (
            <span key={i} style={{ height: `${((v - min) / (max - min)) * 100}%` }} className={i === BENCH.length - 1 ? "is-last" : ""} />
          ))}
        </div>
      </div>
      <div className="pp-stats">
        {t.stats.map(([v, l]) => (
          <div key={l}><b>{v}</b><span>{l}</span></div>
        ))}
      </div>
      <div className="pp-section pp-section-gap">{t.recentTitle}</div>
      <ul className="pp-plan">
        {t.recent.map(([d, idx, dur]) => (
          <li key={d} className="is-done">
            <span className="pp-plan-day">{d}</span>
            <span className="pp-plan-name">{tx(PREVIEW.woche[idx].name, l)}</span>
            <span className="pp-ex-load">{dur}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function PhonePreview({ lang }) {
  const l = lang === "de" ? "de" : "en";
  const t = TEXT[l];
  const [tab, setTab] = useState(0);
  const Screen = [ScreenToday, ScreenWeek, ScreenProgress][tab];

  return (
    <div className="pp-phone" role="group" aria-label={lang === "de" ? "Vorschau von Mein Bereich mit Beispieldaten" : "Preview of My Area with sample data"}>
      <div className="pp-screen">
        <div className="pp-status" aria-hidden="true">
          <span>9:41</span>
          <span className="pp-island" />
          <span className="pp-icons"><i /><i /><i /></span>
        </div>
        <div className="pp-body" key={tab}>
          <Screen t={t} l={l} />
        </div>
        <nav className="pp-tabs">
          {t.tabs.map((name, i) => (
            <button key={name} type="button" className={i === tab ? "is-on" : ""} aria-pressed={i === tab} onClick={() => setTab(i)}>
              {name}
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}
