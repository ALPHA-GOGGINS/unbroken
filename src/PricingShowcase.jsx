import { useEffect, useRef, useState, useCallback } from "react";
import { TIERS, FEATURES } from "./tiers";
import { Embers } from "./PreviewShowcase";
import "./pricing-showcase.css";

// Preise als Inszenierung auf der Coming-Soon-Seite (ersetzt die alte Preisseite).
// Inhalte (Namen, Preise, Funktionen) kommen ausschließlich aus src/tiers.js.

const LOOK = {
  1: { color: "#C9D3DE", roman: "I" },
  2: { color: "#FF7A1F", roman: "II" },
  3: { color: "#FFC247", roman: "III" },
};

const COPY = {
  de: {
    kicker: "PREISE · NOCH NICHT BUCHBAR",
    h: <>Drei Ränge.<br />Ein <em>Ziel</em>.</>,
    lead: "Du fängst an, wo du stehst. Jeder Rang legt etwas drauf. Wähl einen Rang und sieh, was dazukommt.",
    rank: "RANG",
    tag: { 1: "Das Fundament. Plan, Tage, Serie.", 2: "Körper und Kopf. Der Plan plus die Mental-Module.", 3: "Alles. Der Plan reagiert auf dich." },
    badge: { 2: "EMPFOHLEN", 3: "50 FOUNDING-PLÄTZE" },
    perMonth: "pro Monat",
    adds: (n) => `${n} Funktionen`,
    plus: (name, n) => `Alles aus ${name} + ${n}`,
    chosen: "GEWÄHLT",
    choose: "WÄHLEN",
    arsenal: (name) => <>Das bekommst du als <b>{name}</b></>,
    count: (a, b) => `${a} von ${b} Funktionen`,
    locked: (name) => `ab ${name}`,
    included: "ENTHALTEN",
    cta: (name) => `PLATZ ALS ${name.toUpperCase()} SICHERN`,
    ctaSub: "Warteliste · Du erfährst als Erster vom Start",
    note: "Noch nicht buchbar. Preise und Funktionsumfang können sich bis zum Launch noch ändern.",
    swipe: "Wischen",
  },
  en: {
    kicker: "PRICING · NOT BOOKABLE YET",
    h: <>Three ranks.<br />One <em>goal</em>.</>,
    lead: "You start where you stand. Every rank adds to it. Pick a rank and see what comes with it.",
    rank: "RANK",
    tag: { 1: "The foundation. Plan, days, streak.", 2: "Body and mind. The plan plus the mental modules.", 3: "Everything. The plan reacts to you." },
    badge: { 2: "RECOMMENDED", 3: "50 FOUNDING SPOTS" },
    perMonth: "per month",
    adds: (n) => `${n} features`,
    plus: (name, n) => `Everything in ${name} + ${n}`,
    chosen: "SELECTED",
    choose: "SELECT",
    arsenal: (name) => <>What you get as <b>{name}</b></>,
    count: (a, b) => `${a} of ${b} features`,
    locked: (name) => `from ${name}`,
    included: "INCLUDED",
    cta: (name) => `SECURE YOUR SPOT AS ${name.toUpperCase()}`,
    ctaSub: "Waitlist · Be the first to know when it launches",
    note: "Not bookable yet. Prices and features may still change before launch.",
    swipe: "Swipe",
  },
};

const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// "4,99 €" / "€4.99" -> 4.99
const amountOf = (t) => parseFloat(t.price.replace(/[^\d,]/g, "").replace(",", "."));

function Price({ tier, lang, run }) {
  const target = amountOf(tier);
  const [v, setV] = useState(reduced() ? target : 0);
  useEffect(() => {
    if (!run || reduced()) { if (run) setV(target); return; }
    let raf = 0;
    const t0 = performance.now();
    const dur = 1100 + tier.level * 260;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - p, 4);
      setV(target * e);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [run, target, tier.level]);
  const [int, dec] = v.toFixed(2).split(".");
  const sep = lang === "de" ? "," : ".";
  return (
    <div className="px-price" aria-label={lang === "de" ? tier.price : tier.priceEn}>
      {lang === "en" && <span className="px-cur">€</span>}
      <span className="px-int">{int}</span>
      <span className="px-dec">{sep}{dec}</span>
      {lang === "de" && <span className="px-cur">€</span>}
    </div>
  );
}

// Rangabzeichen: Winkel je Rang, Unbroken mit Krone aus Glut
function Insignia({ level }) {
  const rows = [0, 1, 2].slice(0, level);
  return (
    <svg className="px-ins" viewBox="0 0 64 72" aria-hidden="true">
      <defs>
        <linearGradient id={`px-g${level}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".95" />
          <stop offset="1" stopColor="var(--rc)" />
        </linearGradient>
      </defs>
      {level === 3 && (
        <path className="px-ins-crown" d="M32 4c3.5 5 9 7.5 9 14a9 9 0 0 1-18 0c0-3.2 1.6-5.2 3.6-7 .4 2.6 1.6 4.2 3.4 4.6-.6-4.6.2-8.4 2-11.6z" fill={`url(#px-g${level})`} />
      )}
      {rows.map((r) => {
        const y = (level === 3 ? 30 : 18 + (3 - level) * 8) + r * 13;
        return (
          <path key={r} className="px-ins-row" style={{ "--d": `${r * 120}ms` }}
            d={`M8 ${y + 10} L32 ${y} L56 ${y + 10} L56 ${y + 18} L32 ${y + 8} L8 ${y + 18} Z`}
            fill={`url(#px-g${level})`} />
        );
      })}
    </svg>
  );
}

function RankCard({ tier, lang, selected, onPick, run, index }) {
  const c = COPY[lang];
  const ref = useRef(null);
  const look = LOOK[tier.level];
  const own = FEATURES.filter((f) => f.tierLevel === tier.level).length;
  const below = TIERS.find((t) => t.level === tier.level - 1);

  const move = (e) => {
    if (e.pointerType === "touch" || reduced()) return;
    const el = ref.current;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
    el.style.setProperty("--ry", `${(x - 0.5) * 12}deg`);
    el.style.setProperty("--rx", `${(0.5 - y) * 10}deg`);
  };
  const leave = () => {
    const el = ref.current;
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--rx", "0deg");
  };

  return (
    <button
      ref={ref}
      type="button"
      role="radio"
      aria-checked={selected}
      className={`px-card${selected ? " is-sel" : ""}`}
      style={{ "--rc": look.color, "--i": index }}
      onClick={onPick}
      onPointerMove={move}
      onPointerLeave={leave}
    >
      <span className="px-card-glow" aria-hidden="true" />
      <span className="px-card-glare" aria-hidden="true" />
      <span className="px-card-roman" aria-hidden="true">{tier.level}</span>

      <span className="px-card-top">
        <span className="px-card-rank">{c.rank} {String(tier.level).padStart(2, "0")}</span>
        {c.badge[tier.level] && <span className="px-card-badge">{c.badge[tier.level]}</span>}
      </span>

      <Insignia level={tier.level} />

      <span className="px-card-name">{tier.name}</span>
      <span className="px-card-tag">{c.tag[tier.level]}</span>

      <Price tier={tier} lang={lang} run={run} />
      <span className="px-card-per">{c.perMonth}</span>

      <span className="px-card-foot">
        <span>{below ? c.plus(below.name, own) : c.adds(own)}</span>
        <span className="px-card-pick">
          <i aria-hidden="true" />
          {selected ? c.chosen : c.choose}
        </span>
      </span>
    </button>
  );
}

function Tick({ on }) {
  return on ? (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path d="M3 8.4 6.4 11.6 13 4.6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ) : (
    <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
      <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M5.5 7V5.4a2.5 2.5 0 0 1 5 0V7" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

export default function PricingShowcase({ lang, onJoin, id = "preise" }) {
  const c = COPY[lang] || COPY.de;
  const [sel, setSel] = useState(2);
  const [inView, setInView] = useState(false);
  const [seen, setSeen] = useState(false);
  const rootRef = useRef(null);
  const railRef = useRef(null);
  const tier = TIERS.find((t) => t.level === sel);
  const look = LOOK[sel];
  const have = FEATURES.filter((f) => f.tierLevel <= sel).length;

  useEffect(() => {
    const el = rootRef.current;
    if (!el || !("IntersectionObserver" in window)) { setInView(true); setSeen(true); return; }
    const io = new IntersectionObserver(([e]) => {
      setInView(e.isIntersecting);
      if (e.isIntersecting) setSeen(true);
    }, { threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Handy: Karten liegen in einer Wischleiste, die mittlere Karte ist gewählt
  const isRail = () => {
    const rail = railRef.current;
    return rail && rail.scrollWidth > rail.clientWidth + 4;
  };
  const centerOn = useCallback((level, smooth = true) => {
    const rail = railRef.current;
    if (!rail || !isRail()) return;
    const card = rail.children[level - 1];
    if (!card) return;
    rail.scrollTo({ left: card.offsetLeft - (rail.clientWidth - card.offsetWidth) / 2, behavior: smooth && !reduced() ? "smooth" : "auto" });
  }, []);
  useEffect(() => { centerOn(2, false); }, [centerOn]);

  const scrollTimer = useRef(0);
  const onRailScroll = () => {
    clearTimeout(scrollTimer.current);
    scrollTimer.current = setTimeout(() => {
      const rail = railRef.current;
      if (!rail || !isRail()) return;
      const mid = rail.scrollLeft + rail.clientWidth / 2;
      let best = 1, dist = Infinity;
      [...rail.children].forEach((card, i) => {
        const d = Math.abs(card.offsetLeft + card.offsetWidth / 2 - mid);
        if (d < dist) { dist = d; best = i + 1; }
      });
      setSel(best);
    }, 60);
  };

  const pick = (level) => { setSel(level); centerOn(level); };

  return (
    <section id={id} ref={rootRef} className={`px${seen ? " is-seen" : ""}`} style={{ "--pc": look.color }}>
      <div className="px-bg" aria-hidden="true">
        <div className="px-aura" />
        <div className="px-floor" />
        <Embers color={look.color} active={inView} />
        <div className="px-grain" />
      </div>

      <div className="px-intro">
        <span className="px-kicker"><span className="px-dot" />{c.kicker}</span>
        <h2 className="px-h2">{c.h}</h2>
        <p className="px-lead">{c.lead}</p>
      </div>

      <div className="px-ranks" ref={railRef} role="radiogroup" aria-label={c.kicker} onScroll={onRailScroll}>
        {TIERS.map((t, i) => (
          <RankCard key={t.key} tier={t} lang={lang} index={i} selected={t.level === sel} run={seen} onPick={() => pick(t.level)} />
        ))}
      </div>
      <div className="px-dots" aria-hidden="true">
        {TIERS.map((t) => <span key={t.key} className={t.level === sel ? "is-on" : ""} />)}
        <em>{c.swipe}</em>
      </div>

      <div className="px-arsenal">
        <div className="px-ars-head">
          <h3 className="px-ars-title">{c.arsenal(tier.name)}</h3>
          <div className="px-ars-count">
            <span>{c.count(have, FEATURES.length)}</span>
            <span className="px-meter" style={{ "--n": FEATURES.length }}>
              {FEATURES.map((f, i) => <i key={f.id} className={i < have ? "is-on" : ""} style={{ "--k": i }} />)}
            </span>
          </div>
        </div>

        <div className="px-groups">
          {TIERS.map((t) => {
            const on = t.level <= sel;
            return (
              <div key={t.key} className={`px-group${on ? " is-on" : ""}`} style={{ "--rc": LOOK[t.level].color }}>
                <div className="px-group-head">
                  <span className="px-group-roman">{LOOK[t.level].roman}</span>
                  <span className="px-group-name">{t.name}</span>
                  <span className="px-group-state">{on ? c.included : c.locked(t.name)}</span>
                </div>
                <ul>
                  {FEATURES.filter((f) => f.tierLevel === t.level).map((f, i) => (
                    <li key={f.id} className={on ? "is-on" : ""} style={{ "--k": i }}>
                      <span className="px-tick"><Tick on={on} /></span>
                      <span>{f[lang] || f.de}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        <div className="px-cta-wrap">
          <button type="button" className="px-cta" onClick={onJoin}>
            <span className="px-cta-shine" aria-hidden="true" />
            <span className="px-cta-text">
              <span className="px-cta-title">{c.cta(tier.name)}</span>
              <span className="px-cta-sub">{c.ctaSub}</span>
            </span>
            <span className="px-cta-price">
              <b>{lang === "de" ? tier.price : tier.priceEn}</b>
              <small>{tier.period[lang]}</small>
            </span>
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
              <path d="M3 11h15M12 5l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <p className="px-note">{c.note}</p>
        </div>
      </div>
    </section>
  );
}
