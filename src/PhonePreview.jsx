import { useState, useEffect, useRef } from "react";

import PREVIEW from "./previewData";
import { Icon, FlameIcon } from "./Icons";
import Md from "./Md";
import "./phone-preview.css";
import { MEILENSTEINE, flammenStufe } from "./engine/flamme.js";
import MuscleMap, { MuscleFocus } from "./MuscleMap";
import { useReorder, moveItem, followIndex } from "./useReorder";

// Klickbare Handy-Vorschau von "Mein Bereich" (Startseite und Warteliste).
// Spiegelt den echten Bereich: Flamme, Wochenpunkte, vier Reiter (Heute, Plan, Fortschritt, Kopf), Satzarten,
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
    tabs: ["Heute", "Plan", "Fortschritt", "Kopf"],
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
    yourPlan: "DEIN PLAN",
    planTag: "Gym · Anfänger · 4 Tage",
    tapDay: "Tipp einen Tag an und bearbeite ihn direkt.",
    add: "Übung hinzufügen",
    dragTip: "Am Griff ziehen, um die Reihenfolge zu ändern.",
    drag: (n) => `${n} verschieben`,
    pickMuscle: "Tipp einen Muskel an",
    exCount: (n) => `${n} Übungen`,
    block: (w, d) => `${w}-Wochen-Block · Entlastung in Woche ${d}`,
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
    tabs: ["Today", "Plan", "Progress", "Mind"],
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
    yourPlan: "YOUR PLAN",
    planTag: "Gym · Beginner · 4 days",
    tapDay: "Tap a day and edit it right away.",
    add: "Add exercise",
    dragTip: "Drag the handle to change the order.",
    drag: (n) => `Move ${n}`,
    pickMuscle: "Tap a muscle",
    exCount: (n) => `${n} exercises`,
    block: (w, d) => `${w}-week block · deload in week ${d}`,
    sample: "Sample data",
  },
};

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

const TABS = [["heute", "heute"], ["plan", "plan"], ["fortschritt", "fortschritt"], ["kopf", "kopf"]];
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

function ScreenToday({ t, l, demo }) {
  const ex = PREVIEW.heute.uebungen;
  const [sets, setSets] = useState(initialSets);
  const [fresh, setFresh] = useState(null);
  // Vorführung: ein unsichtbarer Finger hakt nacheinander ein paar offene Sätze ab
  useEffect(() => {
    if (!demo || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let n = 0;
    const id = setInterval(() => {
      if (++n > 4) { clearInterval(id); return; }
      setSets((st) => {
        for (let i = 0; i < st.length; i++) {
          const j = st[i].findIndex((s) => !s.done && s.art !== "warm");
          if (j >= 0) { setFresh(`${i}-${j}`); return st.map((row, a) => (a !== i ? row : row.map((s, b) => (b === j ? { ...s, done: true } : s)))); }
        }
        return st;
      });
    }, 1500);
    return () => clearInterval(id);
  }, [demo]);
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
            <li key={i} className={`pp-exr${finished ? " is-done" : ""}`} style={{ "--i": i }}>
              <div className="pp-ex-name">{tx(e.name, l)}</div>
              <div className="pp-ex-sets">{tx(e.saetze, l)}</div>
              <div className="pp-setrow">
                {sets[i].map((s, j) => {
                  const label = s.art === "warm" ? null : ++nr;
                  return (
                    <button key={j} type="button" aria-pressed={s.done}
                      className={`pp-set${s.done ? " is-on" : ""}${s.art === "drop" ? " is-drop" : ""}${fresh === `${i}-${j}` ? " is-fresh" : ""}`}
                      data-art={s.art === "warm" ? t.warm : s.art === "drop" ? t.drop : undefined}
                      onClick={() => { setFresh(`${i}-${j}`); toggle(i, j); }}>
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

function ScreenProgress({ t, l }) {
  const min = 60, max = 75;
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
      <div className="pp-card pp-gap">
        <div className="pp-card-top"><span className="pp-label"><Icon name="pokal" size={11} />{t.records}</span><span className="pp-delta">+10 kg</span></div>
        <div className="pp-meta">{t.lift}</div>
        <div className="pp-chart pp-chart-small" aria-hidden="true">
          {BENCH.map((v, i) => <span key={i} style={{ height: `${((v - min) / (max - min)) * 100}%`, "--i": i }} className={i === BENCH.length - 1 ? "is-last" : ""} />)}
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
  const day = PREVIEW.wochenplan[sel];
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
      <ul className="pp-plan pp-plan-edit">
        {PREVIEW.wochenplan.map((w, i) => (
          <li key={i} style={{ "--i": i }}>
            <button type="button" aria-pressed={sel === i} onClick={() => { setSel(i); setAdd(false); }}
              className={`${w.typ === "ruhe" ? "is-rest" : ""}${i === H ? " is-today" : ""}${sel === i ? " is-sel" : ""}`}>
              <span className="pp-plan-day">{t.days[i]}</span>
              <span className="pp-plan-name">{tx(w.name, l)}{DONE[i] && <Icon name="haken" size={12} className="pp-ok" />}</span>
              {w.dauer && <span className="pp-ex-load">{t.min(w.dauer)}</span>}
            </button>
          </li>
        ))}
      </ul>
      {sel === H && day.typ !== "ruhe" && (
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

const SCREENS = { heute: ScreenToday, plan: ScreenPlan, fortschritt: ScreenProgress, kopf: ScreenMind };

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
  // Flamme öffnet sich oben im Bildschirm: dorthin zurückscrollen
  useEffect(() => { if (flame) bodyRef.current?.scrollTo({ top: 0, behavior: "smooth" }); }, [flame]);

  return (
    <div className="pp-phone" role="group" aria-label={l === "de" ? "Vorschau von Mein Bereich mit Beispieldaten" : "Preview of My Area with sample data"}>
      <div className="pp-screen">
        <div className="pp-status" aria-hidden="true">
          <span>9:41</span>
          <span className="pp-island" />
          <span className="pp-icons"><i /><i /><i /></span>
        </div>
        <div className="pp-body" key={tab} ref={bodyRef}>
          <div className="pp-top">
            <div className="pp-kicker">{t.head(PREVIEW.tagNr, PREVIEW.woche)}</div>
            <div className="pp-greet">{t.greeting}</div>
            <div className="pp-sub">{tx(PREVIEW.plan.titel, l)}</div>
            <div className="pp-actions">
              <button type="button" className={`pp-chip${flame ? " is-open" : ""}`} aria-expanded={flame} onClick={() => setFlame((v) => !v)}>
                <FlameIcon an stufe={flammenStufe(FLAMME)} size={13} /><b>{FLAMME}</b><span>{t.unit(FLAMME)}</span>
              </button>
              <span className="pp-bell"><Icon name="glocke" size={11} />{t.inbox}</span>
              <span className="pp-gear" aria-hidden="true"><Icon name="zahnrad" size={11} /></span>
            </div>
            <WeekStrip t={t} />
          </div>
          {flame && <FlameSheet t={t} onClose={() => setFlame(false)} />}
          <Screen t={t} l={l} demo={demo && tab === "heute"} />
          <p className="pp-sample">{t.sample}</p>
        </div>
        <nav className="pp-tabs" style={{ "--ti": tabIndex }}>
          <span className="pp-tab-glow" aria-hidden="true" />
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
