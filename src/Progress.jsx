import { useMemo, useState } from "react";
import { UEBUNGEN } from "./engine/uebungsnamen.js";
import { periodStats, personalRecords, milestones, consistencyGrid, liftOverview } from "./engine/stats.js";
import { diffDays } from "./engine/dates.js";
import { Medal } from "./Rang";
import { Icon } from "./Icons";
import RecordView from "./RecordView";
import "./progress.css";

// Fortschritts-Dashboard: Woche/Monat, Verlauf, Beständigkeit, persönliche Rekorde, Abzeichen-Stand (Details im Konto).
// Rechnet alles aus den geloggten Einheiten (training_sessions), braucht keine eigene Tabelle.

const T = {
  de: {
    week: "Woche", month: "Monat",
    thisWeek: "DIESE WOCHE", thisMonth: "DIESER MONAT",
    sessions: "Einheiten", sets: "Sätze", reps: "Wiederholungen", volume: "Volumen", streak: "Serie",
    of: (a, b) => `${a} von ${b}`,
    plannedSoFar: (n) => `${n} bis heute geplant`,
    vsPrevWeek: "ggü. Vorwoche bis heute", vsPrevMonth: "ggü. Vormonat bis heute",
    same: "wie Vorperiode",
    days: (n) => `${n} ${n === 1 ? "Tag" : "Tage"}`,
    longest: (n) => `Längste: ${n} ${n === 1 ? "Tag" : "Tage"}`,
    trend: "VERLAUF",
    trendWeeks: "Letzte 8 Wochen", trendMonths: "Letzte 6 Monate",
    planned: "geplant", done: "erledigt",
    kw: (n) => `KW ${n}`,
    consistency: "BESTÄNDIGKEIT",
    consistencyHint: "Letzte 12 Wochen, jede Spalte eine Woche.",
    wd: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"],
    legend: [["erledigt", "Erledigt"], ["verpasst", "Verpasst"], ["ruhe", "Ruhetag"]],
    cell: { erledigt: (n) => `erledigt, ${n} Sätze`, verpasst: "verpasst", ruhe: "Ruhetag", offen: "heute offen", zukunft: "", vor_start: "vor dem Start" },
    records: "PERSÖNLICHE REKORDE",
    recordsHint: "Ein Rekord zählt, wenn du deinen bisherigen Bestwert schlägst. Tipp eine Übung an für alle Bestwerte.",
    recordsEmpty: "Nach deiner ersten Einheit siehst du hier deine Bestwerte, je Übung mit Verlauf.",
    biggestJump: "GRÖSSTER SPRUNG",
    rangeReps: (n) => `${n} Wdh.`,
    startValue: "Startwert",
    maxReps: "Meiste Wdh.",
    repsShort: "Wdh.",
    newRec: "Neu",
    showAll: (n) => `Alle ${n} anzeigen`, showLess: "Weniger anzeigen",
    recentPR: (n) => `${n} ${n === 1 ? "neuer Rekord" : "neue Rekorde"} in den letzten 7 Tagen`,
    badgesTitle: "ABZEICHEN",
    badgesCount: (a, b) => `${a} von ${b} verdient`,
    badgesOpen: "Im Konto ansehen",
    empty: "Noch keine abgeschlossene Einheit. Sobald du eine abschließt, siehst du hier Woche, Monat und Rekorde.",
    planNote: "Geplante Einheiten richten sich nach deinem aktuellen Wochenplan.",
  },
  en: {
    week: "Week", month: "Month",
    thisWeek: "THIS WEEK", thisMonth: "THIS MONTH",
    sessions: "Sessions", sets: "Sets", reps: "Reps", volume: "Volume", streak: "Streak",
    of: (a, b) => `${a} of ${b}`,
    plannedSoFar: (n) => `${n} planned so far`,
    vsPrevWeek: "vs. last week to date", vsPrevMonth: "vs. last month to date",
    same: "same as before",
    days: (n) => `${n} ${n === 1 ? "day" : "days"}`,
    longest: (n) => `Longest: ${n} ${n === 1 ? "day" : "days"}`,
    trend: "TREND",
    trendWeeks: "Last 8 weeks", trendMonths: "Last 6 months",
    planned: "planned", done: "done",
    kw: (n) => `Wk ${n}`,
    consistency: "CONSISTENCY",
    consistencyHint: "Last 12 weeks, one column per week.",
    wd: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
    legend: [["erledigt", "Done"], ["verpasst", "Missed"], ["ruhe", "Rest day"]],
    cell: { erledigt: (n) => `done, ${n} sets`, verpasst: "missed", ruhe: "rest day", offen: "open today", zukunft: "", vor_start: "before your start" },
    records: "PERSONAL RECORDS",
    recordsHint: "A record counts when you beat your previous best. Tap an exercise for all its bests.",
    recordsEmpty: "After your first session you'll see your bests here, each exercise with its history.",
    biggestJump: "BIGGEST JUMP",
    rangeReps: (n) => `${n} ${n === 1 ? "rep" : "reps"}`,
    startValue: "Start value",
    maxReps: "Most reps",
    repsShort: "reps",
    newRec: "New",
    showAll: (n) => `Show all ${n}`, showLess: "Show less",
    recentPR: (n) => `${n} new ${n === 1 ? "record" : "records"} in the last 7 days`,
    badgesTitle: "BADGES",
    badgesCount: (a, b) => `${a} of ${b} earned`,
    badgesOpen: "View in account",
    empty: "No finished session yet. Once you finish one, you'll see your week, month and records here.",
    planNote: "Planned sessions follow your current weekly plan.",
  },
};

const isoWeek = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const day = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  return Math.ceil(((dt - y0) / 86400000 + 1) / 7);
};

function Delta({ cur, prev, fmt, t, label }) {
  const d = cur - prev;
  if (!prev && !cur) return <span className="pg-delta">{label}</span>;
  const cls = d > 0 ? "is-up" : d < 0 ? "is-down" : "";
  const sign = d > 0 ? "▲ +" : d < 0 ? "▼ −" : "";
  return <span className={`pg-delta ${cls}`}>{d === 0 ? t.same : `${sign}${fmt(Math.abs(d))} ${label}`}</span>;
}

function TrendChart({ series, metric, period, t, l, fmtNum, fmtKg }) {
  const [sel, setSel] = useState(series.length - 1);
  const val = (b) => (metric === "einheiten" ? b.einheiten : metric === "saetze" ? b.saetze : b.volumen);
  const max = Math.max(1, ...series.map((b) => Math.max(val(b), metric === "einheiten" ? b.geplant : 0)));
  const label = (b) => (period === "woche"
    ? t.kw(isoWeek(b.from))
    : new Date(b.from + "T00:00:00").toLocaleDateString(l === "de" ? "de-DE" : "en-GB", { month: "short" }));
  const xLabel = (b) => (period === "woche"
    ? <><span className="pg-x-pre">{t.kw("")}</span>{isoWeek(b.from)}</>
    : label(b));
  const unit = (b) => (metric === "einheiten" ? `${t.of(b.einheiten, b.geplant)} ${t.sessions}`
    : metric === "saetze" ? `${fmtNum(b.saetze)} ${t.sets}` : fmtKg(b.volumen));
  const b = series[sel] || series[series.length - 1];
  const range = (x) => {
    const f = new Date(x.from + "T00:00:00"), e = new Date(x.to + "T00:00:00");
    const loc = l === "de" ? "de-DE" : "en-GB";
    return period === "woche"
      ? `${f.toLocaleDateString(loc, { day: "numeric", month: "short" })} – ${e.toLocaleDateString(loc, { day: "numeric", month: "short" })}`
      : f.toLocaleDateString(loc, { month: "long", year: "numeric" });
  };
  return (
    <div className="pg-chart" onMouseLeave={() => setSel(series.length - 1)}>
      <div className="pg-readout" aria-live="polite">
        <b>{unit(b)}</b> <span className="mb-dim">{range(b)}</span>
      </div>
      <div className="pg-bars" role="list">
        {series.map((x, i) => {
          const h = (val(x) / max) * 100;
          const gh = metric === "einheiten" ? (x.geplant / max) * 100 : 0;
          return (
            <div key={x.from} role="listitem" tabIndex={0} className={`pg-col${i === sel ? " is-sel" : ""}${x.laufend ? " is-now" : ""}`}
              aria-label={`${label(x)}: ${unit(x)}`} onMouseEnter={() => setSel(i)} onFocus={() => setSel(i)} onClick={() => setSel(i)}>
              <div className="pg-plot">
                {gh > 0 && <span className="pg-ghost" style={{ height: `${gh}%` }} />}
                <span className="pg-fill" style={{ height: `${h}%` }} />
              </div>
              <span className="pg-x">{xLabel(x)}</span>
            </div>
          );
        })}
      </div>
      {metric === "einheiten" && (
        <div className="pg-legend mb-small mb-dim">
          <span><i className="pg-key is-fill" />{t.done}</span>
          <span><i className="pg-key is-ghost" />{t.planned}</span>
        </div>
      )}
    </div>
  );
}

function Consistency({ grid, t, l }) {
  const loc = l === "de" ? "de-DE" : "en-GB";
  return (
    <div className="mb-card pg-card">
      <div className="mb-label">{t.consistency}</div>
      <p className="mb-dim mb-small pg-sub">{t.consistencyHint}</p>
      <div className="pg-gwrap">
      <div className="pg-gdays" aria-hidden="true">{t.wd.map((d, i) => <span key={i}>{i % 2 === 0 ? d : ""}</span>)}</div>
      <div className="pg-grid" role="img" aria-label={t.consistency}>
        {grid.map((col, i) => (
          <div key={i} className="pg-gcol">
            {col.map((c) => {
              const lab = typeof t.cell[c.art] === "function" ? t.cell[c.art](c.saetze) : t.cell[c.art];
              return <i key={c.datum} className={`pg-cell is-${c.art}`}
                title={lab ? `${new Date(c.datum + "T00:00:00").toLocaleDateString(loc, { weekday: "short", day: "numeric", month: "short" })}: ${lab}` : undefined} />;
            })}
          </div>
        ))}
      </div>
      </div>
      <div className="pg-legend mb-small mb-dim">
        {t.legend.map(([id, lab]) => <span key={id}><i className={`pg-cell is-${id}`} />{lab}</span>)}
      </div>
    </div>
  );
}

// Gleichmäßig verteilte Punkte über den ganzen Verlauf, letzter Punkt immer dabei
const sample = (pts, n) => (pts.length <= n ? pts : Array.from({ length: n }, (_, i) => pts[Math.round((i / (n - 1)) * (pts.length - 1))]));

function Spark({ pts }) {
  if (pts.length < 2) return <svg className="pg-lift-spark is-flat" viewBox="0 0 64 26" aria-hidden="true"><path d="M2 13H62" /></svg>;
  const v = pts.map((p) => p.wert), lo = Math.min(...v), hi = Math.max(...v);
  const y = (x) => (hi === lo ? 13 : 23 - ((x - lo) / (hi - lo)) * 20);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${(2 + (i / (pts.length - 1)) * 60).toFixed(1)},${y(p.wert).toFixed(1)}`).join(" ");
  return <svg className={`pg-lift-spark${hi === lo ? " is-flat" : ""}`} viewBox="0 0 64 26" aria-hidden="true"><path d={d} /></svg>;
}

// Rekorde je Übung: Damals/Heute-Kachel für den größten Sprung, darunter jede Übung mit Verlauf.
// Antippen öffnet die Rekord-Ansicht (src/RecordView.jsx).
function Records({ lifts, events, today, t, l, onOpen }) {
  const [all, setAll] = useState(false);
  const recent = events.filter((e) => diffDays(today, e.datum) <= 6);
  const recentIds = new Set(recent.map((e) => e.id));
  const name = (id) => UEBUNGEN[id]?.[l === "de" ? 0 : 1] || "–";
  const shown = all ? lifts : lifts.slice(0, 6);
  const nf = new Intl.NumberFormat(l === "de" ? "de-DE" : "en-GB", { maximumFractionDigits: 2 });
  const val = (h, r) => (h.mitKg ? `${nf.format(r.kg)} kg` : `${r.wdh} ${t.repsShort}`);
  const plusTxt = (h) => (h.mitKg ? `+${nf.format(h.plus)} kg` : `+${h.plus} ${t.repsShort}`);
  const jump = lifts.filter((h) => h.plus > 0).sort((a, b) => (b.mitKg && b.s.start.kg ? b.plus / b.s.start.kg : 0) - (a.mitKg && a.s.start.kg ? a.plus / a.s.start.kg : 0))[0];
  const range = (h) => (h.mitKg ? t.rangeReps(Number(h.standard)) : t.maxReps);
  return (
    <div className="mb-card pg-card">
      <div className="mb-label">{t.records}</div>
      <p className="mb-dim mb-small pg-sub">{recent.length ? <b className="pg-hl">{t.recentPR(recent.length)}</b> : t.recordsHint}</p>
      {jump && (
        <button type="button" className="pg-jump" onClick={() => onOpen(jump.id)}>
          <span className="pg-jump-k">{t.biggestJump}</span>
          <span className="pg-jump-name">{name(jump.id)} <span className="mb-dim mb-small">· {range(jump)}</span></span>
          <span className="pg-jump-row">
            <span className="pg-jump-then">{val(jump, jump.s.start)}</span>
            <span className="pg-jump-now">{val(jump, jump.s.best)}</span>
            <span className="pg-jump-plus">{plusTxt(jump)}</span>
          </span>
        </button>
      )}
      {!lifts.length ? <p className="mb-dim mb-small">{t.recordsEmpty}</p> : (
        <ul className="pg-reclist">
          {shown.map((h) => (
            <li key={h.id}>
              <button type="button" className="pg-lift" onClick={() => onOpen(h.id)} aria-label={`${name(h.id)}: ${val(h, h.s.start)} → ${val(h, h.s.best)}`}>
                <span className="pg-rec-main">
                  <span className="pg-rec-name">{name(h.id)}{recentIds.has(h.id) && <span className="mb-badge">{t.newRec}</span>}</span>
                  <span className="mb-dim mb-small">{h.plus > 0 ? `${val(h, h.s.start)} → ${val(h, h.s.best)}` : val(h, h.s.best)} · {range(h)}</span>
                </span>
                <Spark pts={sample(h.s.punkte, 16)} />
                <span className={`pg-lift-plus${h.plus > 0 ? "" : " is-zero"}`}>{h.plus > 0 ? plusTxt(h) : t.startValue}</span>
                <Icon name="pfeil" size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {lifts.length > 6 && <button type="button" className="mb-link" style={{ marginTop: 12 }} onClick={() => setAll((v) => !v)}>{all ? t.showLess : t.showAll(lifts.length)}</button>}
    </div>
  );
}

// Abzeichen stehen im Konto (src/Konto.jsx). Hier nur ein kurzer Stand mit Sprung dorthin,
// damit dieselben Erfolge nicht an zwei Stellen erklärt werden.
function BadgeTeaser({ abzeichen, t, onKonto }) {
  const earned = abzeichen.filter((a) => a.erreicht);
  const show = [...abzeichen].sort((a, b) => (a.erreicht !== b.erreicht ? (a.erreicht ? -1 : 1) : a.erreicht ? (a.datum < b.datum ? 1 : -1) : b.anteil - a.anteil)).slice(0, 5);
  return (
    <div className="mb-card pg-card pg-badgelink">
      <div className="mb-card-top">
        <span className="mb-label">{t.badgesTitle}</span>
        <span className="mb-dim mb-small">{t.badgesCount(earned.length, abzeichen.length)}</span>
      </div>
      <div className="pg-badgelink-row" aria-hidden="true">
        {show.map((a) => <Medal key={a.id} gruppe={a.gruppe} erreicht={a.erreicht} anteil={a.anteil} size={44} />)}
      </div>
      <button type="button" className="btn btn-outline btn-sm" onClick={onKonto}>{t.badgesOpen}</button>
    </div>
  );
}

export default function Progress({ lang, sessions, muster, start, today, showKg, abzeichen = [], onKonto }) {
  const l = lang === "de" ? "de" : "en";
  const t = T[l];
  const loc = l === "de" ? "de-DE" : "en-GB";
  const [period, setPeriod] = useState("woche");
  const [metric, setMetric] = useState("einheiten");
  const nf = useMemo(() => new Intl.NumberFormat(loc, { maximumFractionDigits: 1 }), [loc]);
  const fmtNum = (n) => nf.format(n);
  const fmtKg = (kg) => (kg >= 10000 ? `${nf.format(kg / 1000)} t` : `${nf.format(Math.round(kg))} kg`);

  const ps = useMemo(() => periodStats({ sessions, muster, start, today, period }), [sessions, muster, start, today, period]);
  const records = useMemo(() => personalRecords(sessions), [sessions]);
  const lifts = useMemo(() => liftOverview(sessions), [sessions]);
  const [liftId, setLiftId] = useState(null);
  const ms = useMemo(() => milestones({ sessions, muster, start, today, withKg: showKg }), [sessions, muster, start, today, showKg]);
  const grid = useMemo(() => consistencyGrid({ sessions, muster, start, today }), [sessions, muster, start, today]);
  const any = sessions.some((s) => s.abgeschlossen);
  const vs = period === "woche" ? t.vsPrevWeek : t.vsPrevMonth;
  const { cur, prev } = ps;
  const metrics = [["einheiten", t.sessions], ["saetze", t.sets], ...(showKg ? [["volumen", t.volume]] : [])];

  return (
    <div className="pg">
      <div className="pg-top">
        <div className="mb-label">{period === "woche" ? t.thisWeek : t.thisMonth}</div>
        <div className="segmented pg-seg" role="group">
          {[["woche", t.week], ["monat", t.month]].map(([id, lab]) => (
            <button key={id} type="button" className={period === id ? "is-on" : ""} aria-pressed={period === id} onClick={() => setPeriod(id)}>{lab}</button>
          ))}
        </div>
      </div>

      {!any && <p className="mb-weeknote">{t.empty}</p>}

      <div className="pg-kpis">
        <div className="pg-kpi">
          <span className="pg-kpi-label">{t.sessions}</span>
          <span className="pg-kpi-val">{cur.einheiten}<small> / {cur.geplant}</small></span>
          <span className="pg-delta">{t.plannedSoFar(ps.geplantBisHeute)}</span>
        </div>
        <div className="pg-kpi">
          <span className="pg-kpi-label">{t.sets}</span>
          <span className="pg-kpi-val">{fmtNum(cur.saetze)}</span>
          {ps.hasHistory && <Delta cur={cur.saetze} prev={prev.saetze} fmt={fmtNum} t={t} label={vs} />}
        </div>
        <div className="pg-kpi">
          <span className="pg-kpi-label">{showKg ? t.volume : t.reps}</span>
          <span className="pg-kpi-val">{showKg ? fmtKg(cur.volumen) : fmtNum(cur.wdh)}</span>
          {ps.hasHistory && (showKg
            ? <Delta cur={cur.volumen} prev={prev.volumen} fmt={(n) => fmtKg(n)} t={t} label={vs} />
            : <Delta cur={cur.wdh} prev={prev.wdh} fmt={fmtNum} t={t} label={vs} />)}
        </div>
        <div className="pg-kpi">
          <span className="pg-kpi-label">{t.streak}</span>
          <span className="pg-kpi-val">{t.days(ms.streak.aktuell)}</span>
          <span className="pg-delta">{t.longest(ms.streak.laengste)}</span>
        </div>
      </div>

      <div className="mb-grid">
        <section className="pg-col-main">
          <div className="mb-card pg-card">
            <div className="mb-card-top">
              <span className="mb-label">{t.trend}</span>
              <span className="mb-dim mb-small">{period === "woche" ? t.trendWeeks : t.trendMonths}</span>
            </div>
            <div className="pg-metrics" role="group">
              {metrics.map(([id, lab]) => (
                <button key={id} type="button" className={`mb-pill${metric === id ? " is-on" : ""}`} aria-pressed={metric === id} onClick={() => setMetric(id)}>{lab}</button>
              ))}
            </div>
            <TrendChart key={`${period}_${metric}`} series={ps.series} metric={metric} period={period} t={t} l={l} fmtNum={fmtNum} fmtKg={fmtKg} />
            {metric === "einheiten" && <p className="mb-dim mb-small pg-note">{t.planNote}</p>}
          </div>
          <Consistency grid={grid} t={t} l={l} />
        </section>
        <aside className="pg-col-side">
          <Records lifts={lifts} events={records.events} today={today} t={t} l={l} onOpen={setLiftId} />
          <BadgeTeaser abzeichen={abzeichen} t={t} onKonto={onKonto} />
        </aside>
      </div>
      {liftId && <RecordView id={liftId} lifts={lifts} sessions={sessions} lang={l} today={today} onPick={setLiftId} onClose={() => setLiftId(null)} />}
    </div>
  );
}

