import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./Icons.jsx";
import { ALLTAG, DAUER, EIWEISS, berechne, istJugendlich, pruefe, ziele } from "./engine/kalorien.js";
import { lk } from "./lokal.js";

// Kalorienrechner in "Mein Bereich". Rechnet live. Die Eingaben liegen in Supabase (user_progress.kalorien,
// sql/15_kalorien.sql), damit sie auf jedem Gerät da sind, und als Kopie im Browser des Kontos (src/lokal.js).
// Der neuere Stand gilt; fehlt die Spalte noch, bleiben sie nur im Browser.
// Formeln und Grenzen stehen in src/engine/kalorien.js.

const KEY = "ub_kalorien";

const T = {
  de: {
    kicker: "Kalorienbedarf",
    title: "Was du essen musst.",
    sub: "Trag deine Werte ein. Die Zahl rechnet sich sofort und passt sich deinem Trainingsplan an.",
    you: "Deine Werte",
    sex: "Geschlecht", m: "Männlich", w: "Weiblich",
    age: "Alter", weight: "Gewicht", height: "Größe", years: "Jahre",
    bf: "Körperfettanteil", optional: "optional",
    bfHint: "Kennst du ihn, wird genauer gerechnet: über deine fettfreie Masse.",
    bfHow: "Wie schätze ich das?",
    bfTable: {
      m: [["8–12 %", "Bauchmuskeln klar sichtbar, Adern an den Armen"], ["13–17 %", "Bauch flach, Bauchmuskeln in gutem Licht"], ["18–24 %", "Weich, keine Kontur am Bauch"], ["25 %+", "Deutlich Bauch, Fett an Hüfte und Brust"]],
      w: [["15–19 %", "Sehr definiert, Bauchmuskeln sichtbar"], ["20–25 %", "Sportlich, straff, leichte Kontur"], ["26–31 %", "Weich, keine Muskelkontur"], ["32 %+", "Deutlich Fett an Bauch, Hüfte und Oberschenkeln"]],
    },
    sessions: "Training pro Woche",
    sessionsHint: (n) => `Dein Plan hat ${n} Trainingstage.`,
    duration: "Dauer pro Einheit",
    min: "Min",
    daily: "Alltag ohne Training",
    dailyOpts: {
      sitzend: ["Fast nur sitzend", "Büro, Auto, Sofa"],
      etwas: ["Meist sitzend", "Etwas Gehen am Tag"],
      aktiv: ["Sitzend und unterwegs", "Viel Gehen, Stehen zwischendurch"],
      stehend: ["Meist auf den Beinen", "Verkauf, Pflege, Service"],
      koerperlich: ["Körperlich hart", "Bau, Lager, Handwerk"],
    },
    goal: "Ziel",
    goals: { abnehmen: ["Abnehmen", "Fett runter, Muskeln halten"], lean: ["Lean werden", "Fett runter, ohne Hunger"], halten: ["Halten", "Gewicht stabil"], aufbauen: ["Aufbauen", "Muskeln drauf"] },
    teen: "Unter 18 gibt es kein Defizit. Du wächst noch, dein Körper braucht die Energie.",
    teenLean: "So wirst du lean: Gewicht halten, hart trainieren, genug Eiweiß. Du wirst größer und baust Muskeln auf, bei gleichem Gewicht sinkt dein Fettanteil. Weg mit Süßgetränken und Snacks, viel gehen, genug schlafen.",
    resultKicker: "Dein Tagesziel",
    perDay: "kcal pro Tag",
    fill: "Trag Geschlecht, Alter, Gewicht und Größe ein.",
    bad: { alter: "Alter zwischen 12 und 90.", gewicht: "Gewicht zwischen 30 und 250 kg.", groesse: "Größe zwischen 120 und 230 cm.", kfa: "Körperfett zwischen 3 und 60 %." },
    parts: { grund: "Grundumsatz", alltag: "Alltag", training: "Training", anpassung: "Ziel" },
    partsHint: { grund: "Was dein Körper in Ruhe verbrennt", alltag: "Bewegung ohne Training", training: "Im Wochenschnitt", anpassung: { abnehmen: "Defizit", lean: "Erhaltung, mehr Eiweiß", halten: "Kein Aufschlag", aufbauen: "Überschuss" } },
    need: "Bedarf zum Halten",
    split: "Nach Tagen",
    trainDay: "Trainingstag", restDay: "Ruhetag",
    perWeek: (n) => `${n}× pro Woche`,
    jump: "Tagesziel",
    perSession: (k) => `Eine Einheit kostet dich etwa ${k} kcal.`,
    macros: "Makros pro Tag",
    protein: "Eiweiß", fat: "Fett", carbs: "Kohlenhydrate",
    proteinHint: (g) => `${g} g pro kg Körpergewicht`,
    floor: "Weiter runter geht es nicht. Unter dieser Grenze verlierst du Muskeln statt Fett.",
    week: (k) => `Pro Woche ${k} kcal`,
    weekLoss: (kg) => `≈ ${kg} kg Fett pro Woche`,
    method: "Rechenweg",
    formula: {
      mifflin: "Grundumsatz nach Mifflin-St Jeor, der genauesten Schätzformel für Erwachsene.",
      katch: "Grundumsatz nach Katch-McArdle, aus deiner fettfreien Masse.",
      schofield: "Grundumsatz nach Schofield, der Formel für 10 bis 18 Jahre (Grundlage der FAO/WHO-Werte).",
    },
    methodRest: "Dazu Alltag als Aktivitätsfaktor und dein Training einzeln. Das ist ein Startwert: Wiege dich zwei Wochen lang, dann nachjustieren.",
    saved: "Wird auf diesem Gerät gespeichert.",
  },
  en: {
    kicker: "Calorie needs",
    title: "What you need to eat.",
    sub: "Enter your numbers. The result updates instantly and follows your training plan.",
    you: "Your numbers",
    sex: "Sex", m: "Male", w: "Female",
    age: "Age", weight: "Weight", height: "Height", years: "years",
    bf: "Body fat", optional: "optional",
    bfHint: "If you know it, the result is more precise: based on your lean mass.",
    bfHow: "How do I estimate it?",
    bfTable: {
      m: [["8–12%", "Abs clearly visible, veins on the arms"], ["13–17%", "Flat stomach, abs in good light"], ["18–24%", "Soft, no definition on the stomach"], ["25%+", "Clear belly, fat on hips and chest"]],
      w: [["15–19%", "Very defined, abs visible"], ["20–25%", "Athletic, firm, slight definition"], ["26–31%", "Soft, no muscle definition"], ["32%+", "Clear fat on stomach, hips and thighs"]],
    },
    sessions: "Training per week",
    sessionsHint: (n) => `Your plan has ${n} training days.`,
    duration: "Length per session",
    min: "min",
    daily: "Daily life without training",
    dailyOpts: {
      sitzend: ["Almost all sitting", "Office, car, couch"],
      etwas: ["Mostly sitting", "Some walking each day"],
      aktiv: ["Sitting and on the move", "Lots of walking, standing at times"],
      stehend: ["Mostly on your feet", "Retail, care work, service"],
      koerperlich: ["Hard physical work", "Construction, warehouse, trades"],
    },
    goal: "Goal",
    goals: { abnehmen: ["Lose fat", "Fat down, keep the muscle"], lean: ["Get lean", "Fat down, no starving"], halten: ["Maintain", "Weight stays stable"], aufbauen: ["Build", "Put on muscle"] },
    teen: "Under 18 there's no deficit. You're still growing and your body needs the energy.",
    teenLean: "How you get lean: hold your weight, train hard, eat enough protein. You grow taller and build muscle, so at the same weight your body fat drops. Cut sugary drinks and snacks, walk a lot, sleep enough.",
    resultKicker: "Your daily target",
    perDay: "kcal per day",
    fill: "Enter sex, age, weight and height.",
    bad: { alter: "Age between 12 and 90.", gewicht: "Weight between 30 and 250 kg.", groesse: "Height between 120 and 230 cm.", kfa: "Body fat between 3 and 60%." },
    parts: { grund: "Basal rate", alltag: "Daily life", training: "Training", anpassung: "Goal" },
    partsHint: { grund: "What your body burns at rest", alltag: "Movement outside training", training: "Weekly average", anpassung: { abnehmen: "Deficit", lean: "Maintenance, more protein", halten: "No change", aufbauen: "Surplus" } },
    need: "Needed to maintain",
    split: "By day",
    trainDay: "Training day", restDay: "Rest day",
    perWeek: (n) => `${n}× per week`,
    jump: "Daily target",
    perSession: (k) => `One session burns about ${k} kcal.`,
    macros: "Macros per day",
    protein: "Protein", fat: "Fat", carbs: "Carbs",
    proteinHint: (g) => `${g} g per kg body weight`,
    floor: "This is as low as it goes. Below this line you lose muscle, not fat.",
    week: (k) => `${k} kcal per week`,
    weekLoss: (kg) => `≈ ${kg} kg of fat per week`,
    method: "How it's calculated",
    formula: {
      mifflin: "Basal rate using Mifflin-St Jeor, the most accurate estimate for adults.",
      katch: "Basal rate using Katch-McArdle, from your lean mass.",
      schofield: "Basal rate using Schofield, the equation for ages 10 to 18 (basis of the FAO/WHO values).",
    },
    methodRest: "Daily life is added as an activity factor and your training separately. This is a starting point: weigh yourself for two weeks, then adjust.",
    saved: "Saved on this device.",
  },
};

// "8–12 %" → 10, "25 %+" → 27: Antippen übernimmt die Mitte der Spanne
function bfMid(p) {
  const n = (p.match(/\d+/g) || []).map(Number);
  return n.length > 1 ? Math.round((n[0] + n[1]) / 2) : (n[0] || 0) + 2;
}

function load() {
  try { return JSON.parse(localStorage.getItem(lk(KEY)) || "null"); } catch { return null; }
}
const neuer = (a, b) => (!a ? b : !b ? a : (b.geaendert || "") > (a.geaendert || "") ? b : a);
const ausgefuellt = (e) => !!(e.geschlecht || e.alter !== "" || e.gewicht !== "" || e.groesse !== "" || e.kfa !== "");

function useCountTo(to, ms = 650) {
  const [v, setV] = useState(to || 0);
  const from = useRef(v);
  useEffect(() => {
    if (to == null) return;
    const start = performance.now();
    const a = from.current;
    let raf;
    const step = (now) => {
      const p = Math.min(1, (now - start) / ms);
      const e = 1 - Math.pow(1 - p, 3);
      const x = Math.round(a + (to - a) * e);
      setV(x); from.current = x;
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return v;
}

function NumField({ id, label, unit, value, onChange, bad, step = 1, inputMode = "numeric", hint }) {
  return (
    <label className={`kc-field${bad ? " is-bad" : ""}`} htmlFor={id}>
      <span className="kc-field-label">{label}{hint && <em>{hint}</em>}</span>
      <span className="kc-input">
        <input id={id} type="number" inputMode={inputMode} step={step} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={bad || undefined} />
        <span className="kc-unit">{unit}</span>
      </span>
    </label>
  );
}

export default function Kalorien({ lang, planTage, gespeichert, onSave }) {
  const l = lang === "de" ? "de" : "en";
  const t = T[l];
  const nf = useMemo(() => new Intl.NumberFormat(l === "de" ? "de-DE" : "en-US"), [l]);
  const fmt = (n) => nf.format(n);
  const [start] = useState(() => {
    const s = neuer(gespeichert || null, load());
    return {
      geschlecht: "", alter: "", gewicht: "", groesse: "", kfa: "",
      alltag: "etwas", einheiten: planTage || 3, dauer: 60, ziel: "halten",
      ...(s || {}),
    };
  });
  const [e, setE] = useState(start);
  const [bfOpen, setBfOpen] = useState(false);
  const set = (k) => (v) => setE((x) => ({ ...x, [k]: v, geaendert: new Date().toISOString() }));

  // Lokal sofort, in Supabase leicht verzögert. Lokale Werte, die Supabase noch nicht hat, werden beim Öffnen nachgereicht.
  // Kam der Startstand aus Supabase, gilt er als gespeichert (kein erneutes Hochladen beim Öffnen).
  const [schonDa] = useState(() => (gespeichert && neuer(gespeichert, load()) === gespeichert ? JSON.stringify(start) : null));
  const remote = useRef(schonDa);
  const pending = useRef(null);
  const saveRef = useRef(onSave);
  saveRef.current = onSave;
  useEffect(() => {
    try { localStorage.setItem(lk(KEY), JSON.stringify(e)); } catch { /* voll oder privat */ }
    const json = JSON.stringify(e);
    if (!saveRef.current || json === remote.current || !ausgefuellt(e)) return;
    clearTimeout(pending.current?.t);
    const send = () => { pending.current = null; remote.current = json; saveRef.current?.(e); };
    pending.current = { t: setTimeout(send, 800), send };
  }, [e]);
  useEffect(() => () => { if (pending.current) { clearTimeout(pending.current.t); pending.current.send(); } }, []);

  const jung = e.alter !== "" && istJugendlich(e.alter);
  const erlaubt = ziele(e.alter === "" ? 30 : e.alter);
  // Unter 18 wird aus "Abnehmen" "Lean werden" (Erhaltung), ab 18 umgekehrt
  useEffect(() => {
    if (!erlaubt.includes(e.ziel)) setE((x) => ({ ...x, ziel: x.ziel === "abnehmen" ? "lean" : x.ziel === "lean" ? "abnehmen" : "halten" }));
  }, [erlaubt.join(), e.ziel]);

  const fehler = pruefe(e);
  const filled = e.geschlecht && e.alter !== "" && e.gewicht !== "" && e.groesse !== "";
  const r = filled ? berechne(e) : null;
  const shownBad = filled ? fehler : {};
  const big = useCountTo(r?.tagesziel ?? null);
  // Handy: Ergebnis liegt unter dem Formular. Solange es nicht im Bild ist, zeigt eine Leiste unten die Zahl.
  const resRef = useRef(null);
  const [resSeen, setResSeen] = useState(true);
  useEffect(() => {
    const el = resRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([en]) => setResSeen(en.isIntersecting || en.boundingClientRect.top < 0), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const parts = r ? [
    ["grund", r.grund],
    ["alltag", r.alltag],
    ["training", r.training],
  ] : [];
  const total = r ? Math.max(r.bedarf, r.tagesziel) : 1;
  const kgFett = r && r.anpassung < 0 ? (Math.abs(r.anpassung) * 7 / 7700).toFixed(1).replace(".", l === "de" ? "," : ".") : null;
  const proKg = r ? EIWEISS[r.ziel] : 0;
  const mk = r ? [["protein", r.makros.eiweiss, 4], ["carbs", r.makros.kh, 4], ["fat", r.makros.fett, 9]] : [];
  const mkTotal = mk.reduce((s, [, g, f]) => s + g * f, 0) || 1;

  return (
    <div className="kc" lang={l}>
      <header className="kc-head">
        <span className="mb-label"><Icon name="teller" size={14} className="kc-ic" />{t.kicker}</span>
        <h2 className="kc-title">{t.title}</h2>
        <p className="mb-dim">{t.sub}</p>
      </header>

      <div className="kc-grid">
        {/* Eingaben */}
        <section className="mb-card kc-form" aria-label={t.you}>
          <div className="kc-group">
            <span className="kc-field-label">{t.sex}</span>
            <div className="kc-choice is-2" role="radiogroup" aria-label={t.sex}>
              {["m", "w"].map((g) => (
                <button key={g} type="button" role="radio" aria-checked={e.geschlecht === g} className={e.geschlecht === g ? "is-on" : ""} onClick={() => set("geschlecht")(g)}>
                  <b>{t[g]}</b>
                </button>
              ))}
            </div>
          </div>

          <div className="kc-row3">
            <NumField id="kc-alter" label={t.age} unit={t.years} value={e.alter} onChange={set("alter")} bad={shownBad.alter} />
            <NumField id="kc-gewicht" label={t.weight} unit="kg" value={e.gewicht} onChange={set("gewicht")} bad={shownBad.gewicht} step={0.1} inputMode="decimal" />
            <NumField id="kc-groesse" label={t.height} unit="cm" value={e.groesse} onChange={set("groesse")} bad={shownBad.groesse} />
          </div>

          {!jung && <div className="kc-group">
            <NumField id="kc-kfa" label={t.bf} hint={t.optional} unit="%" value={e.kfa} onChange={set("kfa")} bad={shownBad.kfa} step={0.5} inputMode="decimal" />
            <p className="kc-help">
              {t.bfHint}{" "}
              <button type="button" className="kc-link" aria-expanded={bfOpen} onClick={() => setBfOpen(!bfOpen)}>{t.bfHow}<Icon name={bfOpen ? "hoch" : "runter"} size={13} /></button>
            </p>
            {bfOpen && (
              <ul className="kc-bf">
                {t.bfTable[e.geschlecht === "w" ? "w" : "m"].map(([p, d]) => (
                  <li key={p}><button type="button" onClick={() => set("kfa")(String(bfMid(p)))}><b>{p}</b><span>{d}</span></button></li>
                ))}
              </ul>
            )}
          </div>}

          <div className="kc-row2">
            <div className="kc-group">
              <span className="kc-field-label">{t.sessions}</span>
              <div className="kc-stepper">
                <button type="button" aria-label="−" onClick={() => set("einheiten")(Math.max(0, Number(e.einheiten) - 1))} disabled={Number(e.einheiten) <= 0}>−</button>
                <output aria-live="polite"><b>{e.einheiten}</b>×</output>
                <button type="button" aria-label="+" onClick={() => set("einheiten")(Math.min(7, Number(e.einheiten) + 1))} disabled={Number(e.einheiten) >= 7}>+</button>
              </div>
              {planTage ? <p className="kc-help">{t.sessionsHint(planTage)}</p> : null}
            </div>
            <div className="kc-group">
              <span className="kc-field-label">{t.duration}</span>
              <div className="kc-chips" role="radiogroup" aria-label={t.duration}>
                {DAUER.map((d) => (
                  <button key={d} type="button" role="radio" aria-checked={Number(e.dauer) === d} className={Number(e.dauer) === d ? "is-on" : ""} onClick={() => set("dauer")(d)}>{d}<small> {t.min}</small></button>
                ))}
              </div>
            </div>
          </div>

          <div className="kc-group">
            <span className="kc-field-label">{t.daily}</span>
            <div className="kc-list" role="radiogroup" aria-label={t.daily}>
              {ALLTAG.map((a, i) => (
                <button key={a.id} type="button" role="radio" aria-checked={e.alltag === a.id} className={e.alltag === a.id ? "is-on" : ""} onClick={() => set("alltag")(a.id)}>
                  <span className="kc-level" aria-hidden="true">{ALLTAG.map((_, j) => <i key={j} className={j <= i ? "is-on" : ""} />)}</span>
                  <span className="kc-list-txt"><b>{t.dailyOpts[a.id][0]}</b><span>{t.dailyOpts[a.id][1]}</span></span>
                </button>
              ))}
            </div>
          </div>

          <div className="kc-group">
            <span className="kc-field-label">{t.goal}</span>
            <div className={`kc-choice is-${erlaubt.length}`} role="radiogroup" aria-label={t.goal}>
              {erlaubt.map((g) => (
                <button key={g} type="button" role="radio" aria-checked={e.ziel === g} className={`${e.ziel === g ? "is-on" : ""} is-goal-${g}`} onClick={() => set("ziel")(g)}>
                  <Icon name={{ abnehmen: "runter", lean: "runter", halten: "ziel", aufbauen: "hoch" }[g]} size={16} />
                  <b>{t.goals[g][0]}</b><span>{t.goals[g][1]}</span>
                </button>
              ))}
            </div>
            {jung && <p className="kc-teen"><Icon name="info" size={14} /><span>{t.teen}{e.ziel === "lean" && <> {t.teenLean}</>}</span></p>}
          </div>
          <p className="kc-saved">{t.saved}</p>
        </section>

        {/* Ergebnis */}
        <section ref={resRef} id="kc-result" className={`mb-card kc-result${r ? " is-ready" : ""}`} aria-live="polite">
          <span className="mb-label">{t.resultKicker}</span>
          {r ? (
            <>
              <div className="kc-big"><b>{fmt(big)}</b><span>{t.perDay}</span></div>
              {r.anpassung !== 0 && (
                <p className="kc-need">{t.need}: <b>{fmt(r.bedarf)} kcal</b>{kgFett && <> · {t.weekLoss(kgFett)}</>}</p>
              )}
              {r.untergrenzeGreift && <p className="kc-floor">{t.floor}</p>}

              <div className="kc-stack" role="img" aria-label={parts.map(([k, v]) => `${t.parts[k]} ${v} kcal`).join(", ")}>
                {parts.map(([k, v]) => v > 0 && <i key={k} className={`is-${k}`} style={{ "--w": v / total }} />)}
                {r.anpassung > 0 && <i className="is-plus" style={{ "--w": r.anpassung / total }} />}
                {r.anpassung < 0 && <span className="kc-cut" style={{ "--w": -r.anpassung / total }} />}
              </div>
              <ul className="kc-parts">
                {parts.map(([k, v]) => (
                  <li key={k}><i className={`is-${k}`} /><span><b>{t.parts[k]}</b><small>{t.partsHint[k]}</small></span><em>{fmt(v)}</em></li>
                ))}
                <li className={`is-adj${r.anpassung < 0 ? " is-minus" : r.anpassung > 0 ? " is-plus" : ""}`}>
                  <i className={r.anpassung > 0 ? "is-plus" : r.anpassung < 0 ? "is-cut" : "is-none"} />
                  <span><b>{t.parts.anpassung}</b><small>{t.partsHint.anpassung[r.ziel]}</small></span>
                  <em>{r.anpassung > 0 ? "+" : r.anpassung < 0 ? "−" : "±"}{fmt(Math.abs(r.anpassung))}</em>
                </li>
              </ul>

              {r.trainingstag && (
                <>
                  <div className="mb-label kc-sub">{t.split}</div>
                  <div className="kc-days">
                    <div className="is-train"><Icon name="hantel" size={16} /><span>{t.trainDay}</span><b>{fmt(r.trainingstag)}</b><small>{t.perWeek(r.einheiten)}</small></div>
                    <div className="is-rest"><Icon name="mond" size={16} /><span>{t.restDay}</span><b>{fmt(r.ruhetag)}</b><small>{t.perWeek(7 - r.einheiten)}</small></div>
                  </div>
                  <p className="kc-help">{t.perSession(fmt(r.proEinheit))}</p>
                </>
              )}

              <div className="mb-label kc-sub">{t.macros}</div>
              <div className="kc-macro-bar" aria-hidden="true">
                {mk.map(([k, g, f]) => <i key={k} className={`is-${k}`} style={{ "--w": (g * f) / mkTotal }} />)}
              </div>
              <ul className="kc-macros">
                {mk.map(([k, g, f]) => (
                  <li key={k} className={`is-${k}`}>
                    <i />
                    <span>{t[k]}</span>
                    <b>{fmt(g)} g</b>
                    <small>{k === "protein" ? t.proteinHint(String(proKg).replace(".", l === "de" ? "," : ".")) : `${Math.round((g * f) / mkTotal * 100)}${l === "de" ? " %" : "%"}`}</small>
                  </li>
                ))}
              </ul>

              <details className="kc-method">
                <summary><Icon name="info" size={14} />{t.method}</summary>
                <p>{t.formula[r.formel]} {t.methodRest}</p>
              </details>
            </>
          ) : (
            <div className="kc-empty">
              <div className="kc-big is-empty"><b>–</b><span>{t.perDay}</span></div>
              <p className="mb-dim">{Object.keys(shownBad).length ? Object.keys(shownBad).map((k) => t.bad[k]).filter(Boolean).join(" ") : t.fill}</p>
            </div>
          )}
        </section>
      </div>

      {r && !resSeen && createPortal(
        <button type="button" className="kc-dock" onClick={() => resRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}>
          <span>{t.jump}</span><b>{fmt(r.tagesziel)}</b><small>kcal</small><Icon name="runter" size={16} />
        </button>,
        document.body,
      )}
    </div>
  );
}
