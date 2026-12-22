import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { tx } from "./tx";
import { search, swapPool, profilEquipmentGruppen, standardAusstattung, PAUSE_OPTIONEN, pauseTxt } from "./engine/bibliothek.js";
import MuscleMap, { ExerciseMuscles } from "./MuscleMap";
import { Icon } from "./Icons";
import "./plan-builder.css";
import "./plan-tab.css";

// Bausteine für den Plan-Reiter in "Mein Bereich": Übung hinzufügen (Figur), tauschen, Ausstattung, Übungszeile.
// IDs aus der Bibliothek werden nie angezeigt, nur die Anzeige-Felder.

const T = {
  de: {
    sets: "Sätze", reps: "Wdh.", sek: "Sek.", min: "Min.", warm: "Aufwärmen", rest: "Pause",
    up: "Nach oben", down: "Nach unten", swap: "Tauschen", remove: "Entfernen", edit: "Bearbeiten",
    cancel: "Abbrechen",
    // Bibliothek
    library: "ÜBUNG HINZUFÜGEN",
    searchPh: "Übung suchen …",
    all: "Alle",
    allMuscles: "Alle Muskeln",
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
  },
  en: {
    sets: "Sets", reps: "reps", sek: "sec", min: "min", warm: "Warm-up", rest: "Rest",
    up: "Move up", down: "Move down", swap: "Swap", remove: "Remove", edit: "Edit",
    cancel: "Cancel",
    library: "ADD EXERCISE",
    searchPh: "Search exercises …",
    all: "All",
    allMuscles: "All muscles",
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
  },
};
export const pbT = (l) => T[l] || T.de;

export function Sheet({ label, onClose, children, closeLabel, wide = false }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);
  return createPortal(
    <div className="pb-overlay" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`pb-sheet${wide ? " is-wide" : ""}`} role="dialog" aria-modal="true" aria-label={label}>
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
          <span className="pb-lvl" title={tx(bib.level?.[String(u.level)], l)} aria-label={tx(bib.level?.[String(u.level)], l)}>
            {[1, 2, 3].map((k) => <i key={k} className={k <= (u.level || 1) ? "is-on" : ""} />)}
          </span>
          {tx(u.muskeln, l)}{u.pro_seite ? ` · ${t.perSide}` : ""}
        </span>
        {eq && <span className="pb-lib-eq">{eq}</span>}
        <span className="pb-lib-right" aria-hidden="true">{right}</span>
      </button>
    </li>
  );
}

// ---------- Bibliothek: Übung hinzufügen (Figur + Liste) ----------
export function ExercisePicker({ bib, profil, ausstattung, l, onPick, onClose, startMg = null }) {
  const t = pbT(l);
  const [q, setQ] = useState("");
  const [mg, setMg] = useState(startMg);
  const [added, setAdded] = useState([]);
  // Einmal suchen (Text + Ausstattung), dann je Muskelgruppe zählen und filtern
  const hits = useMemo(() => search(bib, { q, profil, ausstattung, l }), [bib, q, profil, ausstattung, l]);
  const counts = useMemo(() => hits.reduce((a, { u }) => ({ ...a, [u.mg]: (a[u.mg] || 0) + 1 }), {}), [hits]);
  const list = mg ? hits.filter(({ u }) => u.mg === mg) : hits;
  return (
    <Sheet label={t.library} onClose={onClose} closeLabel={t.close} wide>
      <div className="pb-picker">
        <div className="pb-picker-map">
          <MuscleMap bib={bib} value={mg} counts={counts} l={l} onChange={setMg} />
        </div>
        <div className="pb-picker-list">
          <input className="pb-input pb-search" type="search" value={q} placeholder={t.searchPh} onChange={(e) => setQ(e.target.value)} />
          <p className="pb-picker-count">
            <b>{mg ? tx(bib.muskelgruppen?.[mg], l) : t.allMuscles}</b>
            <span>{t.results(list.length)}</span>
          </p>
          <ul className="pb-lib">
            {list.slice(0, 150).map(({ id, u }) => {
              const n = added.filter((x) => x === id).length;
              return <LibRow key={id} u={u} bib={bib} l={l} t={t} active={n > 0} right={n > 0 ? <Icon name="haken" size={16} /> : <Icon name="plus" size={16} />}
                onClick={() => { onPick(id); setAdded((a) => [...a, id]); }} />;
            })}
          </ul>
        </div>
      </div>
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

// ---------- Baukasten ----------
export function Stepper({ value, min = 0, max = 10, onChange, label }) {
  return (
    <span className="pb-step" role="group" aria-label={label}>
      <button type="button" aria-label="−" disabled={value <= min} onClick={() => onChange(value - 1)}>−</button>
      <b>{value}</b>
      <button type="button" aria-label="+" disabled={value >= max} onClick={() => onChange(value + 1)}>+</button>
    </span>
  );
}

// Pausen zur Auswahl. Eine Pause aus der Vorlage, die nicht in der Liste steht, bleibt wählbar.
const pauseOptions = (ex) => {
  const cur = ex.pause?.sekunden || 90;
  const list = PAUSE_OPTIONEN.map((s) => [s, s === cur && ex.pause?.anzeige ? ex.pause.anzeige : pauseTxt(s)]);
  return PAUSE_OPTIONEN.includes(cur) ? list : [...list, [cur, ex.pause?.anzeige || pauseTxt(cur)]].sort((a, b) => a[0] - b[0]);
};

// Eine Übung im Plan-Reiter: zugeklappt Name + Sätze, aufgeklappt Sätze, Wiederholungen, Aufwärmen, Pause.
export function BuilderExercise({ ex, i, n, l, t, open, onToggle, onPatch, onMove, onSwap, onRemove, grip, flag }) {
  const unit = ex.einheit === "sek" ? t.sek : ex.einheit === "min" ? t.min : t.reps;
  return (
    <li className={`pb-ex${open ? " is-open" : ""}`}>
      <div className={`pb-ex-top${grip ? " has-grip" : ""}`}>
        {grip}
        <span className="pb-ex-nr">{String(i + 1).padStart(2, "0")}</span>
        <button type="button" className="pb-ex-name" aria-expanded={open} onClick={onToggle}>
          <b>{tx(flag?.name || ex.anzeige?.uebung, l)}</b>
          {flag?.text && <span className="pb-ex-flag"><Icon name="verlauf" size={13} />{flag.text}</span>}
          <span className="pb-ex-sum">{tx(ex.anzeige?.saetze_wdh, l)} · {t.rest} {tx(ex.pause?.anzeige || pauseTxt(ex.pause?.sekunden || 90), l)}</span>
        </button>
        <span className="pb-ex-actions">
          <button type="button" className="pb-icon" title={t.swap} aria-label={t.swap} onClick={onSwap}><Icon name="tauschen" size={16} /></button>
          <button type="button" className="pb-icon" title={t.edit} aria-label={t.edit} aria-expanded={open} onClick={onToggle}><Icon name={open ? "hoch" : "runter"} size={16} /></button>
        </span>
      </div>
      {open && (
        <div className="pb-ex-more">
          <div className="pb-ex-fields">
            <label><span>{t.sets}</span><Stepper value={ex.saetze} min={1} max={10} label={t.sets} onChange={(v) => onPatch({ saetze: v })} /></label>
            <label><span>{unit}{ex.pro_seite ? ` · ${t.perSide}` : ""}</span><input className="pb-input pb-wdh" inputMode="numeric" value={ex.wdh} onChange={(e) => onPatch({ wdh: e.target.value.replace(/[^0-9\-–]/g, "").slice(0, 7) })} /></label>
            <label><span>{t.warm}</span><Stepper value={ex.aufwaermen || 0} min={0} max={4} label={t.warm} onChange={(v) => onPatch({ aufwaermen: v })} /></label>
            <label><span>{t.rest}</span>
              <select className="pb-input" value={ex.pause?.sekunden || 90} onChange={(e) => onPatch({ pause: { sekunden: Number(e.target.value) } })}>
                {pauseOptions(ex).map(([s, txt]) => <option key={s} value={s}>{tx(txt, l)}</option>)}
              </select>
            </label>
          </div>
          <ExerciseMuscles id={ex.uebung_id} l={l} fallback={ex.anzeige?.muskeln ? <p className="pb-ex-muscles">{tx(ex.anzeige.muskeln, l)}</p> : null} />
          <div className="pb-ex-tools">
            <button type="button" className="pb-tool" disabled={i === 0} onClick={() => onMove(-1)}><Icon name="hoch" size={15} />{t.up}</button>
            <button type="button" className="pb-tool" disabled={i === n - 1} onClick={() => onMove(1)}><Icon name="runter" size={15} />{t.down}</button>
            <button type="button" className="pb-tool" onClick={onSwap}><Icon name="tauschen" size={15} />{t.swap}</button>
            <button type="button" className="pb-tool is-danger" onClick={onRemove}><Icon name="entfernen" size={15} />{t.remove}</button>
          </div>
        </div>
      )}
    </li>
  );
}
