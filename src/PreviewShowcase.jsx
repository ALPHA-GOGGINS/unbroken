import { useEffect, useRef, useState, useCallback } from "react";

import PhonePreview, { KCAL_BEISPIEL } from "./PhonePreview";
import { berechne } from "./engine/kalorien.js";
import PREVIEW from "./previewData";
import { Icon, FlameIcon } from "./Icons";
import "./preview-showcase.css";

// Inszenierung der Handy-Vorschau (Startseite und Coming-Soon-Seite).
// Die Bühne bleibt beim Scrollen stehen; jeder Scroll-Abschnitt schaltet das Handy in einen anderen Bereich
// (Heute, Plan, Flamme, Fortschritt, Kopf, Kalorien, Konto). Das Handy kippt in 3D mit Maus/Scroll, Licht und Funken folgen der Kapitel-Farbe.
// Inhalte des Handys: src/PhonePreview.jsx. Zahlen zu Flamme und Fortschritt sind Beispielwerte.

const tx = (v, l) => (v && typeof v === "object" ? v[l] ?? v.de : v);

const offen = PREVIEW.module.filter((m) => m.offen).length;

const CHAPTERS = [
  {
    id: "heute", tab: "heute", flame: false, color: "#FF7A1F", icon: "heute", yaw: -13,
    word: { de: "HEUTE", en: "TODAY" },
    label: { de: "Heute", en: "Today" },
    title: { de: "Aufmachen. Wissen, was dran ist.", en: "Open it. Know what's due." },
    body: {
      de: "Training starten, Gewicht und Wiederholungen abhaken, der Pausentimer läuft von selbst. Daneben steht, was du letztes Mal geschafft hast. Verpasst du eine Einheit, rückt sie auf den nächsten Trainingstag.",
      en: "Start the session, tick off weight and reps, the rest timer runs on its own. Next to it: what you did last time. Miss a session and it moves to your next training day.",
    },
    chips: (l) => [
      { icon: "hantel", value: String(PREVIEW.heute.uebungen.length), label: l === "de" ? "Übungen heute" : "exercises today" },
      { icon: "verlauf", value: `${PREVIEW.heute.dauer} ${l === "de" ? "Min" : "min"}`, label: tx(PREVIEW.heute.name, l) },
    ],
  },
  {
    id: "plan", tab: "plan", flame: false, color: "#FFC247", icon: "plan", yaw: 11,
    word: { de: "PLAN", en: "PLAN" },
    label: { de: "Plan", en: "Plan" },
    title: { de: "Dein Plan. Von dir umgebaut.", en: "Your plan. Rebuilt by you." },
    body: {
      de: "Trainingstage und Übungen am Griff verschieben, Übungen tauschen, neue hinzufügen. Die Muskelfigur zeigt, was jede Übung trifft.",
      en: "Drag training days and exercises by the handle, swap exercises, add new ones. The muscle map shows what every exercise hits.",
    },
    chips: (l) => [
      { icon: "plan", value: String(PREVIEW.wochenplan.filter((w) => w.typ !== "ruhe").length), label: l === "de" ? "Trainingstage pro Woche" : "training days a week" },
      { icon: "ziel", value: `${PREVIEW.plan.wochen} ${l === "de" ? "Wochen" : "weeks"}`, label: l === "de" ? `Block, Entlastung in Woche ${PREVIEW.plan.deload}` : `block, deload in week ${PREVIEW.plan.deload}` },
    ],
  },
  {
    id: "flamme", tab: "heute", flame: true, color: "#FF4B1F", icon: "flamme", yaw: -9,
    word: { de: "FLAMME", en: "FLAME" },
    label: { de: "Flamme", en: "Flame" },
    title: { de: "Die Flamme brennt nur, wenn du auftauchst.", en: "The flame only burns when you show up." },
    body: {
      de: "Jeder Tag, an dem du Mein Bereich öffnest, zündet sie an. Ruhetage zählen mit. Lässt du einen Tag aus, startet sie bei 1. Dein Rekord bleibt.",
      en: "Every day you open My Area lights it. Rest days count. Skip a day and it starts again at 1. Your record stays.",
    },
    chips: (l) => [
      { icon: "flamme", value: "11", label: l === "de" ? "Tage in Folge" : "days in a row" },
      { icon: "ziel", value: "14", label: l === "de" ? "nächster Meilenstein" : "next milestone" },
    ],
  },
  {
    id: "fortschritt", tab: "fortschritt", flame: false, color: "#3DDC84", icon: "fortschritt", yaw: 12,
    word: { de: "FORTSCHRITT", en: "PROGRESS" },
    label: { de: "Fortschritt", en: "Progress" },
    title: { de: "Zahlen lügen nicht.", en: "Numbers don't lie." },
    body: {
      de: "Einheiten, Sätze, Volumen und Serie der Woche. Acht Wochen Verlauf und deine Rekorde pro Übung.",
      en: "Sessions, sets, volume and streak for the week. Eight weeks of history and your records per lift.",
    },
    chips: (l) => [
      { icon: "pokal", value: "+10 kg", label: l === "de" ? "Bankdrücken" : "Bench press" },
      { icon: "fortschritt", value: l === "de" ? "4.820 kg" : "4,820 kg", label: l === "de" ? "Volumen diese Woche" : "volume this week" },
    ],
  },
  {
    id: "kopf", tab: "kopf", flame: false, color: "#A78BFA", icon: "kopf", yaw: -10,
    word: { de: "KOPF", en: "MIND" },
    label: { de: "Kopf", en: "Mind" },
    title: { de: "Der Kopf trainiert mit.", en: "Your mind trains too." },
    body: {
      de: `${PREVIEW.modulAnzahl} Mental-Module über Disziplin, Rückschläge und Durchziehen. Alle 3 Tage kommt ein neues dazu. Dazu jeden Tag eine Aufgabe für den Kopf.`,
      en: `${PREVIEW.modulAnzahl} mental modules on discipline, setbacks and following through. A new one every 3 days. Plus a task for your mind every day.`,
    },
    chips: (l) => [
      { icon: "kopf", value: `${offen}/${PREVIEW.modulAnzahl}`, label: l === "de" ? "Module offen" : "modules open" },
      { icon: "stern", value: tx(PREVIEW.module[0].lesezeit, l) + (l === "de" ? " Min" : " min"), label: tx(PREVIEW.module[0].titel, l) },
    ],
  },
  {
    id: "kalorien", tab: "kalorien", flame: false, color: "#FF6B6B", icon: "teller", yaw: -11,
    word: { de: "KALORIEN", en: "CALORIES" },
    label: { de: "Kalorien", en: "Calories" },
    title: { de: "Training ohne Essen ist halbe Arbeit.", en: "Training without food is half the work." },
    body: {
      de: "Dein Tagesbedarf nach bewährten Formeln, abgestimmt auf deinen Plan: mehr an Trainingstagen, weniger an Ruhetagen. Dazu Eiweiß, Kohlenhydrate und Fett in Gramm.",
      en: "Your daily needs from proven equations, matched to your plan: more on training days, less on rest days. Plus protein, carbs and fat in grams.",
    },
    chips: (l) => {
      const r = berechne({ ...KCAL_BEISPIEL, ziel: "abnehmen" });
      const nf = (n) => n.toLocaleString(l === "de" ? "de-DE" : "en-US");
      return [
        { icon: "teller", value: `${nf(r.tagesziel)} kcal`, label: l === "de" ? "Tagesziel beim Abnehmen" : "daily target to lose fat" },
        { icon: "hantel", value: `${nf(r.makros.eiweiss)} g`, label: l === "de" ? "Eiweiß pro Tag" : "protein per day" },
      ];
    },
  },
  {
    id: "konto", tab: "konto", flame: false, color: "#FF9A3D", icon: "rang", yaw: 12,
    word: { de: "RANG", en: "RANK" },
    label: { de: "Konto", en: "Account" },
    title: { de: "Jeder Rang ist verdient.", en: "Every rank is earned." },
    body: {
      de: "Profilbild, Name, Motto. Acht Ränge vom Rohling bis Unzerbrechlich und Abzeichen für Einheiten, Serien, Rekorde, Flamme und Kopf. Punkte gibt es nur für das, was du tust.",
      en: "Photo, name, motto. Eight ranks from Raw to Unbreakable and badges for sessions, streaks, records, flame and mind. Points only come from what you do.",
    },
    chips: (l) => [
      { icon: "rang", value: l === "de" ? "Glut" : "Ember", label: l === "de" ? "Rang 3 von 8" : "rank 3 of 8" },
      { icon: "medaille", value: "6/23", label: l === "de" ? "Abzeichen verdient" : "badges earned" },
    ],
  },
];

const N = CHAPTERS.length;
const PHONE_W = 330;
const PHONE_H = 704;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function ChipIcon({ name }) {
  return name === "flamme" ? <FlameIcon an stufe={3} size={16} /> : <Icon name={name} size={15} />;
}

// Aufsteigende Glut im Hintergrund. Läuft nur, solange die Bühne sichtbar ist.
export function Embers({ color, active }) {
  const ref = useRef(null);
  const colorRef = useRef(color);
  useEffect(() => { colorRef.current = color; }, [color]);
  useEffect(() => {
    const cv = ref.current;
    if (!cv || !active) return;
    const ctx = cv.getContext("2d");
    const still = reduced();
    let w = 0, h = 0, dpr = 1, raf = 0, last = 0;
    const parts = [];
    const resize = () => {
      w = cv.clientWidth; h = cv.clientHeight;
      // Weiche Glut braucht keine volle Retina-Auflösung: höchstens ~1,5 Mio. Pixel Leinwand,
      // sonst muss das iPhone bei jedem Bild eine riesige Fläche leeren und neu zusammensetzen.
      const budget = Math.sqrt(1.5e6 / Math.max(1, w * h));
      dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1, budget));
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    // Jede Funke ist ein vorgezeichnetes Leuchtbild (einmal je Farbe) statt eines neuen Verlaufs pro Bild
    const sprites = new Map();
    const sprite = (core, c) => {
      const key = core + c;
      let sp = sprites.get(key);
      if (!sp) {
        const R = 64;
        sp = document.createElement("canvas");
        sp.width = sp.height = R * 2;
        const sc = sp.getContext("2d");
        const g = sc.createRadialGradient(R, R, 0, R, R, R);
        g.addColorStop(0, hexA(core, 1));
        g.addColorStop(1, hexA(c, 0));
        sc.fillStyle = g;
        sc.fillRect(0, 0, R * 2, R * 2);
        sprites.set(key, sp);
      }
      return sp;
    };
    const spawn = (anywhere) => ({
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : h + 10,
      r: Math.random() < 0.12 ? 2.4 + Math.random() * 3 : 0.6 + Math.random() * 1.6,
      vy: 14 + Math.random() * 46,
      ph: Math.random() * Math.PI * 2,
      sw: 6 + Math.random() * 18,
      life: 0,
      max: 5 + Math.random() * 7,
      warm: Math.random(),
    });
    resize();
    const count = w < 700 ? 38 : 80;
    for (let i = 0; i < count; i++) parts.push(spawn(true));
    const draw = (t) => {
      // Funken steigen langsam: ~30 Bilder pro Sekunde reichen für eine ruhige Bewegung
      // und lassen dem Scrollen (60/120 Hz) die Rechenzeit.
      if (!still && last && t - last < 30) { raf = requestAnimationFrame(draw); return; }
      const dt = Math.min(0.08, last ? (t - last) / 1000 : 0.016);
      last = t;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      const c = colorRef.current;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        if (!still) {
          p.life += dt;
          p.y -= p.vy * dt;
          p.ph += dt * 1.3;
        }
        const x = p.x + Math.sin(p.ph) * p.sw;
        const fade = Math.min(1, p.life / 1.2) * clamp(1 - p.life / p.max, 0, 1) * clamp(p.y / (h * 0.25), 0, 1);
        if (p.y < -20 || p.life > p.max) { parts[i] = spawn(false); continue; }
        const a = (p.r > 2.3 ? 0.10 : 0.55) * (still ? 0.6 : fade);
        if (a < 0.004) continue;
        const rad = p.r * (p.r > 2.3 ? 6 : 3);
        ctx.globalAlpha = a;
        ctx.drawImage(sprite(p.warm > 0.7 ? "#FFD28A" : c, c), x - rad, p.y - rad, rad * 2, rad * 2);
      }
      ctx.globalAlpha = 1;
      if (!still) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    window.addEventListener("resize", resize);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [active]);
  return <canvas ref={ref} className="ps-embers" aria-hidden="true" />;
}

function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a.toFixed(3)})`;
}

export default function PreviewShowcase({ lang, kicker, heading, lead, children }) {
  const l = lang === "de" ? "de" : "en";
  const secRef = useRef(null);
  const trackRef = useRef(null);
  const stageRef = useRef(null);
  const deviceRef = useRef(null);
  const tiltRef = useRef(null);
  const glareRef = useRef(null);
  const railFillRef = useRef(null);
  const [chapter, setChapter] = useState(0);
  const [tab, setTab] = useState("heute");
  const [flame, setFlame] = useState(false);
  const [scale, setScale] = useState(1);
  const [inView, setInView] = useState(false);
  const chapterRef = useRef(0);

  const ch = CHAPTERS[chapter];

  // Handy so skalieren, dass es in die Bühne passt (Layout bleibt 330 px breit)
  useEffect(() => {
    const el = deviceRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      setScale(clamp(Math.min(width / (PHONE_W * 1.02), height / (PHONE_H * 1.02)), 0.5, 1));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = secRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Scroll -> Kapitel, Pointer -> Neigung. Alles über eine rAF-Schleife, nur solange sichtbar.
  useEffect(() => {
    if (!inView) return;
    const sec = trackRef.current, tilt = tiltRef.current, stage = stageRef.current;
    const glare = glareRef.current, railFill = railFillRef.current;
    const still = reduced();
    // Nur schreiben, was sich geändert hat. Wichtig: keine geerbten CSS-Variablen pro Bild
    // am Abschnitt oder am Handy setzen, sonst rechnet der Browser bei jedem Scroll-Bild
    // die Stile der kompletten Handy-Vorschau neu (das war das Ruckeln auf dem iPhone).
    let lastP = "", lastT = "", lastG = "";
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, hover: false };
    let yaw = CHAPTERS[0].yaw, raf = 0;
    const onMove = (e) => {
      if (e.pointerType !== "mouse") return;
      const r = stage.getBoundingClientRect();
      pointer.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      pointer.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      pointer.hover = true;
    };
    const onLeave = () => { pointer.tx = 0; pointer.ty = 0; pointer.hover = false; };
    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerleave", onLeave);
    const loop = (t) => {
      const r = sec.getBoundingClientRect();
      const vh = window.innerHeight;
      const total = Math.max(1, r.height - vh);
      const p = clamp(-r.top / total, 0, 1);
      const ps = p.toFixed(3);
      if (ps !== lastP) { lastP = ps; if (railFill) railFill.style.transform = `scaleX(${ps})`; }
      const enter = clamp(1 - r.top / vh, 0, 1); // 0 = Bühne kommt gerade ins Bild, 1 = festgesetzt
      const c = Math.min(N - 1, Math.floor(p * N * 0.9999));
      if (c !== chapterRef.current) {
        // Kapitelwechsel: Handy springt in den passenden Bereich
        chapterRef.current = c;
        setChapter(c); setTab(CHAPTERS[c].tab); setFlame(CHAPTERS[c].flame);
      }
      if (still) {
        if (lastT !== "none") { lastT = "none"; tilt.style.transform = "none"; }
      } else {
        // Gierwinkel weich zwischen den Kapiteln überblenden
        const f = clamp(p * N - 0.5, 0, N - 1);
        const i = Math.floor(f), k = f - i;
        const e = k * k * (3 - 2 * k);
        const target = CHAPTERS[i].yaw + (CHAPTERS[Math.min(N - 1, i + 1)].yaw - CHAPTERS[i].yaw) * e;
        yaw += (target - yaw) * 0.08;
        pointer.x += (pointer.tx - pointer.x) * 0.07;
        pointer.y += (pointer.ty - pointer.y) * 0.07;
        const sway = pointer.hover ? 0 : Math.sin(t / 2400) * 2.2;
        const float = Math.sin(t / 1700) * 6;
        const intro = 1 - enter;
        const rx = 8 * intro * 3 + pointer.y * -7 + Math.cos(t / 2900) * 1.2;
        const ry = yaw * (0.55 + 0.45 * enter) + pointer.x * 12 + sway - 18 * intro;
        const s = 0.88 + 0.12 * enter;
        const tf = `translateY(${(float + 60 * intro).toFixed(2)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${s.toFixed(3)})`;
        if (tf !== lastT) { lastT = tf; tilt.style.transform = tf; }
        // Lichtpunkt nur am Glanz-Element selbst, nicht am ganzen Handy
        const gl = `${(50 + pointer.x * 40 - ry * 1.4).toFixed(1)}% ${(30 + pointer.y * 30 + rx).toFixed(1)}%`;
        if (glare && gl !== lastG) { lastG = gl; const [gx, gy] = gl.split(" "); glare.style.setProperty("--gx", gx); glare.style.setProperty("--gy", gy); }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerleave", onLeave);
    };
  }, [inView]);

  // Kapitel in der Leiste antippen -> dorthin scrollen
  const goTo = useCallback((i) => {
    const sec = trackRef.current;
    if (!sec) return;
    const total = sec.offsetHeight - window.innerHeight;
    const top = sec.getBoundingClientRect().top + window.scrollY + total * ((i + 0.5) / N);
    window.scrollTo({ top, behavior: reduced() ? "auto" : "smooth" });
  }, []);

  const chips = ch.chips(l);

  return (
    <section className="ps" ref={secRef} style={{ "--n": N, "--ps-c": ch.color }} aria-labelledby="ps-heading">
      <header className="ps-intro">
        <div className="ps-kicker"><span className="ps-dot" />{kicker}</div>
        <h2 id="ps-heading" className="ps-h2">{heading}</h2>
        {lead && <p className="ps-lead">{lead}</p>}
        <div className="ps-scrollhint" aria-hidden="true"><span />{l === "de" ? "Scrollen" : "Scroll"}</div>
      </header>

      <div className="ps-track" ref={trackRef}>
        <div className="ps-stage" ref={stageRef}>
          <div className="ps-bg" aria-hidden="true">
            <div className="ps-aura" />
            <div className="ps-beam" />
            <Embers color={ch.color} active={inView} />
            <div className="ps-word-wrap">
              {CHAPTERS.map((c, i) => (
                <span key={c.id} style={{ "--len": c.word[l].length }} className={`ps-word${i === chapter ? " is-on" : i < chapter ? " is-past" : ""}`}>{c.word[l]}</span>
              ))}
            </div>
            <div className="ps-grain" />
          </div>

          <div className="ps-grid">
            <div className="ps-copy">
              <div className="ps-captions" aria-live="polite">
                {CHAPTERS.map((c, i) => (
                  <div key={c.id} className={`ps-cap${i === chapter ? " is-on" : i < chapter ? " is-past" : ""}`} style={{ "--cc": c.color }} aria-hidden={i !== chapter}>
                    <div className="ps-cap-kick">
                      <span className="ps-cap-ico">{c.icon === "flamme" ? <FlameIcon an stufe={2} size={14} /> : <Icon name={c.icon} size={13} />}</span>
                      <span>{String(i + 1).padStart(2, "0")} / {String(N).padStart(2, "0")}</span>
                      <span className="ps-cap-name">{c.label[l]}</span>
                    </div>
                    <h3 className="ps-cap-title">{c.title[l]}</h3>
                    <p className="ps-cap-body">{c.body[l]}</p>
                  </div>
                ))}
              </div>
              <nav className="ps-rail" aria-label={l === "de" ? "Bereiche der Vorschau" : "Preview sections"}>
                <span className="ps-rail-line" aria-hidden="true"><i ref={railFillRef} /></span>
                {CHAPTERS.map((c, i) => (
                  <button key={c.id} type="button" className={i === chapter ? "is-on" : i < chapter ? "is-past" : ""} style={{ "--cc": c.color }}
                    aria-current={i === chapter ? "step" : undefined} onClick={() => goTo(i)}>
                    <span className="ps-rail-dot" />
                    <span className="ps-rail-label">{c.label[l]}</span>
                  </button>
                ))}
              </nav>
            </div>

            <div className="ps-device" ref={deviceRef}>
              <div className="ps-fit" style={{ width: PHONE_W * scale, height: PHONE_H * scale }}>
                <div className="ps-persp" style={{ transform: `scale(${scale})` }}>
                  <div className="ps-tilt" ref={tiltRef}>
                    <div className="ps-halo" aria-hidden="true" />
                    <PhonePreview lang={lang} tab={tab} onTabChange={setTab} flameOpen={flame} onFlameChange={setFlame} demo={chapter === 0} />
                    <div className="ps-glare" ref={glareRef} aria-hidden="true" />
                    <div className="ps-chips" key={ch.id} aria-hidden="true">
                      {chips.map((c, i) => (
                        <div key={i} className={`ps-chip ps-chip-${i}`}>
                          <span className="ps-chip-ico"><ChipIcon name={c.icon} /></span>
                          <span className="ps-chip-txt"><b>{c.value}</b><small>{c.label}</small></span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="ps-floor" aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {children && <div className="ps-outro">{children}</div>}
    </section>
  );
}
