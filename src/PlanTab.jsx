import { useState } from "react";
import { useReorder, moveItem, followIndex } from "./useReorder";
import { tx } from "./tx";
import Md from "./Md";
import { Icon } from "./Icons";
import { PlanHistory } from "./PlanAnpassungen";
import { ExercisePicker, SwapSheet, BuilderExercise, pbT } from "./PlanBuilder";
import { libExercise, normalizeDay, syncMuster, setWeekday, addTrainingDay, swapWeekdays } from "./engine/bibliothek.js";
import { effectiveExercise, stateOf, dateTxt } from "./engine/plan.js";

// Plan-Reiter in "Mein Bereich": deine Woche. Tag antippen und direkt bearbeiten.
// Egal ob Vorlage oder eigener Plan: die erste Änderung an einer Vorlage macht daraus still eine eigene Kopie
// (das erledigt onEdit in MeinBereich). "Original wiederherstellen" holt die Vorlage zurück.

const T = {
  de: {
    label: "DEIN PLAN",
    adjusted: "Von dir angepasst",
    template: "Vorlage",
    block: (w, d) => `${w}-Wochen-Block · Entlastung in Woche ${d}`,
    change: "Plan einstellen",
    restore: "Original wiederherstellen",
    restoreAsk: "Deine Änderungen an Übungen und Tagen gehen verloren. Geloggte Einheiten bleiben.",
    restoreYes: "Ja, zurücksetzen",
    no: "Abbrechen",
    week: "DEINE WOCHE",
    weekHint: "Tipp einen Tag an und bearbeite ihn direkt. Am Griff ziehen tauscht zwei Tage.",
    dragDay: (d, name) => `${d}: ${name} verschieben. Ziehen oder Pfeiltasten hoch und runter.`,
    dayMoved: (name, d) => `${name} jetzt am ${d}.`,
    weekdays: ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"],
    today: "Heute",
    meta: (n, min) => `${n} ${n === 1 ? "Übung" : "Übungen"} · ca. ${min} Min`,
    empty: "Noch keine Übungen",
    dayName: "Name des Tages",
    alsoOn: (d) => `Gleiche Einheit auch am ${d}. Änderungen gelten für beide Tage.`,
    add: "Übung hinzufügen",
    noEx: "Dieser Tag hat noch keine Übungen. Füg die erste hinzu, sonst bleibt er ein Ruhetag.",
    toRest: "Zum Ruhetag machen",
    rest: "Ruhetag",
    restText: "Erholung gehört zum Plan. Willst du an diesem Tag trotzdem trainieren?",
    trainHere: "Hier trainieren",
    newDay: "Neuer Trainingstag",
    newDayName: (n) => ({ de: `Trainingstag ${n}`, en: `Training day ${n}` }),
    drag: (name) => `${name} verschieben. Ziehen oder Pfeiltasten hoch und runter.`,
    dragTip: "Am Griff ziehen, um die Reihenfolge zu ändern.",
    dayDragTip: "Am Griff ziehen und auf einen anderen Tag legen.",
    moved: (name, p, n) => `${name} jetzt auf Platz ${p} von ${n}.`,
    runningToday: "Diese Einheit hast du heute schon begonnen. Änderungen siehst du dort sofort, bereits abgehakte Sätze bleiben.",
    shiftTitle: "DIESE WOCHE RÜCKT NACH",
    shiftText: "Eine Einheit ist offen geblieben. Dein Plan läuft als Reihenfolge weiter, so kommen die nächsten Tage:",
    nextWeek: "nächste Woche",
    shiftFoot: "Die Wochenansicht unten ist deine Grundwoche. Tage bearbeitest du dort.",
    statt: (n) => `Statt ${n}`,
    keineSteigerung: (d) => `keine Steigerung bis ${d}`,
    pausiert: (d) => `Pausiert bis ${d}`,
    abNaechste: "ab der nächsten Einheit",
  },
  en: {
    label: "YOUR PLAN",
    adjusted: "Adjusted by you",
    template: "Template",
    block: (w, d) => `${w}-week block · deload in week ${d}`,
    change: "Plan settings",
    restore: "Restore original",
    restoreAsk: "Your changes to exercises and days will be lost. Logged sessions stay.",
    restoreYes: "Yes, reset",
    no: "Cancel",
    week: "YOUR WEEK",
    weekHint: "Tap a day and edit it right away. Drag the handle to swap two days.",
    dragDay: (d, name) => `${d}: move ${name}. Drag, or use the up and down arrow keys.`,
    dayMoved: (name, d) => `${name} is now on ${d}.`,
    weekdays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    today: "Today",
    meta: (n, min) => `${n} ${n === 1 ? "exercise" : "exercises"} · approx. ${min} min`,
    empty: "No exercises yet",
    dayName: "Day name",
    alsoOn: (d) => `Same session on ${d} too. Changes apply to both days.`,
    add: "Add exercise",
    noEx: "This day has no exercises yet. Add the first one, otherwise it stays a rest day.",
    toRest: "Make it a rest day",
    rest: "Rest day",
    restText: "Recovery is part of the plan. Want to train on this day anyway?",
    trainHere: "Train here",
    newDay: "New training day",
    newDayName: (n) => ({ de: `Trainingstag ${n}`, en: `Training day ${n}` }),
    drag: (name) => `Move ${name}. Drag, or use the up and down arrow keys.`,
    dragTip: "Drag the handle to change the order.",
    dayDragTip: "Drag the handle onto another day.",
    moved: (name, p, n) => `${name} is now at position ${p} of ${n}.`,
    runningToday: "You've already started this session today. Changes show up there right away, ticked sets stay.",
    shiftTitle: "THIS WEEK MOVES BACK",
    shiftText: "A session stayed open. Your plan continues in order, so the next days look like this:",
    nextWeek: "next week",
    shiftFoot: "The week below is your base week. Edit days there.",
    statt: (n) => `Instead of ${n}`,
    keineSteigerung: (d) => `no increases until ${d}`,
    pausiert: (d) => `Paused until ${d}`,
    abNaechste: "from your next session",
  },
};

function WeekRow({ i, w, day, sel, isToday, done, l, t, onSel, grip }) {
  const n = day?.uebungen?.length || 0;
  const training = !!day;
  return (
    <li className={`pt-rowwrap${training ? "" : " is-rest"}${sel ? " is-sel" : ""}`}>
      {grip}
      <button type="button" onClick={() => onSel(i)} aria-pressed={sel}
        className={`pt-row${training ? "" : " is-rest"}${sel ? " is-sel" : ""}${isToday ? " is-today" : ""}`}>
        <span className="pt-row-main">
          <b>{tx(training ? day.anzeige : w?.anzeige, l) || t.rest}</b>
          <span>{training ? (n ? t.meta(n, day.dauer_min_geschaetzt) : t.empty) : ""}</span>
        </span>
        <span className="pt-row-end" aria-hidden="true">
          {done ? <Icon name="haken" size={16} className="pt-done" /> : <Icon name={training ? "hantel" : "mond"} size={16} />}
        </span>
      </button>
    </li>
  );
}

// Woche: Wochentage stehen fest links, die Einheiten lassen sich am Griff auf einen anderen Tag ziehen (tauschen).
function WeekList({ plan, dayOf, sel, todayIdx, doneDays, l, t, onSel, onEdit }) {
  const [said, setSaid] = useState("");
  const nameOf = (i) => tx(dayOf(i)?.anzeige || plan.wochenmuster?.[i]?.anzeige, l) || t.rest;
  const { listRef, handleProps } = useReorder({
    mode: "swap",
    onMove: (from, to) => { onEdit((p) => swapWeekdays(p, from, to), { muster: true }); onSel(to, { quiet: true }); },
    announce: (from, to) => setSaid(t.dayMoved(nameOf(to), t.weekdays[to])),
  });
  return (
    <div className="pt-weekgrid">
      <ol className="pt-daycol" aria-hidden="true">
        {t.weekdays.map((d, i) => (
          <li key={d} className={i === todayIdx ? "is-today" : ""}><b>{d.slice(0, 2)}</b><i>{i === todayIdx ? t.today : ""}</i></li>
        ))}
      </ol>
      <ul className="pt-rows pt-daysort" ref={listRef}>
        {Array.from({ length: 7 }, (_, i) => (
          <WeekRow key={i} i={i} w={plan.wochenmuster?.[i]} day={dayOf(i)} sel={i === sel} isToday={i === todayIdx}
            done={doneDays?.has(i)} l={l} t={t} onSel={onSel}
            grip={(
              <button type="button" className="pt-grip pt-daygrip" aria-label={t.dragDay(t.weekdays[i], nameOf(i))} title={t.dayDragTip} {...handleProps(i, 7)}>
                <Icon name="griff" size={16} />
              </button>
            )} />
        ))}
      </ul>
      <span className="ub-sr" aria-live="polite">{said}</span>
    </div>
  );
}

// Was die Anpassungen (z. B. nach einer Schmerzmeldung) an einer Übung ändern: anderer Name, Hinweiszeile.
// datum: Tag der nächsten Einheit. Die Grundwerte (Sätze, Wdh.) bleiben bearbeitbar wie im Plan.
function flagOf(ex, anp, db, datum, l, t, running) {
  if (!anp || !db) return null;
  const eff = effectiveExercise(ex, anp, { datum, db });
  const st = stateOf(anp, eff.basis, datum);
  const sperre = st.sperre_bis && st.sperre_bis >= datum ? t.keineSteigerung(dateTxt(st.sperre_bis, l)) : null;
  const ab = running && Object.values(anp.uebung?.[eff.basis] || []).some((r) => r.ab === datum) ? t.abNaechste : null;
  if (eff.pausiert) return { text: [t.pausiert(dateTxt(eff.pausiert, l)), ab].filter(Boolean).join(" · ") };
  if (eff.getauscht) return { name: eff.anzeige.uebung, text: [t.statt(tx(ex.anzeige?.uebung, l)), ab, sperre].filter(Boolean).join(" · ") };
  if (eff.anzeige?.stufe && eff.uebung_id !== ex.uebung_id) return { name: eff.anzeige.uebung, text: [tx(eff.anzeige.stufe, l), ab, sperre].filter(Boolean).join(" · ") };
  return null;
}

function DayEditor({ plan, dayId, wd, isToday, running, bib, profil, ausstattung, l, t, onEdit, anp, db, datum }) {
  const pt = pbT(l);
  const [openEx, setOpenEx] = useState(null);
  const [picker, setPicker] = useState(false);
  const [swap, setSwap] = useState(null);
  const day = plan.trainingstage[dayId];
  const list = day.uebungen || [];
  const others = plan.wochenmuster.map((w, k) => (w.vorlage === dayId && k !== wd ? t.weekdays[k] : null)).filter(Boolean);
  const setDay = (fn) => onEdit((p) => syncMuster({ ...p, trainingstage: { ...p.trainingstage, [dayId]: normalizeDay(fn(p.trainingstage[dayId])) } }));
  const setEx = (fn) => setDay((d) => ({ ...d, uebungen: fn(d.uebungen || []) }));
  const swapEx = swap !== null ? list[swap] : null;
  const [said, setSaid] = useState("");
  // announce läuft nach dem Umsortieren, list ist dann schon die neue Reihenfolge.
  // Reihenfolge ändern: Ziehen am Griff (auch per Touch) oder Pfeiltasten. Gespeichert wie jede andere Plan-Änderung.
  const { listRef, handleProps } = useReorder({
    onMove: (from, to) => { setEx((xs) => moveItem(xs, from, to)); setOpenEx((o) => followIndex(o, from, to)); },
    announce: (from, to) => setSaid(t.moved(tx(list[to]?.anzeige?.uebung, l) || "", to + 1, list.length)),
  });
  return (
    <div className="mb-card pt-day">
      <div className="mb-label pt-day-label">{t.weekdays[wd]}{isToday && <span className="pt-today-dot">{t.today}</span>}</div>
      <input className="pt-dayname" aria-label={t.dayName} value={tx(day.anzeige, l)} maxLength={32}
        onChange={(e) => setDay((d) => ({ ...d, anzeige: { ...(typeof d.anzeige === "object" ? d.anzeige : {}), [l]: e.target.value } }))} />
      <p className="mb-dim mb-small">{list.length ? t.meta(list.length, day.dauer_min_geschaetzt) : t.empty}</p>
      {others.length > 0 && <p className="pt-note">{t.alsoOn(others.join(", "))}</p>}
      {running && <p className="pt-note">{t.runningToday}</p>}
      {!list.length && <p className="mb-dim mb-small" style={{ marginTop: 10 }}>{t.noEx}</p>}
      {list.length > 1 && <p className="pt-drag-tip"><Icon name="griff" size={14} />{t.dragTip}</p>}
      <ol className="pb-exlist pt-sortable" ref={listRef}>
        {list.map((ex, i) => (
          <BuilderExercise key={`${ex.uebung_id}_${i}`} ex={ex} i={i} n={list.length} l={l} t={pt} flag={flagOf(ex, anp, db, datum, l, t, running)}
            grip={list.length > 1 && (
              <button type="button" className="pt-grip" aria-label={t.drag(tx(ex.anzeige?.uebung, l))} title={t.dragTip} {...handleProps(i, list.length)}>
                <Icon name="griff" size={18} />
              </button>
            )}
            open={openEx === i} onToggle={() => setOpenEx(openEx === i ? null : i)}
            onPatch={(patch) => setEx((xs) => xs.map((x, k) => (k === i ? { ...x, ...patch } : x)))}
            onMove={(d) => { setEx((xs) => moveItem(xs, i, i + d)); setOpenEx(i + d); }}
            onRemove={() => { setEx((xs) => xs.filter((_, k) => k !== i)); setOpenEx(null); }}
            onSwap={() => setSwap(i)} />
        ))}
      </ol>
      <span className="ub-sr" aria-live="polite">{said}</span>
      {bib && (
        <button type="button" className="pt-add" onClick={() => setPicker(true)}>
          <Icon name="plus" size={18} />{t.add}
        </button>
      )}
      <div className="pt-day-foot">
        <button type="button" className="mb-link" onClick={() => onEdit((p) => setWeekday(p, wd, null))}>{t.toRest}</button>
      </div>
      {picker && (
        <ExercisePicker bib={bib} profil={profil} ausstattung={ausstattung} l={l} onClose={() => setPicker(false)}
          onPick={(uid) => setEx((xs) => [...xs, libExercise(bib, uid, xs.length + 1)])} />
      )}
      {swapEx && (
        <SwapSheet bib={bib} ex={swapEx} profil={profil} ausstattung={ausstattung} l={l} onClose={() => setSwap(null)}
          onPick={(uid) => {
            setEx((xs) => xs.map((x, k) => {
              if (k !== swap) return x;
              const neu = libExercise(bib, uid, x.nr);
              // Rolle der Vorlage behalten (Hauptübung bleibt Hauptübung), Satzzahl und Pause auch
              return { ...neu, eigen: !!x.eigen, rolle: x.rolle || neu.rolle, saetze: x.saetze, aufwaermen: x.aufwaermen || 0, pause: x.pause,
                wdh: neu.einheit === (x.einheit || "wdh") ? x.wdh : neu.wdh };
            }));
            setSwap(null);
          }} />
      )}
    </div>
  );
}

function RestPanel({ plan, wd, isToday, l, t, onEdit }) {
  const w = plan.wochenmuster[wd];
  const days = Object.values(plan.trainingstage || {});
  return (
    <div className="mb-card pt-day is-rest">
      <div className="mb-label pt-day-label">{t.weekdays[wd]}{isToday && <span className="pt-today-dot">{t.today}</span>}</div>
      <h2 className="pt-rest-title"><Icon name="mond" size={20} />{tx(w?.anzeige, l) || t.rest}</h2>
      <p className="mb-dim">{t.restText}</p>
      <div className="mb-label" style={{ marginTop: 18 }}>{t.trainHere}</div>
      <div className="pt-pick">
        {days.map((d) => (
          <button key={d.id} type="button" className="pt-pick-btn" onClick={() => onEdit((p) => setWeekday(p, wd, d.id))}>
            <b>{tx(d.anzeige, l)}</b><span>{t.meta(d.uebungen?.length || 0, d.dauer_min_geschaetzt)}</span>
          </button>
        ))}
        <button type="button" className="pt-pick-btn is-new" onClick={() => onEdit((p) => {
          const { plan: q, id } = addTrainingDay(p, t.newDayName(days.length + 1));
          return setWeekday(q, wd, id);
        })}>
          <b><Icon name="plus" size={16} />{t.newDay}</b>
        </button>
      </div>
    </div>
  );
}

export default function PlanTab({ plan, isOwn, choiceText, bib, profil, ausstattung, l, todayIdx, sel, onSel, doneDays, runningId, shiftedWeek, anp, db, datum,
  onEdit, onRestore, onSetup, onResetAnp }) {
  const t = T[l] || T.de;
  const [ask, setAsk] = useState(false);
  if (!plan) return null;
  const dayOf = (i) => {
    const w = plan.wochenmuster?.[i];
    return w?.vorlage ? plan.trainingstage?.[w.vorlage] || null : null;
  };
  const selW = plan.wochenmuster?.[sel];
  const selDay = dayOf(sel);
  const canRestore = isOwn && !!plan.vorlage;
  return (
    <div className="pt">
      <div className="pt-head">
        <div className="pt-head-text">
          <div className="mb-label mb-ic-plan"><Icon name="plan" size={14} />{t.label}</div>
          <h2 className="pt-title">{tx(plan.anzeige?.split || plan.anzeige?.titel, l)}</h2>
          {plan.anzeige?.begruendung && <p className="mb-dim pt-why"><Md inline text={tx(plan.anzeige.begruendung, l)} /></p>}
          <div className="pt-tags">
            {choiceText && <span className="pt-tag">{choiceText}</span>}
            {plan.block?.wochen && <span className="pt-tag">{t.block(plan.block.wochen, plan.block.deload_woche)}</span>}
            {isOwn && <span className="pt-tag is-own">{t.adjusted}</span>}
          </div>
        </div>
        <div className="pt-head-actions">
          <button type="button" className="btn btn-outline btn-sm" onClick={onSetup}><Icon name="zahnrad" size={15} /> {t.change}</button>
          {canRestore && !ask && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAsk(true)}><Icon name="zurueck" size={15} /> {t.restore}</button>}
        </div>
      </div>
      {ask && (
        <div className="pt-confirm" role="alertdialog">
          <p>{t.restoreAsk}</p>
          <div className="pt-confirm-actions">
            <button type="button" className="btn btn-primary btn-sm" onClick={() => { setAsk(false); onRestore(); }}>{t.restoreYes}</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAsk(false)}>{t.no}</button>
          </div>
        </div>
      )}

      <div className="pt-grid">
        <section className="pt-week">
          <div className="mb-label mb-ic-week"><Icon name="woche" size={14} />{t.week}</div>
          {shiftedWeek?.length > 0 && (
            <div className="pt-shift" role="note">
              <div className="mb-label"><Icon name="verlauf" size={14} />{t.shiftTitle}</div>
              <p className="mb-dim mb-small">{t.shiftText}</p>
              <ul>
                {shiftedWeek.map((x) => (
                  <li key={`${x.naechste ? "n" : ""}${x.wd}`} className={`${x.verschoben ? "is-moved" : ""}${x.naechste ? " is-next" : ""}`}>
                    <span>{t.weekdays[x.wd].slice(0, 2)}</span><b>{tx(x.anzeige, l)}{x.naechste && <small> · {t.nextWeek}</small>}</b>
                  </li>
                ))}
              </ul>
              <p className="mb-dim mb-small">{t.shiftFoot}</p>
            </div>
          )}
          <p className="mb-dim mb-small pt-week-hint">{t.weekHint}</p>
          <WeekList plan={plan} dayOf={dayOf} sel={sel} todayIdx={todayIdx} doneDays={doneDays} l={l} t={t} onSel={onSel} onEdit={onEdit} />
        </section>
        <section className="pt-detail" id="pt-detail">
          {selDay
            ? <DayEditor key={`${selW.vorlage}_${sel}`} plan={plan} dayId={selW.vorlage} wd={sel} isToday={sel === todayIdx} running={!!runningId && runningId === selW.vorlage}
                bib={bib} profil={profil} ausstattung={ausstattung} l={l} t={t} onEdit={onEdit} anp={anp} db={db} datum={datum} />
            : <RestPanel plan={plan} wd={sel} isToday={sel === todayIdx} l={l} t={t} onEdit={onEdit} />}
        </section>
      </div>

      <div className="pt-history"><PlanHistory anp={anp} l={l} onReset={onResetAnp} /></div>
    </div>
  );
}
