import { tx } from "./tx";
import { dateTxt } from "./engine/plan.js";
import "./plan-anpassungen.css";
import Md from "./Md";

// Anzeige des flexiblen Plans in "Mein Bereich": aktive Anpassungen, Vorschläge, Verlauf.

const T = {
  de: {
    label: "DEIN PLAN PASST SICH AN",
    fewer: "weniger Sätze",
    half: "halbe Satzzahl",
    minusOne: "ein Satz weniger pro Übung",
    until: (d) => `bis ${d}`,
    sessionsLeft: (n) => (n === 1 ? "noch 1 Einheit" : `noch ${n} Einheiten`),
    rir: (n) => `${n} Wiederholungen im Tank`,
    noProg: "keine Steigerung",
    paused: (d) => `Pausiert bis ${d}`,
    history: "ÄNDERUNGEN AM PLAN",
    historyEmpty: "Noch keine Änderungen. Sobald du trainierst, passt sich dein Plan an: Übungen tauschen, Sätze anpassen, Tage verschieben.",
    reset: "Alle Anpassungen zurücksetzen",
    resetHint: "Der Plan ist dann wieder genau so wie im Original.",
    adjusted: "Angepasst",
    target: "Ziel",
  },
  en: {
    label: "YOUR PLAN IS ADAPTING",
    fewer: "fewer sets",
    half: "half the sets",
    minusOne: "one set less per exercise",
    until: (d) => `until ${d}`,
    sessionsLeft: (n) => (n === 1 ? "1 session left" : `${n} sessions left`),
    rir: (n) => `${n} reps in the tank`,
    noProg: "no increases",
    paused: (d) => `Paused until ${d}`,
    history: "CHANGES TO YOUR PLAN",
    historyEmpty: "No changes yet. As you train, your plan adapts: swapping exercises, adjusting sets, moving days.",
    reset: "Reset all adjustments",
    resetHint: "Your plan will be exactly like the original again.",
    adjusted: "Adjusted",
    target: "Target",
  },
};
const planT = (l) => T[l] || T.de;

function volumeLine(v, l, sessions, today) {
  const t = planT(l);
  const parts = [];
  if (v.faktor) parts.push(v.faktor <= 0.5 ? t.half : t.fewer);
  if (v.delta) parts.push(t.minusOne);
  if (v.rir) parts.push(t.rir(v.rir));
  if (v.progression === false) parts.push(t.noProg);
  if (v.bis) parts.push(t.until(dateTxt(v.bis, l)));
  else if (v.einheiten) {
    const used = sessions.filter((s) => s.abgeschlossen && s.datum >= v.ab && s.datum < today).length;
    parts.push(t.sessionsLeft(Math.max(1, v.einheiten - used)));
  }
  const s = parts.join(" · ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// Karte über der heutigen Einheit. Erscheint nur, wenn es etwas zu zeigen gibt.
export function PlanCard({ anp, volumen = [], pausiert = [], sessions = [], today, l, onAnswer }) {
  const t = planT(l);
  const props = anp?.vorschlaege || [];
  if (!props.length && !volumen.length && !pausiert.length) return null;
  return (
    <div className="pa-card">
      <div className="mb-label">{t.label}</div>
      {volumen.length > 0 && (
        <ul className="pa-list">
          {volumen.map((v, i) => <li key={i}>{volumeLine(v, l, sessions, today)}</li>)}
        </ul>
      )}
      {pausiert.length > 0 && (
        <ul className="pa-list">
          {pausiert.map((e) => <li key={e.basis}><b>{tx(e.anzeige?.uebung, l)}</b> · {t.paused(dateTxt(e.pausiert, l))}</li>)}
        </ul>
      )}
      {props.map((p) => (
        <div key={p.id} className="pa-prop">
          <p><Md inline text={tx(p.text, l)} /></p>
          <div className="pa-actions">
            {p.optionen.map((o, i) => (
              <button key={o.id} type="button" className={`btn btn-sm ${i === 0 ? "btn-primary" : "btn-outline"}`} onClick={() => onAnswer(p.id, o.id)}>{tx(o.label, l)}</button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// Kurzinfo direkt an der Übung
export function ExerciseChanges({ ex, l }) {
  if (!ex?.aenderungen?.length && !ex?.technik_extra?.length) return null;
  const t = planT(l);
  return (
    <div className="pa-ex">
      <span className="pa-tag">{t.adjusted}</span>
      <span>{ex.aenderungen.map((a) => tx(a, l)).join(" · ")}</span>
      {ex.technik_extra?.length > 0 && <span className="pa-tech">{ex.technik_extra.map((x) => tx(x, l)).join(" · ")}</span>}
    </div>
  );
}

// Verlauf im Plan-Tab
export function PlanHistory({ anp, l, onReset }) {
  const t = planT(l);
  const list = [...(anp?.verlauf || [])].sort((a, b) => (a.datum < b.datum ? 1 : a.datum > b.datum ? -1 : 0));
  return (
    <div className="mb-card pa-history">
      <div className="mb-label">{t.history}</div>
      {!list.length ? <p className="mb-dim mb-small" style={{ marginTop: 10 }}>{t.historyEmpty}</p> : (
        <ul>
          {list.slice(0, 12).map((v, i) => (
            <li key={i}>
              <span className="mb-dim mb-small">{dateTxt(v.datum, l)}</span>
              <span><Md inline text={tx(v.text, l)} /></span>
            </li>
          ))}
        </ul>
      )}
      {(list.length > 0 || Object.keys(anp?.uebung || {}).length > 0 || anp?.muster) && (
        <>
          <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: 14 }} onClick={onReset}>{t.reset}</button>
          <p className="mb-dim mb-small">{t.resetHint}</p>
        </>
      )}
    </div>
  );
}
