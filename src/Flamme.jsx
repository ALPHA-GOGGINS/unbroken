import { useEffect } from "react";
import { FlameIcon, Icon } from "./Icons";
import { MEILENSTEINE, flammenStufe } from "./engine/flamme.js";
import "./flamme.css";

// Tägliche Flamme in "Mein Bereich": Knopf oben, Detailkarte und kurzer Anzünd-Moment beim ersten Besuch des Tages.

const T = {
  de: {
    unit: (n) => (n === 1 ? "Tag" : "Tage"),
    chip: (n) => `Flamme: ${n} ${n === 1 ? "Tag" : "Tage"}`,
    title: "DEINE FLAMME",
    lit: "Heute angezündet. Komm morgen wieder, dann wächst sie.",
    out: "Die Flamme ist aus. Öffne Mein Bereich, um sie neu anzuzünden.",
    how: "Jeder Tag, an dem du Mein Bereich öffnest, zählt. Ruhetage auch. Deine Trainingsserie findest du unter Fortschritt.",
    record: "Rekord", total: "Tage insgesamt",
    next: (n, rest) => `Noch ${rest} ${rest === 1 ? "Tag" : "Tage"} bis ${n}`,
    allDone: "Alle Meilensteine erreicht. Legende.",
    last14: "LETZTE 14 TAGE",
    milestones: "MEILENSTEINE",
    close: "Schließen",
    igniteFirst: "Flamme angezündet",
    ignite: (n) => `Tag ${n}. Die Flamme wächst.`,
    milestone: (n) => `${n} Tage am Stück. Meilenstein erreicht.`,
    record_: (n) => `Neuer Rekord: ${n} Tage.`,
    comeback: (r) => `Neue Flamme. Dein Rekord von ${r} Tagen bleibt stehen. Zurückkommen zählt.`,
    tapClose: "Antippen zum Schließen",
  },
  en: {
    unit: (n) => (n === 1 ? "day" : "days"),
    chip: (n) => `Flame: ${n} ${n === 1 ? "day" : "days"}`,
    title: "YOUR FLAME",
    lit: "Lit today. Come back tomorrow and it grows.",
    out: "Your flame is out. Open My Area to light it again.",
    how: "Every day you open My Area counts. Rest days too. Your training streak lives under Progress.",
    record: "Record", total: "Days in total",
    next: (n, rest) => `${rest} more ${rest === 1 ? "day" : "days"} to ${n}`,
    allDone: "Every milestone reached. Legend.",
    last14: "LAST 14 DAYS",
    milestones: "MILESTONES",
    close: "Close",
    igniteFirst: "Flame lit",
    ignite: (n) => `Day ${n}. The flame grows.`,
    milestone: (n) => `${n} days in a row. Milestone reached.`,
    record_: (n) => `New record: ${n} days.`,
    comeback: (r) => `New flame. Your record of ${r} days stays. Coming back counts.`,
    tapClose: "Tap to close",
  },
};

export function FlameChip({ st, l, open, onClick }) {
  const t = T[l];
  return (
    <button type="button" className={`fl-chip${st.heuteAn ? " is-an" : ""}${open ? " is-open" : ""}`} aria-expanded={open} aria-label={t.chip(st.aktuell)} onClick={onClick}>
      <FlameIcon an={st.aktuell > 0} stufe={flammenStufe(st.aktuell)} size={20} />
      <b>{st.aktuell}</b>
      <span>{t.unit(st.aktuell)}</span>
    </button>
  );
}

export function FlamePanel({ st, l, onClose }) {
  const t = T[l];
  const wd = l === "de" ? ["S", "M", "D", "M", "D", "F", "S"] : ["S", "M", "T", "W", "T", "F", "S"];
  return (
    <div className="fl-panel" role="dialog" aria-label={t.title}>
      <div className="mb-card-top">
        <span className="mb-label"><FlameIcon an size={14} stufe={2} />{t.title}</span>
        <button type="button" className="mb-link" onClick={onClose}>{t.close}</button>
      </div>
      <div className="fl-hero">
        <div className={`fl-big fl-s${flammenStufe(st.aktuell)}`}><FlameIcon an={st.aktuell > 0} stufe={flammenStufe(st.aktuell)} size={84} /></div>
        <div>
          <div className="fl-num">{st.aktuell}<small> {t.unit(st.aktuell)}</small></div>
          <p className="mb-small fl-state">{st.heuteAn ? t.lit : t.out}</p>
        </div>
      </div>
      <div className="fl-stats">
        <div><Icon name="pokal" size={16} /><b>{st.rekord}</b><span>{t.record}</span></div>
        <div><Icon name="woche" size={16} /><b>{st.gesamt}</b><span>{t.total}</span></div>
      </div>
      {st.naechster ? (
        <div className="fl-next">
          <div className="fl-next-row"><span className="mb-small">{t.next(st.naechster, st.naechster - st.aktuell)}</span><span className="fl-next-goal"><Icon name="ziel" size={14} />{st.naechster}</span></div>
          <div className="fl-bar"><span style={{ width: `${Math.max(4, st.anteil * 100)}%` }} /></div>
        </div>
      ) : <p className="mb-small">{t.allDone}</p>}
      <div className="mb-label" style={{ marginTop: 20 }}>{t.last14}</div>
      <div className="fl-days">
        {st.letzte.map((d) => (
          <div key={d.datum} className={`fl-day${d.an ? " is-an" : ""}`} title={d.datum}>
            <i>{d.an && <FlameIcon an size={14} stufe={1} />}</i>
            <span>{wd[new Date(d.datum + "T00:00:00").getDay()]}</span>
          </div>
        ))}
      </div>
      <div className="mb-label" style={{ marginTop: 20 }}>{t.milestones}</div>
      <ul className="fl-ms">
        {MEILENSTEINE.map((m) => {
          const ok = st.erreicht.includes(m);
          return (
            <li key={m} className={`${ok ? "is-ok" : ""}${m === st.naechster ? " is-next" : ""}`}>
              {ok ? <FlameIcon an size={16} stufe={flammenStufe(m)} /> : <Icon name="ziel" size={14} />}
              <b>{m}</b>
            </li>
          );
        })}
      </ul>
      <p className="mb-dim mb-small" style={{ marginTop: 16 }}>{t.how}</p>
    </div>
  );
}

// Kurzer Moment beim ersten Öffnen des Tages. Schließt sich nach ein paar Sekunden selbst.
export function IgniteToast({ ev, l, onClose }) {
  const t = T[l];
  useEffect(() => {
    const id = setTimeout(onClose, ev.meilenstein ? 6000 : 3800);
    return () => clearTimeout(id);
  }, [ev, onClose]);
  const n = ev.flamme.aktuell;
  const text = ev.comeback ? t.comeback(ev.flamme.rekord)
    : ev.meilenstein ? t.milestone(n)
    : ev.neuerRekord ? t.record_(n)
    : n === 1 ? t.igniteFirst : t.ignite(n);
  return (
    <button type="button" className={`fl-toast${ev.meilenstein ? " is-ms" : ""}`} onClick={onClose} aria-live="polite">
      <span className="fl-toast-flame"><FlameIcon an stufe={flammenStufe(n)} size={44} /></span>
      <span className="fl-toast-text">
        <b>{n} <small>{t.unit(n)}</small></b>
        <span>{text}</span>
      </span>
      <span className="fl-sparks" aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <i key={i} />)}</span>
    </button>
  );
}
