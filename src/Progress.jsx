import { useMemo, useState } from "react";
import { UEBUNGEN } from "./engine/uebungsnamen.js";
import { periodStats, personalRecords, milestones, consistencyGrid } from "./engine/stats.js";
import { diffDays } from "./engine/dates.js";
import "./progress.css";

// Fortschritts-Dashboard: Woche/Monat, Verlauf, Beständigkeit, persönliche Rekorde, Meilensteine.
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
    recordsHint: "Ein Rekord zählt, wenn du deinen bisherigen Bestwert schlägst.",
    recordsEmpty: "Nach zwei Einheiten mit derselben Übung siehst du hier deine Bestwerte.",
    best: "Bestwert", maxReps: "Meiste Wdh.",
    repsShort: "Wdh.",
    newRec: "Neu",
    since: (kg, d) => `Start: ${kg} · ${d}`,
    showAll: (n) => `Alle ${n} anzeigen`, showLess: "Weniger anzeigen",
    recentPR: (n) => `${n} ${n === 1 ? "neuer Rekord" : "neue Rekorde"} in den letzten 7 Tagen`,
    milestones: "MEILENSTEINE",
    reached: "ERREICHT", next: "ALS NÄCHSTES",
    noneYet: "Noch keiner. Schließ deine erste Einheit ab.",
    ms: {
      erste_einheit: "Erste Einheit",
      einheiten: (n) => `${n} Einheiten`,
      serie: (n) => (n === 40 ? "40 Days Unbroken" : `${n} Tage am Stück`),
      perfekte_woche: "Erste perfekte Woche",
      perfekte_wochen_4: "4 perfekte Wochen",
      erster_rekord: "Erster Rekord",
      rekorde_10: "10 Rekorde",
      saetze: (n) => `${n} Sätze`,
      volumen: (n) => `${n / 1000} Tonnen bewegt`,
    },
    msHint: {
      serie: "Ruhetage zählen mit, ein verpasster Trainingstag setzt zurück.",
      perfekte_woche: "Alle geplanten Einheiten einer Woche erledigt.",
      perfekte_wochen_4: "Alle geplanten Einheiten einer Woche erledigt.",
    },
    empty: "Noch keine abgeschlossene Einheit. Sobald du eine abschließt, siehst du hier Woche, Monat, Rekorde und Meilensteine.",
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
    recordsHint: "A record counts when you beat your previous best.",
    recordsEmpty: "After two sessions with the same exercise you'll see your bests here.",
    best: "Best", maxReps: "Most reps",
    repsShort: "reps",
    newRec: "New",
    since: (kg, d) => `Start: ${kg} · ${d}`,
    showAll: (n) => `Show all ${n}`, showLess: "Show less",
    recentPR: (n) => `${n} new ${n === 1 ? "record" : "records"} in the last 7 days`,
    milestones: "MILESTONES",
    reached: "REACHED", next: "UP NEXT",
    noneYet: "None yet. Finish your first session.",
    ms: {
      erste_einheit: "First session",
      einheiten: (n) => `${n} sessions`,
      serie: (n) => (n === 40 ? "40 Days Unbroken" : `${n} days in a row`),
      perfekte_woche: "First perfect week",
      perfekte_wochen_4: "4 perfect weeks",
      erster_rekord: "First record",
      rekorde_10: "10 records",
      saetze: (n) => `${n} sets`,
      volumen: (n) => `${n / 1000} tonnes moved`,
    },
    msHint: {
      serie: "Rest days count, a missed training day resets it.",
      perfekte_woche: "Every planned session of a week done.",
      perfekte_wochen_4: "Every planned session of a week done.",
    },
    empty: "No finished session yet. Once you finish one, you'll see your week, month, records and milestones here.",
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

function msLabel(m, t) {
  const g = m.id.split("_")[0];
  if (t.ms[m.id] && typeof t.ms[m.id] === "string") return t.ms[m.id];
  if (g === "einheiten") return t.ms.einheiten(m.ziel);
  if (g === "serie") return t.ms.serie(m.ziel);
  if (g === "saetze") return t.ms.saetze(m.ziel);
  if (g === "volumen") return t.ms.volumen(m.ziel);
  return m.id;
}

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

function Records({ records, today, t, l, showKg, fmtDate }) {
  const [all, setAll] = useState(false);
  const { list, events } = records;
  const recent = events.filter((e) => diffDays(today, e.datum) <= 6);
  const recentIds = new Set(recent.map((e) => e.id));
  const name = (id) => UEBUNGEN[id]?.[l === "de" ? 0 : 1] || "–";
  const shown = all ? list : list.slice(0, 6);
  const kgTxt = (kg) => `${String(kg).replace(".", l === "de" ? "," : ".")} kg`;
  return (
    <div className="mb-card pg-card">
      <div className="mb-label">{t.records}</div>
      <p className="mb-dim mb-small pg-sub">{recent.length ? <b className="pg-hl">{t.recentPR(recent.length)}</b> : t.recordsHint}</p>
      {!list.length ? <p className="mb-dim mb-small">{t.recordsEmpty}</p> : (
        <ul className="pg-reclist">
          {shown.map((r) => {
            const weighted = showKg && r.kg > 0;
            return (
              <li key={r.id} className="pg-rec">
                <div className="pg-rec-main">
                  <span className="pg-rec-name">{name(r.id)}{recentIds.has(r.id) && <span className="mb-badge">{t.newRec}</span>}</span>
                  <span className="mb-dim mb-small">
                    {weighted ? t.since(kgTxt(r.start.kg), fmtDate(r.start.datum)) : t.since(`${r.start.wdh} ${t.repsShort}`, fmtDate(r.start.datum))}
                  </span>
                </div>
                <div className="pg-rec-val">
                  <b>{weighted ? kgTxt(r.kg) : `${r.wdh}`}</b>
                  <span className="mb-dim mb-small">{weighted ? `× ${r.kgWdh} · ${fmtDate(r.kgDatum)}` : `${t.repsShort} · ${fmtDate(r.wdhDatum)}`}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {list.length > 6 && <button type="button" className="mb-link" style={{ marginTop: 12 }} onClick={() => setAll((v) => !v)}>{all ? t.showLess : t.showAll(list.length)}</button>}
    </div>
  );
}

function Milestones({ ms, t, fmtDate, fmtNum }) {
  const [all, setAll] = useState(false);
  const reached = all ? ms.done : ms.done.slice(0, 6);
  return (
    <div className="mb-card pg-card">
      <div className="mb-label">{t.milestones}</div>
      <div className="pg-ms-head mb-small mb-dim">{t.next}</div>
      <ul className="pg-mslist">
        {ms.next.slice(0, 3).map((m) => (
          <li key={m.id} className="pg-ms is-open">
            <div className="pg-ms-row">
              <span className="pg-ms-name">{msLabel(m, t)}</span>
              <span className="mb-dim mb-small">{fmtNum(Math.min(m.wert, m.ziel))} / {fmtNum(m.ziel)}</span>
            </div>
            <div className="mb-bar"><span style={{ width: `${Math.min(100, (m.wert / m.ziel) * 100)}%` }} /></div>
            {t.msHint[m.gruppe === "serie" ? "serie" : m.id] && <p className="mb-dim mb-small">{t.msHint[m.gruppe === "serie" ? "serie" : m.id]}</p>}
          </li>
        ))}
      </ul>
      <div className="pg-ms-head mb-small mb-dim">{t.reached}</div>
      {!ms.done.length ? <p className="mb-dim mb-small">{t.noneYet}</p> : (
        <ul className="pg-badges">
          {reached.map((m) => (
            <li key={m.id} className="pg-badge">
              <span className="pg-badge-mark" aria-hidden="true">✓</span>
              <span className="pg-badge-name">{msLabel(m, t)}</span>
              <span className="mb-dim mb-small">{fmtDate(m.datum)}</span>
            </li>
          ))}
        </ul>
      )}
      {ms.done.length > 6 && <button type="button" className="mb-link" style={{ marginTop: 12 }} onClick={() => setAll((v) => !v)}>{all ? t.showLess : t.showAll(ms.done.length)}</button>}
    </div>
  );
}

export default function Progress({ lang, sessions, muster, start, today, showKg }) {
  const l = lang === "de" ? "de" : "en";
  const t = T[l];
  const loc = l === "de" ? "de-DE" : "en-GB";
  const [period, setPeriod] = useState("woche");
  const [metric, setMetric] = useState("einheiten");
  const nf = useMemo(() => new Intl.NumberFormat(loc, { maximumFractionDigits: 1 }), [loc]);
  const fmtNum = (n) => nf.format(n);
  const fmtKg = (kg) => (kg >= 10000 ? `${nf.format(kg / 1000)} t` : `${nf.format(Math.round(kg))} kg`);
  const fmtDate = (iso) => new Date(iso + "T00:00:00").toLocaleDateString(loc, { day: "numeric", month: "short" });

  const ps = useMemo(() => periodStats({ sessions, muster, start, today, period }), [sessions, muster, start, today, period]);
  const records = useMemo(() => personalRecords(sessions), [sessions]);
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
          <Records records={records} today={today} t={t} l={l} showKg={showKg} fmtDate={fmtDate} />
          <Milestones ms={ms} t={t} fmtDate={fmtDate} fmtNum={fmtNum} />
        </aside>
      </div>
    </div>
  );
}

