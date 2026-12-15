import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { tx } from "./tx";
import {
  search, swapPool, profilEquipmentGruppen, standardAusstattung, libExercise, normalizeDay, buildMuster, emptyOwnPlan, fromTemplate, nextDayId,
  PAUSE_OPTIONEN, pauseTxt,
} from "./engine/bibliothek.js";
import "./plan-builder.css";

// Eigene Pläne in "Mein Bereich": Vorlage oder selbst bauen, Übungen tauschen, Ausstattung.
// IDs aus der Bibliothek werden nie angezeigt, nur die Anzeige-Felder.

const T = {
  de: {
    modeLabel: "WIE WILLST DU TRAINIEREN?",
    modeHint: "Du kannst jederzeit wechseln. Deine geloggten Einheiten bleiben erhalten.",
    tplTitle: "Fertige Vorlage",
    tplText: "Einer der 30 Pläne, passend zu Ausstattung, Level und Tagen. Einzelne Übungen kannst du trotzdem tauschen.",
    ownTitle: "Selbst bauen",
    ownText: "Du stellst Trainingstage und Übungen aus über 400 Übungen selbst zusammen.",
    pick: "Auswählen",
    planName: "Name des Plans",
    defaultName: "Mein Plan",
    days: "TRAININGSTAGE",
    dayName: "Name des Tages",
    dayDefault: (n) => `Tag ${String.fromCharCode(64 + n)}`,
    addDay: "+ Trainingstag",
    delDay: "Tag löschen",
    addEx: "+ Übung hinzufügen",
    noEx: "Noch keine Übungen.",
    sets: "Sätze", reps: "Wdh.", sek: "Sek.", min: "Min.", warm: "Aufwärmen", rest: "Pause",
    up: "Nach oben", down: "Nach unten", swap: "Tauschen", remove: "Entfernen",
    week: "DEINE WOCHE",
    weekHint: "Leg fest, an welchem Wochentag du welchen Tag trainierst.",
    restDay: "Ruhetag",
    weekdays: ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"],
    save: "Plan speichern",
    cancel: "Abbrechen",
    invalid: "Mindestens ein Trainingstag mit Übungen muss einem Wochentag zugeordnet sein.",
    start: "WIE WILLST DU STARTEN?",
    startEmpty: "Leer starten",
    startTpl: "Aktuelle Vorlage als Startpunkt",
    startTplHint: (n) => `Übernimmt „${n}“. Danach änderst du, was du willst.`,
    // Bibliothek
    library: "ÜBUNG HINZUFÜGEN",
    searchPh: "Übung suchen …",
    all: "Alle",
    added: "Hinzugefügt",
    results: (n) => `${n} Übungen`,
    close: "Fertig",
    swapTitle: "ÜBUNG TAUSCHEN",
    swapNow: (n) => `Statt ${n}`,
    swapHint: "Gleiche Bewegung, gleiche Muskelgruppe, passend zu deiner Ausstattung.",
    swapWide: (m) => `Alle Übungen für ${m} zeigen`,
    swapNarrow: "Nur gleiche Bewegung zeigen",
    swapNone: "Für deine Ausstattung gibt es hier keine gleichwertige Alternative.",
    swapOriginal: (n) => `Zurück zu ${n}`,
    swapFrom: (heute) => (heute ? "Gilt ab sofort." : "Gilt ab der nächsten Einheit, weil du diese Übung heute schon begonnen hast."),
    perSide: "je Seite",
    equipLabel: "DEINE AUSSTATTUNG",
    equipHint: {
      gym: "Im Studio gehen wir von voller Ausstattung aus. Fehlt bei dir etwas, tipp es ab. Tausch und Bibliothek zeigen dann nur passende Übungen.",
      homegym: "Jedes Home-Gym ist anders. Wähl aus, was bei dir wirklich steht. Tausch und Bibliothek zeigen dann nur Übungen, die du machen kannst.",
      bodyweight: "Nur Körpergewicht, kein Zusatzgewicht. Möbel helfen bei manchen Übungen. Tipp ab, was es bei dir nicht gibt.",
    },
    equipGeraete: "Geräte",
    equipZuhause: "In der Wohnung",
    equipAll: "Alles vorhanden",
    equipReset: "Auf Grundausstattung zurücksetzen",
    noLib: "Die Übungsbibliothek ist noch nicht geladen. Führe sql/07_eigene_plaene.sql in Supabase aus.",
    ownCard: "DEIN EIGENER PLAN",
    ownMeta: (d, e) => `${d} Trainingstage · ${e} Übungen`,
    edit: "Plan bearbeiten",
    copyTpl: "Diese Vorlage als eigenen Plan bearbeiten",
    saved: "Gespeichert.",
  },
  en: {
    modeLabel: "HOW DO YOU WANT TO TRAIN?",
    modeHint: "You can switch at any time. Your logged sessions are kept.",
    tplTitle: "Ready-made template",
    tplText: "One of the 30 plans, matched to equipment, level and days. You can still swap single exercises.",
    ownTitle: "Build your own",
    ownText: "Put together your own training days from more than 400 exercises.",
    pick: "Choose",
    planName: "Plan name",
    defaultName: "My plan",
    days: "TRAINING DAYS",
    dayName: "Day name",
    dayDefault: (n) => `Day ${String.fromCharCode(64 + n)}`,
    addDay: "+ Training day",
    delDay: "Delete day",
    addEx: "+ Add exercise",
    noEx: "No exercises yet.",
    sets: "Sets", reps: "reps", sek: "sec", min: "min", warm: "Warm-up", rest: "Rest",
    up: "Move up", down: "Move down", swap: "Swap", remove: "Remove",
    week: "YOUR WEEK",
    weekHint: "Choose which day you train on which weekday.",
    restDay: "Rest day",
    weekdays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    save: "Save plan",
    cancel: "Cancel",
    invalid: "At least one training day with exercises has to be on a weekday.",
    start: "HOW DO YOU WANT TO START?",
    startEmpty: "Start empty",
    startTpl: "Start from your current template",
    startTplHint: (n) => `Copies "${n}". Then change whatever you like.`,
    library: "ADD EXERCISE",
    searchPh: "Search exercises …",
    all: "All",
    added: "Added",
    results: (n) => `${n} exercises`,
    close: "Done",
    swapTitle: "SWAP EXERCISE",
    swapNow: (n) => `Instead of ${n}`,
    swapHint: "Same movement, same muscle group, matching your equipment.",
    swapWide: (m) => `Show all exercises for ${m}`,
    swapNarrow: "Only show the same movement",
    swapNone: "There's no equivalent alternative for your equipment here.",
    swapOriginal: (n) => `Back to ${n}`,
    swapFrom: (heute) => (heute ? "Applies right away." : "Applies from your next session, because you already started this exercise today."),
    perSide: "per side",
    equipLabel: "YOUR EQUIPMENT",
    equipHint: {
      gym: "We assume a fully equipped gym. If yours is missing something, tap it off. Swaps and the library then only show exercises that fit.",
      homegym: "Every home gym is different. Pick what you actually have. Swaps and the library then only show exercises you can do.",
      bodyweight: "Bodyweight only, no added weight. Furniture helps with some exercises. Tap off what you don't have.",
    },
    equipGeraete: "Equipment",
    equipZuhause: "At home",
    equipAll: "Everything available",
    equipReset: "Reset to basic equipment",
    noLib: "The exercise library isn't loaded yet. Run sql/07_eigene_plaene.sql in Supabase.",
    ownCard: "YOUR OWN PLAN",
    ownMeta: (d, e) => `${d} training days · ${e} exercises`,
    edit: "Edit plan",
    copyTpl: "Edit this template as your own plan",
    saved: "Saved.",
  },
};
export const pbT = (l) => T[l] || T.de;

function Sheet({ label, onClose, children, closeLabel }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);
  return createPortal(
    <div className="pb-overlay" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="pb-sheet" role="dialog" aria-modal="true" aria-label={label}>
        <div className="pb-sheet-head">
          <span className="mb-label">{label}</span>
          <button type="button" className="mb-link" onClick={onClose}>{closeLabel}</button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

function LibRow({ u, bib, l, t, right, onClick, active }) {
  const eq = (u.equipment || []).map((k) => tx(bib.equipment?.[k], l)).filter(Boolean).join(", ");
  return (
    <li>
      <button type="button" className={`pb-lib-row${active ? " is-on" : ""}`} onClick={onClick}>
        <span className="pb-lib-name">{tx(u.anzeige, l)}</span>
        <span className="pb-lib-meta">
          {tx(u.muskeln, l)} · {tx(bib.level?.[String(u.level)], l)}{u.pro_seite ? ` · ${t.perSide}` : ""}
        </span>
        {eq && <span className="pb-lib-eq">{eq}</span>}
        <span className="pb-lib-right" aria-hidden="true">{right}</span>
      </button>
    </li>
  );
}

// ---------- Bibliothek: Übung hinzufügen ----------
export function ExercisePicker({ bib, profil, ausstattung, l, onPick, onClose }) {
  const t = pbT(l);
  const [q, setQ] = useState("");
  const [mg, setMg] = useState(null);
  const [added, setAdded] = useState([]);
  const list = useMemo(() => search(bib, { q, mg, profil, ausstattung, l }), [bib, q, mg, profil, ausstattung, l]);
  const groups = useMemo(() => Object.keys(bib?.muskelgruppen || {}).filter((g) => search(bib, { mg: g, profil, ausstattung, l }).length), [bib, profil, ausstattung, l]);
  return (
    <Sheet label={t.library} onClose={onClose} closeLabel={t.close}>
      <input className="pb-input" type="search" value={q} placeholder={t.searchPh} onChange={(e) => setQ(e.target.value)} autoFocus />
      <div className="pb-chips" role="group">
        <button type="button" className={`mb-pill${!mg ? " is-on" : ""}`} onClick={() => setMg(null)}>{t.all}</button>
        {groups.map((g) => (
          <button key={g} type="button" className={`mb-pill${mg === g ? " is-on" : ""}`} onClick={() => setMg(mg === g ? null : g)}>{tx(bib.muskelgruppen[g], l)}</button>
        ))}
      </div>
      <p className="mb-dim mb-small">{t.results(list.length)}</p>
      <ul className="pb-lib">
        {list.slice(0, 120).map(({ id, u }) => {
          const n = added.filter((x) => x === id).length;
          return <LibRow key={id} u={u} bib={bib} l={l} t={t} active={n > 0} right={n > 0 ? `✓ ${t.added}` : "+"}
            onClick={() => { onPick(id); setAdded((a) => [...a, id]); }} />;
        })}
      </ul>
    </Sheet>
  );
}

// ---------- Tausch: gleichwertige Übungen ----------
export function SwapSheet({ bib, ex, original, profil, ausstattung, l, sofort, onPick, onClose }) {
  const t = pbT(l);
  const [breit, setBreit] = useState(false);
  const cur = ex.uebung_id;
  const pool = useMemo(() => swapPool(bib, cur, { profil, ausstattung, breit, l }), [bib, cur, profil, ausstattung, breit, l]);
  const base = bib?.uebungen?.[cur];
  const orig = original && original !== cur ? bib?.uebungen?.[original] : null;
  return (
    <Sheet label={t.swapTitle} onClose={onClose} closeLabel={t.cancel}>
      <p className="pb-swap-now">{t.swapNow(tx(ex.anzeige?.uebung, l))}</p>
      <p className="mb-dim mb-small">{t.swapHint}{sofort !== undefined ? ` ${t.swapFrom(sofort)}` : ""}</p>
      {orig && (
        <ul className="pb-lib">
          <LibRow u={orig} bib={bib} l={l} t={t} right="↺" onClick={() => onPick(original, true)} />
        </ul>
      )}
      {!pool.length && <p className="mb-dim mb-small">{t.swapNone}</p>}
      <ul className="pb-lib">
        {pool.map(({ id, u }) => <LibRow key={id} u={u} bib={bib} l={l} t={t} right="→" onClick={() => onPick(id, false)} />)}
      </ul>
      {base && (
        <button type="button" className="mb-link" style={{ marginTop: 8 }} onClick={() => setBreit((b) => !b)}>
          {breit ? t.swapNarrow : t.swapWide(tx(bib.muskelgruppen?.[base.mg], l))}
        </button>
      )}
    </Sheet>
  );
}

// ---------- Ausstattung ----------
export function EquipmentPicker({ bib, profil, value, l, onChange }) {
  const t = pbT(l);
  const gruppen = useMemo(() => profilEquipmentGruppen(bib, profil), [bib, profil]);
  const tags = useMemo(() => [...gruppen.geraete, ...gruppen.zuhause], [gruppen]);
  if (!bib || !tags.length) return null;
  // Ohne Auswahl: Gym und Körpergewicht alles, Home-Gym die Grundausstattung (siehe standardAusstattung)
  const basis = standardAusstattung(bib, profil) || tags;
  const has = (k) => (value || basis).includes(k);
  const toggle = (k) => {
    const cur = value || basis;
    const next = cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k];
    const gleich = next.length === basis.length && basis.every((x) => next.includes(x));
    onChange(gleich ? null : next);
  };
  const chips = (list) => (
    <div className="pb-chips">
      {list.map((k) => (
        <button key={k} type="button" className={`mb-pill${has(k) ? " is-on" : ""}`} aria-pressed={has(k)} onClick={() => toggle(k)}>{tx(bib.equipment[k], l)}</button>
      ))}
    </div>
  );
  // Überschriften nur, wenn es beide Gruppen gibt (Home-Gym)
  const beide = gruppen.geraete.length > 0 && gruppen.zuhause.length > 0;
  return (
    <div className="pb-equip">
      <div className="mb-label">{t.equipLabel}</div>
      <p className="mb-dim mb-small">{t.equipHint[profil] || t.equipHint.homegym}</p>
      {beide && <div className="pb-equip-group">{t.equipGeraete}</div>}
      {gruppen.geraete.length > 0 && chips(gruppen.geraete)}
      {beide && <div className="pb-equip-group">{t.equipZuhause}</div>}
      {gruppen.zuhause.length > 0 && chips(gruppen.zuhause)}
      {value && <button type="button" className="mb-link" onClick={() => onChange(null)}>{profil === "homegym" ? t.equipReset : t.equipAll}</button>}
    </div>
  );
}

// ---------- Auswahl: Vorlage oder selbst bauen ----------
export function ModeChoice({ l, value, onPick }) {
  const t = pbT(l);
  return (
    <div className="pb-mode">
      <div className="mb-label">{t.modeLabel}</div>
      <div className="pb-mode-grid">
        <button type="button" className={`pb-mode-btn${value === "vorlage" ? " is-on" : ""}`} onClick={() => onPick("vorlage")}>
          <b>{t.tplTitle}</b><span>{t.tplText}</span>
        </button>
        <button type="button" className={`pb-mode-btn${value === "eigen" ? " is-on" : ""}`} onClick={() => onPick("eigen")}>
          <b>{t.ownTitle}</b><span>{t.ownText}</span>
        </button>
      </div>
      <p className="mb-dim mb-small">{t.modeHint}</p>
    </div>
  );
}

// Kurzfassung des eigenen Plans im Plan-Reiter
export function OwnPlanCard({ plan, l, onEdit }) {
  const t = pbT(l);
  const days = Object.values(plan?.trainingstage || {});
  return (
    <div className="mb-card">
      <div className="mb-label">{t.ownCard}</div>
      <h2 className="mb-session-title">{tx(plan.anzeige?.titel, l)}</h2>
      <p className="mb-dim mb-small">{t.ownMeta(days.length, days.reduce((a, d) => a + (d.uebungen?.length || 0), 0))}</p>
      <ul className="pb-summary">
        {plan.wochenmuster.map((w, i) => (
          <li key={i} className={w.vorlage ? "" : "is-rest"}>
            <span className="mb-dim">{t.weekdays[i].slice(0, 2)}</span>
            <span>{tx(w.anzeige, l)}</span>
          </li>
        ))}
      </ul>
      <button type="button" className="btn btn-outline btn-sm" style={{ marginTop: 14 }} onClick={onEdit}>{t.edit}</button>
    </div>
  );
}

// ---------- Baukasten ----------
function Stepper({ value, min = 0, max = 10, onChange, label }) {
  return (
    <span className="pb-step" role="group" aria-label={label}>
      <button type="button" aria-label="−" disabled={value <= min} onClick={() => onChange(value - 1)}>−</button>
      <b>{value}</b>
      <button type="button" aria-label="+" disabled={value >= max} onClick={() => onChange(value + 1)}>+</button>
    </span>
  );
}

function BuilderExercise({ ex, i, n, l, t, onPatch, onMove, onSwap, onRemove }) {
  const unit = ex.einheit === "sek" ? t.sek : ex.einheit === "min" ? t.min : t.reps;
  return (
    <li className="pb-ex">
      <div className="pb-ex-top">
        <span className="pb-ex-nr">{String(i + 1).padStart(2, "0")}</span>
        <span className="pb-ex-name">
          <b>{tx(ex.anzeige?.uebung, l)}</b>
          <span className="mb-dim mb-small">{tx(ex.anzeige?.muskeln, l)}{ex.pro_seite ? ` · ${t.perSide}` : ""}</span>
        </span>
        <span className="pb-ex-actions">
          <button type="button" className="pb-icon" aria-label={t.up} disabled={i === 0} onClick={() => onMove(-1)}>↑</button>
          <button type="button" className="pb-icon" aria-label={t.down} disabled={i === n - 1} onClick={() => onMove(1)}>↓</button>
          <button type="button" className="pb-icon" aria-label={t.remove} onClick={onRemove}>×</button>
        </span>
      </div>
      <div className="pb-ex-fields">
        <label><span>{t.sets}</span><Stepper value={ex.saetze} min={1} max={10} label={t.sets} onChange={(v) => onPatch({ saetze: v })} /></label>
        <label><span>{unit}</span><input className="pb-input pb-wdh" value={ex.wdh} onChange={(e) => onPatch({ wdh: e.target.value.replace(/[^0-9\-–]/g, "").slice(0, 7) })} /></label>
        <label><span>{t.warm}</span><Stepper value={ex.aufwaermen || 0} min={0} max={4} label={t.warm} onChange={(v) => onPatch({ aufwaermen: v })} /></label>
        <label><span>{t.rest}</span>
          <select className="pb-input" value={ex.pause?.sekunden || 90} onChange={(e) => onPatch({ pause: { sekunden: Number(e.target.value) } })}>
            {PAUSE_OPTIONEN.map((s) => <option key={s} value={s}>{tx(pauseTxt(s), l)}</option>)}
          </select>
        </label>
        <button type="button" className="mb-link" onClick={onSwap}>{t.swap}</button>
      </div>
    </li>
  );
}

export function PlanBuilder({ bib, initial, template, profil, ausstattung, l, onSave, onCancel }) {
  const t = pbT(l);
  const [draft, setDraft] = useState(initial ? JSON.parse(JSON.stringify(initial)) : null);
  const [order, setOrder] = useState(() => Object.keys(initial?.trainingstage || {}));
  const [zuordnung, setZuordnung] = useState(() => (initial?.wochenmuster || []).map((w) => w.vorlage || null));
  const [picker, setPicker] = useState(null); // dayId
  const [swap, setSwap] = useState(null); // { dayId, i }

  if (!bib) return <div className="mb-card"><p className="mb-dim">{t.noLib}</p></div>;

  const start = (p) => {
    setDraft(p);
    setOrder(Object.keys(p.trainingstage));
    setZuordnung(p.wochenmuster.map((w) => w.vorlage || null));
  };
  if (!draft) {
    return (
      <div className="mb-card pb-start">
        <div className="mb-label">{t.start}</div>
        <button type="button" className="pb-mode-btn" onClick={() => {
          const p = emptyOwnPlan(t.defaultName);
          p.trainingstage.T1 = { id: "T1", anzeige: { de: T.de.dayDefault(1), en: T.en.dayDefault(1) }, uebungen: [], dauer_min_geschaetzt: 10 };
          start(p);
        }}><b>{t.startEmpty}</b></button>
        {template && (
          <button type="button" className="pb-mode-btn" onClick={() => start(fromTemplate(template, tx(template.anzeige?.titel, l)))}>
            <b>{t.startTpl}</b><span>{t.startTplHint(tx(template.anzeige?.titel, l))}</span>
          </button>
        )}
        <button type="button" className="mb-link" onClick={onCancel}>{t.cancel}</button>
      </div>
    );
  }

  const setDay = (id, fn) => setDraft((d) => ({ ...d, trainingstage: { ...d.trainingstage, [id]: fn(d.trainingstage[id]) } }));
  const setEx = (id, fn) => setDay(id, (tag) => ({ ...tag, uebungen: fn(tag.uebungen || []) }));
  const addDay = () => {
    const id = nextDayId(draft);
    const n = order.length + 1;
    setDraft((d) => ({ ...d, trainingstage: { ...d.trainingstage, [id]: { id, anzeige: { de: T.de.dayDefault(n), en: T.en.dayDefault(n) }, uebungen: [], dauer_min_geschaetzt: 10 } } }));
    setOrder((o) => [...o, id]);
  };
  const delDay = (id) => {
    setDraft((d) => { const tt = { ...d.trainingstage }; delete tt[id]; return { ...d, trainingstage: tt }; });
    setOrder((o) => o.filter((x) => x !== id));
    setZuordnung((z) => z.map((x) => (x === id ? null : x)));
  };

  const valid = zuordnung.some((id) => id && draft.trainingstage[id]?.uebungen?.length);
  const save = () => {
    const trainingstage = {};
    order.forEach((id) => { trainingstage[id] = normalizeDay(draft.trainingstage[id]); });
    const p = { ...draft, trainingstage, version: (draft.version || 1) + 1 };
    const name = tx(p.anzeige?.titel, l) || t.defaultName;
    p.anzeige = { ...p.anzeige, titel: { de: name, en: name }, split: { de: name, en: name } };
    // Tage ohne Übungen werden zu Ruhetagen
    p.wochenmuster = buildMuster(p, zuordnung.map((id) => (id && trainingstage[id]?.uebungen?.length ? id : null)));
    onSave(p);
  };
  const swapEx = swap && draft.trainingstage[swap.dayId]?.uebungen?.[swap.i];

  return (
    <div className="pb">
      <div className="mb-card pb-head">
        <label className="pb-field">
          <span className="mb-label">{t.planName}</span>
          <input className="pb-input pb-name" value={tx(draft.anzeige?.titel, l)} maxLength={40}
            onChange={(e) => setDraft((d) => ({ ...d, anzeige: { ...d.anzeige, titel: { de: e.target.value, en: e.target.value } } }))} />
        </label>
      </div>

      <div className="mb-label pb-section">{t.days}</div>
      {order.map((id) => {
        const tag = draft.trainingstage[id];
        const list = tag.uebungen || [];
        return (
          <div key={id} className="mb-card pb-day">
            <div className="pb-day-head">
              <input className="pb-input pb-dayname" aria-label={t.dayName} value={tx(tag.anzeige, l)} maxLength={30}
                onChange={(e) => setDay(id, (x) => ({ ...x, anzeige: { de: e.target.value, en: e.target.value } }))} />
              {order.length > 1 && <button type="button" className="mb-link" onClick={() => delDay(id)}>{t.delDay}</button>}
            </div>
            {!list.length && <p className="mb-dim mb-small">{t.noEx}</p>}
            <ol className="pb-exlist">
              {list.map((ex, i) => (
                <BuilderExercise key={`${ex.uebung_id}_${i}`} ex={ex} i={i} n={list.length} l={l} t={t}
                  onPatch={(patch) => setEx(id, (xs) => xs.map((x, k) => (k === i ? { ...x, ...patch } : x)))}
                  onMove={(d) => setEx(id, (xs) => { const ys = [...xs]; const [m] = ys.splice(i, 1); ys.splice(i + d, 0, m); return ys; })}
                  onRemove={() => setEx(id, (xs) => xs.filter((_, k) => k !== i))}
                  onSwap={() => setSwap({ dayId: id, i })} />
              ))}
            </ol>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPicker(id)}>{t.addEx}</button>
          </div>
        );
      })}
      <button type="button" className="btn btn-outline btn-sm" onClick={addDay}>{t.addDay}</button>

      <div className="mb-card pb-week">
        <div className="mb-label">{t.week}</div>
        <p className="mb-dim mb-small">{t.weekHint}</p>
        <ul>
          {t.weekdays.map((wd, i) => (
            <li key={wd}>
              <span>{wd}</span>
              <select className="pb-input" value={zuordnung[i] || ""} onChange={(e) => setZuordnung((z) => z.map((x, k) => (k === i ? e.target.value || null : x)))}>
                <option value="">{t.restDay}</option>
                {order.map((id) => <option key={id} value={id}>{tx(draft.trainingstage[id].anzeige, l)}</option>)}
              </select>
            </li>
          ))}
        </ul>
      </div>

      {!valid && <p className="mb-dim mb-small">{t.invalid}</p>}
      <div className="pb-save">
        <button type="button" className="btn btn-primary btn-sm" disabled={!valid} onClick={save}>{t.save}</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>{t.cancel}</button>
      </div>

      {picker && (
        <ExercisePicker bib={bib} profil={profil} ausstattung={ausstattung} l={l} onClose={() => setPicker(null)}
          onPick={(uid) => setEx(picker, (xs) => [...xs, libExercise(bib, uid, xs.length + 1)])} />
      )}
      {swapEx && (
        <SwapSheet bib={bib} ex={swapEx} profil={profil} ausstattung={ausstattung} l={l} onClose={() => setSwap(null)}
          onPick={(uid) => {
            setEx(swap.dayId, (xs) => xs.map((x, k) => {
              if (k !== swap.i) return x;
              const neu = libExercise(bib, uid, x.nr);
              return { ...neu, saetze: x.saetze, aufwaermen: x.aufwaermen || 0, pause: x.pause, wdh: neu.einheit === (x.einheit || "wdh") ? x.wdh : neu.wdh };
            }));
            setSwap(null);
          }} />
      )}
    </div>
  );
}
