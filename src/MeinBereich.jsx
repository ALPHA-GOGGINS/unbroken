import { useEffect, useMemo, useState } from "react";
import { supabase } from "./supabase";
import { tx } from "./tx";
import AdminContent from "./AdminContent";

// "Mein Bereich" im Mattschwarz-Design. Liest Plan und Inhalte aus Supabase (Content-Paket v4).
// Fortschritt wird vorerst nur auf diesem Gerät gespeichert (localStorage), bis das Logging steht.

const EQUIPMENT_FROM_PROFILE = { gym: "gym", home_gym: "homegym", bodyweight: "bodyweight" };
const LEVEL_FROM_PROFILE = { beginner: "anfaenger", intermediate: "fortgeschritten", experienced: "fortgeschritten" };

const START_KEY = "ub_start_datum";
const PLAN_KEY = "ub_plan_wahl";

const T = {
  de: {
    tabs: [["heute", "Heute"], ["woche", "Woche"], ["kopf", "Kopf"], ["plan", "Plan"]],
    greet: (h) => (h < 11 ? "Guten Morgen" : h < 18 ? "Hallo" : "Guten Abend"),
    day: (n) => `Tag ${n}`,
    today: "HEUTE",
    rest: "Ruhetag",
    restTitle: "Heute ist Ruhetag.",
    restText: "Erholung ist Teil des Plans. Sie bricht deine Serie nicht. Mach die Aufgabe für den Kopf und schlaf genug.",
    nextUp: "Als Nächstes",
    meta: (n, min) => `${n} Übungen · ca. ${min} Min`,
    setsDone: (a, b) => `${a}/${b} Sätze`,
    rest_: "Pause",
    muscles: "Muskeln",
    technique: "Technik",
    progression: "Progression",
    level: (a, b) => `Stufe ${a} von ${b}`,
    finished: "Einheit erledigt. Stark.",
    reset: "Zurücksetzen",
    week: "DEINE WOCHE",
    weekNote: "Tipp einen Tag an, um die Einheit zu sehen.",
    weekdays: ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"],
    short: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"],
    task: "AUFGABE FÜR DEN KOPF",
    challenge: (n) => `40 Days Unbroken · Tag ${n} von 40`,
    milestone: "MEILENSTEIN",
    modules: "MENTAL-MODULE",
    unlocked: (a, b) => `${a} von ${b} freigeschaltet · alle 3 Tage ein neues`,
    locked: (n) => `ab Tag ${n}`,
    read: (n) => `${n} Min lesen`,
    back: "Zurück",
    planTitle: "DEIN PLAN",
    block: (w, d) => `${w}-Wochen-Block · Entlastung in Woche ${d}`,
    weekHint: (w) => `Woche ${w}`,
    choose: "PLAN WÄHLEN",
    chooseHint: "Kommt aus deinem Onboarding. Als Admin kannst du hier jede Kombination testen.",
    equipment: [["gym", "Gym"], ["homegym", "Home-Gym"], ["bodyweight", "Körpergewicht"]],
    levels: [["anfaenger", "Anfänger"], ["fortgeschritten", "Fortgeschritten"]],
    daysPerWeek: "Tage pro Woche",
    startDate: "STARTDATUM",
    startHint: "Ab hier zählen Tag, Challenge und Mental-Module.",
    restart: "Heute neu starten",
    admin: "Inhalte prüfen (nur Admin)",
    loading: "Lädt …",
    noPlan: "Für diese Kombination gibt es keinen Plan.",
  },
  en: {
    tabs: [["heute", "Today"], ["woche", "Week"], ["kopf", "Mind"], ["plan", "Plan"]],
    greet: (h) => (h < 11 ? "Good morning" : h < 18 ? "Hello" : "Good evening"),
    day: (n) => `Day ${n}`,
    today: "TODAY",
    rest: "Rest day",
    restTitle: "Today is a rest day.",
    restText: "Recovery is part of the plan. It doesn't break your streak. Do the mind task and get enough sleep.",
    nextUp: "Up next",
    meta: (n, min) => `${n} exercises · approx. ${min} min`,
    setsDone: (a, b) => `${a}/${b} sets`,
    rest_: "Rest",
    muscles: "Muscles",
    technique: "Technique",
    progression: "Progression",
    level: (a, b) => `Level ${a} of ${b}`,
    finished: "Session done. Strong.",
    reset: "Reset",
    week: "YOUR WEEK",
    weekNote: "Tap a day to see its session.",
    weekdays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    short: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
    task: "TASK FOR YOUR MIND",
    challenge: (n) => `40 Days Unbroken · day ${n} of 40`,
    milestone: "MILESTONE",
    modules: "MENTAL MODULES",
    unlocked: (a, b) => `${a} of ${b} unlocked · a new one every 3 days`,
    locked: (n) => `from day ${n}`,
    read: (n) => `${n} min read`,
    back: "Back",
    planTitle: "YOUR PLAN",
    block: (w, d) => `${w}-week block · deload in week ${d}`,
    weekHint: (w) => `Week ${w}`,
    choose: "CHOOSE PLAN",
    chooseHint: "Comes from your onboarding. As admin you can test any combination here.",
    equipment: [["gym", "Gym"], ["homegym", "Home gym"], ["bodyweight", "Bodyweight"]],
    levels: [["anfaenger", "Beginner"], ["fortgeschritten", "Advanced"]],
    daysPerWeek: "Days per week",
    startDate: "START DATE",
    startHint: "Day count, challenge and mental modules count from here.",
    restart: "Restart today",
    admin: "Check content (admin only)",
    loading: "Loading …",
    noPlan: "There is no plan for this combination.",
  },
};

const isoDay = (d) => d.toISOString().slice(0, 10);
const read = (k, fallback) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; } catch { return fallback; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* privater Modus */ } };

function useStartDate() {
  const [start, setStart] = useState(() => read(START_KEY, null) || (() => { const d = isoDay(new Date()); write(START_KEY, d); return d; })());
  const dayNr = Math.max(1, Math.floor((Date.now() - new Date(start + "T00:00:00").getTime()) / 86400000) + 1);
  const restart = () => { const d = isoDay(new Date()); write(START_KEY, d); setStart(d); };
  return { start, dayNr, restart };
}

// ---------- Übung mit Sätzen zum Abhaken ----------
function Exercise({ ex, l, t, done, onToggle }) {
  const [open, setOpen] = useState(false);
  const a = ex.anzeige || {};
  const sets = ex.saetze || 1;
  const count = done.filter(Boolean).length;
  const complete = count === sets;
  return (
    <li className={`mb-ex${complete ? " is-done" : ""}`}>
      <button type="button" className="mb-ex-head" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="mb-ex-name">{tx(a.uebung, l)}</span>
        <span className="mb-ex-sets">{tx(a.saetze_wdh, l)}{a.stufe ? ` · ${tx(a.stufe, l)}` : ""}</span>
        <span className="mb-ex-chev" aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      <div className="mb-ex-row">
        <div className="mb-setchips" role="group" aria-label={t.setsDone(count, sets)}>
          {Array.from({ length: sets }, (_, i) => (
            <button key={i} type="button" className={`mb-chip${done[i] ? " is-on" : ""}`} aria-pressed={!!done[i]} onClick={() => onToggle(i)}>
              {i + 1}
            </button>
          ))}
        </div>
        <span className="mb-ex-rest">{t.rest_} {tx(ex.pause?.anzeige, l)}</span>
      </div>
      {open && (
        <div className="mb-ex-more">
          {ex.hinweis && <p>{tx(ex.hinweis, l)}</p>}
          {ex.technik && <p><b>{t.technique}:</b> {tx(ex.technik, l)}</p>}
          {a.muskeln && <p className="mb-dim"><b>{t.muscles}:</b> {tx(a.muskeln, l)}</p>}
          {ex.stufen?.length > 0 && (
            <div className="mb-steps">
              <div className="mb-label">{t.progression}</div>
              <ol>
                {ex.stufen.map((s) => (
                  <li key={s.stufe} className={s.stufe === ex.start_stufe ? "is-current" : ""}>
                    <span>{tx(s.anzeige, l)}</span>
                    <span className="mb-dim">{s.wdh}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}
    </li>
  );
}

function Session({ tag, l, t, storeKey, label }) {
  const [done, setDone] = useState(() => read(storeKey, {}));
  const toggle = (nr, i) => setDone((d) => {
    const arr = [...(d[nr] || [])]; arr[i] = !arr[i];
    const next = { ...d, [nr]: arr }; write(storeKey, next); return next;
  });
  const total = tag.uebungen.reduce((s, e) => s + (e.saetze || 1), 0);
  const count = tag.uebungen.reduce((s, e) => s + (done[e.nr] || []).filter(Boolean).length, 0);
  return (
    <>
      <div className="mb-card">
        <div className="mb-card-top">
          <span className="mb-label">{label ? label : <><span className="mb-live" />{t.today}</>}</span>
          <span className="mb-dim mb-small">{t.setsDone(count, total)}</span>
        </div>
        <h2 className="mb-session-title">{tx(tag.anzeige, l)}</h2>
        <div className="mb-dim mb-small">{t.meta(tag.uebungen.length, tag.dauer_min_geschaetzt)}</div>
        <div className="mb-bar"><span style={{ width: `${(count / total) * 100}%` }} /></div>
        {count === total && (
          <div className="mb-finished">
            {t.finished}
            <button type="button" className="mb-link" onClick={() => { write(storeKey, {}); setDone({}); }}>{t.reset}</button>
          </div>
        )}
      </div>
      <ul className="mb-exlist">
        {tag.uebungen.map((ex) => (
          <Exercise key={ex.nr} ex={ex} l={l} t={t} done={done[ex.nr] || []} onToggle={(i) => toggle(ex.nr, i)} />
        ))}
      </ul>
    </>
  );
}

// ---------- Kopf: Challenge-Aufgabe + Module ----------
function MindTask({ challenge, dayNr, l, t }) {
  if (!challenge?.tage?.length) return null;
  const cDay = ((dayNr - 1) % 40) + 1;
  const day = challenge.tage.find((d) => d.tag === cDay);
  if (!day) return null;
  return (
    <div className="mb-task">
      <div className="mb-label">{t.task}</div>
      <p className="mb-task-text">{tx(day.mental_aufgabe?.text, l)}</p>
      <div className="mb-dim mb-small">{t.challenge(cDay)}</div>
      {day.meilenstein && (
        <div className="mb-milestone">
          <div className="mb-label">{t.milestone}</div>
          <p>{tx(day.meilenstein.standard, l)}</p>
        </div>
      )}
    </div>
  );
}

function Modules({ mental, dayNr, l, t }) {
  const [openId, setOpenId] = useState(null);
  const mods = useMemo(() => [...(mental?.module || [])].sort((a, b) => a.reihenfolge - b.reihenfolge), [mental]);
  if (!mods.length) return null;
  const unlocked = Math.min(mods.length, Math.floor((dayNr - 1) / 3) + 1);
  const current = mods.find((m) => m.modul_id === openId);

  if (current) {
    return (
      <article className="mb-article">
        <button type="button" className="mb-link" onClick={() => setOpenId(null)}>← {t.back}</button>
        <h2 className="mb-article-title">{tx(current.anzeige?.titel, l)}</h2>
        <p className="mb-dim">{tx(current.anzeige?.untertitel, l)} · {t.read(tx(current.lesezeit_min, l))}</p>
        <div className="mb-article-body">
          {tx(current.text, l).split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}
        </div>
      </article>
    );
  }

  return (
    <div>
      <div className="mb-label">{t.modules}</div>
      <p className="mb-dim mb-small" style={{ margin: "6px 0 14px" }}>{t.unlocked(unlocked, mods.length)}</p>
      <ul className="mb-modlist">
        {mods.map((m, i) => {
          const open = i < unlocked;
          return (
            <li key={m.modul_id}>
              <button type="button" disabled={!open} className={`mb-mod${open ? "" : " is-locked"}`} onClick={() => setOpenId(m.modul_id)}>
                <span className="mb-mod-nr">{String(i + 1).padStart(2, "0")}</span>
                <span className="mb-mod-text">
                  <span className="mb-mod-title">{tx(m.anzeige?.titel, l)}</span>
                  <span className="mb-dim mb-small">{open ? tx(m.anzeige?.untertitel, l) : t.locked(i * 3 + 1)}</span>
                </span>
                <span aria-hidden="true">{open ? "→" : "·"}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Segmented({ options, value, onChange }) {
  return (
    <div className="segmented mb-seg" role="group">
      {options.map(([id, label]) => (
        <button key={id} type="button" className={value === id ? "is-on" : ""} aria-pressed={value === id} onClick={() => onChange(id)}>{label}</button>
      ))}
    </div>
  );
}

// ---------- Hauptkomponente ----------
export default function MeinBereich({ lang, profile }) {
  const l = lang === "de" ? "de" : "en";
  const t = T[l];
  const { start, dayNr, restart } = useStartDate();

  const [choice, setChoice] = useState(() => read(PLAN_KEY, null) || {
    equipment: EQUIPMENT_FROM_PROFILE[profile?.equipment] || "gym",
    level: LEVEL_FROM_PROFILE[profile?.training_level] || "anfaenger",
    tage: Math.min(7, Math.max(3, Number(profile?.days_per_week) || 4)),
  });
  const setChoiceKey = (k, v) => setChoice((c) => { const n = { ...c, [k]: v }; write(PLAN_KEY, n); return n; });

  const [plan, setPlan] = useState(null);
  const [docs, setDocs] = useState({});
  const [state, setState] = useState("loading");
  const [tab, setTab] = useState("heute");
  const todayIdx = (new Date().getDay() + 6) % 7; // Montag = 0
  const [weekSel, setWeekSel] = useState(todayIdx);

  useEffect(() => {
    let off = false;
    setState("loading");
    supabase.from("training_plans").select("daten")
      .eq("equipment", choice.equipment).eq("level", choice.level).eq("tage", choice.tage).maybeSingle()
      .then(({ data, error }) => {
        if (off) return;
        if (error || !data) { setPlan(null); setState("missing"); } else { setPlan(data.daten); setState("ok"); }
      });
    return () => { off = true; };
  }, [choice]);

  useEffect(() => {
    supabase.from("content_docs").select("doc_id, daten").in("doc_id", ["mental_module", "challenge_40_tage", "ui_labels"])
      .then(({ data }) => setDocs(Object.fromEntries((data || []).map((r) => [r.doc_id, r.daten]))));
  }, []);

  const muster = plan?.wochenmuster || [];
  const todayEntry = muster[todayIdx];
  const todayTag = todayEntry?.vorlage ? plan?.trainingstage?.[todayEntry.vorlage] : null;
  const nextEntry = muster.slice(todayIdx + 1).concat(muster.slice(0, todayIdx)).find((w) => w.vorlage);
  const blockWeek = plan ? Math.min(plan.block.wochen, Math.floor((dayNr - 1) / 7) + 1) : 1;
  const weekMod = plan?.block?.wochen_modifikatoren?.find((w) => w.woche === blockWeek);
  const selEntry = muster[weekSel];
  const selTag = selEntry?.vorlage ? plan?.trainingstage?.[selEntry.vorlage] : null;
  const disclaimer = docs.ui_labels?.disclaimer;

  return (
    <div className="mb">
      <header className="mb-top">
        <div>
          <div className="mb-label">{t.day(dayNr)} · {t.weekHint(blockWeek)}</div>
          <h1 className="mb-h1">{t.greet(new Date().getHours())}.</h1>
          {plan && <p className="mb-dim">{tx(plan.anzeige?.titel, l)}</p>}
        </div>
        <div className="mb-weekstrip" aria-hidden="true">
          {t.short.map((d, i) => {
            const w = muster[i];
            const cls = !w ? "" : w.typ === "ruhe" ? "is-rest" : i < todayIdx ? "is-past" : "";
            return (
              <div key={d} className={`mb-wd ${cls}${i === todayIdx ? " is-today" : ""}`}>
                <span>{d}</span><i />
              </div>
            );
          })}
        </div>
      </header>

      <nav className="mb-tabs" aria-label="Mein Bereich">
        {t.tabs.map(([id, label]) => (
          <button key={id} type="button" className={tab === id ? "is-on" : ""} aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>
        ))}
      </nav>

      {state === "loading" && <p className="mb-dim">{t.loading}</p>}
      {state === "missing" && tab !== "plan" && <p className="mb-dim">{t.noPlan}</p>}

      {state === "ok" && tab === "heute" && (
        <div className="mb-grid">
          <section>
            {weekMod?.hinweis && tx(weekMod.hinweis, l) && <p className="mb-weeknote">{tx(weekMod.hinweis, l)}</p>}
            {todayTag ? (
              <Session key={`heute_${todayEntry.vorlage}`} tag={todayTag} l={l} t={t} storeKey={`ub_saetze_${isoDay(new Date())}_${todayEntry.vorlage}`} />
            ) : (
              <div className="mb-card">
                <span className="mb-label">{t.today}</span>
                <h2 className="mb-session-title">{t.restTitle}</h2>
                <p className="mb-dim">{t.restText}</p>
                {nextEntry && <p className="mb-small" style={{ marginTop: 12 }}>{t.nextUp}: <b>{tx(nextEntry.anzeige, l)}</b></p>}
              </div>
            )}
          </section>
          <aside>
            <MindTask challenge={docs.challenge_40_tage} dayNr={dayNr} l={l} t={t} />
          </aside>
        </div>
      )}

      {state === "ok" && tab === "woche" && (
        <div className="mb-grid">
          <section>
            <div className="mb-label">{t.week}</div>
            <p className="mb-dim mb-small" style={{ margin: "6px 0 14px" }}>{t.weekNote}</p>
            <ul className="mb-weeklist">
              {muster.map((w, i) => (
                <li key={i}>
                  <button type="button"
                    className={`mb-wrow${w.typ === "ruhe" ? " is-rest" : ""}${i === todayIdx ? " is-today" : ""}${i === weekSel ? " is-sel" : ""}`}
                    onClick={() => setWeekSel(i)}>
                    <span className="mb-wrow-day">{t.weekdays[i]}</span>
                    <span className="mb-wrow-name">{tx(w.anzeige, l)}</span>
                    {w.vorlage && <span className="mb-dim mb-small">~{plan.trainingstage[w.vorlage]?.dauer_min_geschaetzt} Min</span>}
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <section>
            {selTag ? (
              <Session key={`w_${weekSel}`} tag={selTag} l={l} t={t} label={weekSel === todayIdx ? null : t.weekdays[weekSel]} storeKey={`ub_saetze_vorschau_${selEntry.vorlage}`} />
            ) : (
              <div className="mb-card">
                <h2 className="mb-session-title">{t.rest}</h2>
                <p className="mb-dim">{t.restText}</p>
              </div>
            )}
          </section>
        </div>
      )}

      {tab === "kopf" && (
        <div className="mb-grid">
          <section><Modules mental={docs.mental_module} dayNr={dayNr} l={l} t={t} /></section>
          <aside><MindTask challenge={docs.challenge_40_tage} dayNr={dayNr} l={l} t={t} /></aside>
        </div>
      )}

      {tab === "plan" && (
        <div className="mb-grid">
          <section>
            {plan && (
              <div className="mb-card">
                <div className="mb-label">{t.planTitle}</div>
                <h2 className="mb-session-title">{tx(plan.anzeige?.split, l)}</h2>
                <p className="mb-dim">{tx(plan.anzeige?.begruendung, l)}</p>
                <p className="mb-small" style={{ marginTop: 12 }}>{t.block(plan.block.wochen, plan.block.deload_woche)}</p>
                <p className="mb-dim mb-small" style={{ marginTop: 6 }}>{tx(plan.anzeige?.level_beschreibung, l)}</p>
              </div>
            )}
            {disclaimer && <p className="mb-disclaimer">{tx(disclaimer.lang, l)}</p>}
          </section>
          <aside className="mb-settings">
            <div className="mb-label">{t.choose}</div>
            <p className="mb-dim mb-small">{t.chooseHint}</p>
            <Segmented options={t.equipment} value={choice.equipment} onChange={(v) => setChoiceKey("equipment", v)} />
            <Segmented options={t.levels} value={choice.level} onChange={(v) => setChoiceKey("level", v)} />
            <div className="mb-dim mb-small">{t.daysPerWeek}</div>
            <Segmented options={[3, 4, 5, 6, 7].map((n) => [n, String(n)])} value={choice.tage} onChange={(v) => setChoiceKey("tage", v)} />
            <div className="mb-label" style={{ marginTop: 18 }}>{t.startDate}</div>
            <p className="mb-dim mb-small">{new Date(start + "T00:00:00").toLocaleDateString(l === "de" ? "de-DE" : "en-GB")} · {t.startHint}</p>
            <button type="button" className="btn btn-outline btn-sm" onClick={restart}>{t.restart}</button>
          </aside>
        </div>
      )}

      {profile?.is_admin && tab === "plan" && (
        <details className="mb-admin">
          <summary>{t.admin}</summary>
          <div style={{ marginTop: 16 }}><AdminContent lang={lang} /></div>
        </details>
      )}
    </div>
  );
}
