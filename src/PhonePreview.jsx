import { useState } from "react";

// Klickbare Handy-Vorschau von "Mein Bereich".
// Alle Inhalte sind BEISPIELDATEN und werden später durch echte Inhalte ersetzt.
const DATA = {
  de: {
    greeting: "Guten Abend, Max",
    sub: "Heute steht Oberkörper an. Tag 14 ohne Ausrede.",
    streakUnit: "Tage",
    days: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"],
    todayLabel: "HEUTE",
    workout: "Oberkörper A",
    workoutMeta: "5 Übungen · ca. 50 Min",
    exercises: [
      { name: "Bankdrücken", sets: "4 × 6–8", load: "72,5 kg" },
      { name: "Klimmzüge", sets: "4 × 6–8", load: "Körpergewicht" },
      { name: "Schulterdrücken", sets: "3 × 8–10", load: "24 kg" },
      { name: "Rudern am Kabel", sets: "3 × 10–12", load: "55 kg" },
      { name: "Liegestütze", sets: "2 × max", load: "Stufe 3/5" },
    ],
    weekTitle: "DEINE WOCHE",
    weekPlan: [
      ["Mo", "Unterkörper A", "done"],
      ["Di", "Oberkörper A", "done"],
      ["Mi", "Pause", "rest"],
      ["Do", "Oberkörper A", "today"],
      ["Fr", "Unterkörper B", "open"],
      ["Sa", "Pause", "rest"],
      ["So", "Pause", "rest"],
    ],
    restNote: "Pausen sind eingeplant. Sie brechen deine Serie nicht.",
    progressTitle: "FORTSCHRITT",
    progressLift: "Bankdrücken · 8 Wochen",
    progressDelta: "+10 kg",
    stats: [["31", "Einheiten"], ["14", "Tage Serie"], ["92 %", "Plan erfüllt"]],
    recentTitle: "LETZTE EINHEITEN",
    recent: [["Di", "Oberkörper A", "48 Min"], ["Mo", "Unterkörper A", "55 Min"], ["Fr", "Unterkörper B", "52 Min"]],
    tabs: ["Heute", "Woche", "Fortschritt"],
    done: "erledigt",
  },
  en: {
    greeting: "Good evening, Max",
    sub: "Upper body today. Day 14, no excuses.",
    streakUnit: "days",
    days: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
    todayLabel: "TODAY",
    workout: "Upper body A",
    workoutMeta: "5 exercises · approx. 50 min",
    exercises: [
      { name: "Bench press", sets: "4 × 6–8", load: "72.5 kg" },
      { name: "Pull-ups", sets: "4 × 6–8", load: "Bodyweight" },
      { name: "Overhead press", sets: "3 × 8–10", load: "24 kg" },
      { name: "Cable row", sets: "3 × 10–12", load: "55 kg" },
      { name: "Push-ups", sets: "2 × max", load: "Level 3/5" },
    ],
    weekTitle: "YOUR WEEK",
    weekPlan: [
      ["Mo", "Lower body A", "done"],
      ["Tu", "Upper body A", "done"],
      ["We", "Rest", "rest"],
      ["Th", "Upper body A", "today"],
      ["Fr", "Lower body B", "open"],
      ["Sa", "Rest", "rest"],
      ["Su", "Rest", "rest"],
    ],
    restNote: "Rest days are planned. They don't break your streak.",
    progressTitle: "PROGRESS",
    progressLift: "Bench press · 8 weeks",
    progressDelta: "+10 kg",
    stats: [["31", "sessions"], ["14", "day streak"], ["92 %", "plan done"]],
    recentTitle: "RECENT SESSIONS",
    recent: [["Tu", "Upper body A", "48 min"], ["Mo", "Lower body A", "55 min"], ["Fr", "Lower body B", "52 min"]],
    tabs: ["Today", "Week", "Progress"],
    done: "done",
  },
};

const WEEK_STATE = ["done", "done", "rest", "today", "open", "open", "open"];
const BENCH = [62.5, 62.5, 65, 65, 67.5, 70, 70, 72.5];

function Check({ on }) {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      {on && <path d="M2.5 6.2l2.3 2.3 4.7-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}

function ScreenToday({ t }) {
  const [checked, setChecked] = useState([true, true, false, false, false]);
  const count = checked.filter(Boolean).length;
  return (
    <>
      <div className="pp-head">
        <div>
          <div className="pp-greet">{t.greeting}</div>
          <div className="pp-sub">{t.sub}</div>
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
          <span className="pp-count">{count}/{t.exercises.length} {t.done}</span>
        </div>
        <div className="pp-title">{t.workout}</div>
        <div className="pp-meta">{t.workoutMeta}</div>
        <div className="pp-bar"><span style={{ width: `${(count / t.exercises.length) * 100}%` }} /></div>
      </div>

      <ul className="pp-list">
        {t.exercises.map((ex, i) => (
          <li key={ex.name}>
            <button
              type="button"
              className={`pp-ex${checked[i] ? " is-on" : ""}`}
              aria-pressed={checked[i]}
              onClick={() => setChecked((c) => c.map((v, j) => (j === i ? !v : v)))}
            >
              <span className="pp-box"><Check on={checked[i]} /></span>
              <span className="pp-ex-main">
                <span className="pp-ex-name">{ex.name}</span>
                <span className="pp-ex-sets">{ex.sets}</span>
              </span>
              <span className="pp-ex-load">{ex.load}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function ScreenWeek({ t }) {
  return (
    <>
      <div className="pp-section">{t.weekTitle}</div>
      <ul className="pp-plan">
        {t.weekPlan.map(([d, name, state]) => (
          <li key={d} className={`is-${state}`}>
            <span className="pp-plan-day">{d}</span>
            <span className="pp-plan-name">{name}</span>
            <span className="pp-plan-dot" />
          </li>
        ))}
      </ul>
      <p className="pp-note">{t.restNote}</p>
    </>
  );
}

function ScreenProgress({ t }) {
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
        {t.recent.map(([d, name, dur]) => (
          <li key={d + name} className="is-done">
            <span className="pp-plan-day">{d}</span>
            <span className="pp-plan-name">{name}</span>
            <span className="pp-ex-load">{dur}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function PhonePreview({ lang }) {
  const t = DATA[lang === "de" ? "de" : "en"];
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
          <Screen t={t} />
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
