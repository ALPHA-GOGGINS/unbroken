import { useState, useEffect, useLayoutEffect, useRef, useCallback } from "react";
import { Routes, Route, NavLink, Navigate, useNavigate, useLocation } from "react-router-dom";
import { supabase } from "./supabase";
import CinematicIntro from "./CinematicIntro";
import { Muetze } from "./Winter";
import LanguagePrompt, { storedLang, storeLang } from "./LanguagePrompt";
import { Avatar, RankEmblem, useMe } from "./Rang";
import { RAENGE } from "./engine/rang.js";
import PageStart     from "./pages/PageStart";
import PageConcept   from "./pages/PageConcept";
import PageSurvey    from "./pages/PageSurvey";
import PageResults   from "./pages/PageResults";
import PageManifesto from "./pages/PageManifesto";
import PagePlan      from "./pages/PagePlan";
import PageLogin     from "./pages/PageLogin";
import PageWaitlist  from "./pages/PageWaitlist";
import PageSettings  from "./pages/PageSettings";
import PageContact   from "./pages/PageContact";

// Social-Media-Links
const SOCIAL = {
  youtube: "https://www.youtube.com/@UNBROKEN-t4h",
  discord: "https://discord.gg/gdCeKhA5xe",
};

function SocialLinks() {
  return (
    <div className="ub-social">
      <a href={SOCIAL.youtube} target="_blank" rel="noopener noreferrer" aria-label="YouTube">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.6 15.6V8.4l6.2 3.6-6.2 3.6z"/>
        </svg>
      </a>
      <a href={SOCIAL.discord} target="_blank" rel="noopener noreferrer" aria-label="Discord">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20.3 4.4A19.8 19.8 0 0 0 15.4 3l-.2.5c1.6.4 3 1 4.3 1.9a16.6 16.6 0 0 0-15 0A15.4 15.4 0 0 1 8.8 3.5L8.6 3a19.8 19.8 0 0 0-4.9 1.4C.6 9 0 13.5.3 17.9a19.9 19.9 0 0 0 6 3l1.2-1.7c-1-.4-1.9-.8-2.7-1.4l.7-.5a14.2 14.2 0 0 0 12.2 0l.7.5c-.9.6-1.8 1-2.8 1.4l1.3 1.7a19.8 19.8 0 0 0 6-3c.4-5.1-.6-9.5-2.6-13.5zM8.1 15.3c-1.2 0-2.1-1.1-2.1-2.4S6.9 10.5 8 10.5s2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4zm7.8 0c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4z"/>
        </svg>
      </a>
    </div>
  );
}

// Deutsche und englische Adresse derselben Seite
const ALIASES = [
  ["/konzept", "/concept"], ["/umfrage", "/survey"], ["/ergebnisse", "/results"],
  ["/manifest", "/manifesto"], ["/warteliste", "/waitlist"],
  ["/einstellungen", "/settings"], ["/kontakt", "/contact"],
];
const pathForLang = (path, lang) => {
  const clean = path.length > 1 ? path.replace(/\/+$/, "") : path;
  const pair = ALIASES.find(([de, en]) => clean === de || clean === en);
  return pair ? (lang === "de" ? pair[0] : pair[1]) : clean;
};

function PageNotFound({ lang }) {
  const de = lang === "de";
  const navigate = useNavigate();
  return (
    <div className="narrow">
      <div className="t-display nf-code">404</div>
      <div className="t-h1" style={{ marginTop:12 }}>
        {de ? "SEITE NICHT GEFUNDEN." : "PAGE NOT FOUND."}
      </div>
      <div className="rule" style={{ margin:"32px 0 28px" }}/>
      <p className="t-lead" style={{ marginBottom:36 }}>
        {de ? "Diese Adresse gibt es nicht. Zurück zum Anfang."
            : "This address doesn't exist. Back to the start."}
      </p>
      <button className="btn btn-primary" onClick={() => navigate("/")}>
        {de ? "ZUR STARTSEITE" : "GO TO HOMEPAGE"}
      </button>
    </div>
  );
}

export default function AppRouter({ session, profile, showIntro, onIntroDone }) {
  const [lang, setLangState]    = useState(profile?.language || storedLang() || "de");
  // Sprach-Popup nach dem Intro: nur ohne Anmeldung und solange noch nichts gewählt wurde
  const [langPrompt, setLangPrompt] = useState(() => !session && !storedLang());
  const setLang = useCallback((l) => { setLangState(l); storeLang(l); }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const [menuOpen, setMenu]     = useState(false);
  const [introVisible, setIntroVisible] = useState(showIntro);
  const navigate  = useNavigate();
  const location  = useLocation();

  useEffect(() => { setMenu(false); window.scrollTo(0, 0); }, [location.pathname]);

  // Adresse immer in der aktiven Sprache halten (z. B. /settings -> /einstellungen),
  // damit Navigation und Aktiv-Markierung in beiden Sprachen gleich funktionieren.
  const current = pathForLang(location.pathname, lang);
  useEffect(() => {
    if (current !== location.pathname) navigate(current + location.search + location.hash, { replace:true });
  }, [current, location.pathname, location.search, location.hash, navigate]);
  const isOn = (path) => current === path;

  const navItems = lang === "de"
    ? [
        { path:"/",           label:"Start",       exact:true },
        { path:"/konzept",    label:"Konzept" },
        { path:"/umfrage",    label:"Umfrage" },
        { path:"/ergebnisse", label:"Ergebnisse" },
        { path:"/manifest",   label:"Manifest" },
        { path:"/plan",       label:"Mein Bereich", highlight:true },
      ]
    : [
        { path:"/",           label:"Start",       exact:true },
        { path:"/concept",    label:"Concept" },
        { path:"/survey",     label:"Survey" },
        { path:"/results",    label:"Results" },
        { path:"/manifesto",  label:"Manifesto" },
        { path:"/plan",       label:"My Area",     highlight:true },
      ];

  const settingsPath = lang==="de" ? "/einstellungen" : "/settings";
  const settingsLabel = lang==="de" ? "Einstellungen" : "Settings";
  const contactPath  = lang==="de" ? "/kontakt" : "/contact";
  const contactLabel = lang==="de" ? "Kontakt" : "Contact";
  // Konto liegt in Mein Bereich (src/Konto.jsx) und ist wie dieser vorerst nur für Admins sichtbar.
  // Geöffnet wird es über den Konto-Knopf oben rechts im Seitenkopf (Desktop und Handy), Abmelden steht im Konto.
  const kontoPath = "/plan?ansicht=konto";
  const kontoOn = current === "/plan" && new URLSearchParams(location.search).get("ansicht") === "konto";
  const me = useMe();
  const meName = me.name || session?.user?.email?.split("@")[0] || "";
  const meRang = RAENGE[me.idx] || RAENGE[0];
  const showMe = !!(session && profile?.is_admin);
  const tagline = lang==="de" ? "Disziplin. Kein Puder." : "Discipline. No Sugarcoat.";

  // ---- Gleitender Unterstrich in der Desktop-Navigation ----
  // Position wird aus dem echten Link gemessen (statt fester Pixel-Offsets),
  // folgt beim Hovern der Maus und springt danach zur aktiven Seite zurück.
  const navRef = useRef(null);
  const [ink, setInk] = useState({ x:0, w:0, on:false });

  const moveInk = useCallback((el) => {
    const nav = navRef.current;
    if (!nav) return;
    const target = el || nav.querySelector("a.active");
    if (!target) { setInk(i => ({ ...i, on:false })); return; }
    setInk({ x: target.offsetLeft + 12, w: target.offsetWidth - 24, on:true });
  }, []);

  useLayoutEffect(() => { moveInk(); }, [location.pathname, lang, moveInk]);

  useEffect(() => {
    const again = () => moveInk();
    window.addEventListener("resize", again);
    document.fonts?.ready?.then(again);
    return () => window.removeEventListener("resize", again);
  }, [moveInk]);

  // ---- Einblend-Animationen beim Scrollen ----
  useEffect(() => {
    const root = document.querySelector(".ub-page");
    if (!root || !("IntersectionObserver" in window)) return;
    const SEL = ".page-head, .panel, .tier, .manifest-item, .hero-grid > *, .hero-foot, "
              + ".concept-main > *, .concept-aside, .countdown-box, .status-line, .soon-form, "
              + ".progress, .soon-text, .wl-count";
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        const el = e.target;
        el.classList.add("rv-in");
        io.unobserve(el);
        // Nach dem Einblenden Verzögerung entfernen, damit Hover sofort reagiert
        setTimeout(() => el.style.setProperty("--rv-delay", "0ms"), 1200);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

    const scan = () => {
      // Alles beobachten, was noch nicht eingeblendet ist (auch nach erneutem
      // Effekt-Lauf, z. B. durch StrictMode) – observe() ist idempotent.
      const pending = [...root.querySelectorAll(SEL)].filter(el => !el.classList.contains("rv-in"));
      const groups = new Map();
      pending.forEach(el => {
        if (!el.classList.contains("rv")) {
          const n = groups.get(el.parentElement) || 0;
          groups.set(el.parentElement, n + 1);
          el.style.setProperty("--rv-delay", `${Math.min(n, 6) * 70}ms`);
          el.classList.add("rv");
        }
        io.observe(el);
      });
    };
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(root, { childList:true, subtree:true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, [location.pathname]);

  const linkClass = (item) => () =>
    [isOn(item.path) && !(item.path === "/plan" && kontoOn) ? "active" : "", item.highlight ? "is-highlight" : ""].filter(Boolean).join(" ");

  const authButton = (block) => session ? (
    <button className={`btn btn-ghost btn-sm${block ? " btn-block" : ""}`} onClick={() => supabase.auth.signOut()}>
      {lang==="de"?"Abmelden":"Sign out"}
    </button>
  ) : (
    <button className={`btn btn-outline btn-sm${block ? " btn-block" : ""}`} onClick={() => { navigate("/login"); setMenu(false); }}>
      {lang==="de"?"Anmelden":"Sign in"}
    </button>
  );

  return (
    <>
      {introVisible && <CinematicIntro onDone={() => { setIntroVisible(false); onIntroDone(); }} />}
      {!introVisible && !session && langPrompt && (
        <LanguagePrompt onChoose={(l) => { setLang(l); setLangPrompt(false); }} />
      )}

      <div className="ub-shell">
        <header className="ub-header">
          <div className="ub-container ub-header-inner">
            <NavLink to="/" className="ub-brand" onClick={() => setMenu(false)}>
              <span className="ub-logo xm-host"><Muetze />UNBROKEN</span>
              <span className="ub-brand-tag">{tagline}</span>
            </NavLink>

            <nav className="ub-topnav" aria-label="Hauptnavigation" ref={navRef} onMouseLeave={() => moveInk()}>
              {navItems.map(item => (
                <NavLink key={item.path} to={item.path} end={!!item.exact} className={linkClass(item)}
                         onMouseEnter={e => moveInk(e.currentTarget)} onFocus={e => moveInk(e.currentTarget)}>
                  {item.label}
                </NavLink>
              ))}
              <span className="ub-ink" aria-hidden="true"
                    style={{ width: ink.w, transform:`translateX(${ink.x}px)`, opacity: ink.on ? 1 : 0 }} />
            </nav>

            <div className={`ub-header-actions${showMe ? " has-me" : ""}`}>
              {/* Einstellungen nur noch unten im Footer (und im Handy-Menü), Sprache für Angemeldete im Konto.
                  Mit Konto steht oben rechts der Konto-Knopf, Abmelden liegt dann im Konto. */}
              {showMe ? (
                <NavLink to={kontoPath} className={() => `ub-me${kontoOn ? " is-on" : ""}`} style={{ "--ra": meRang.farbe[0] }}
                  aria-label={lang==="de" ? "Konto öffnen" : "Open account"} aria-current={kontoOn ? "page" : undefined}
                  onClick={() => { setMenu(false); window.scrollTo(0, 0); }}>
                  <Avatar name={meName} bild={me.bild} idx={me.idx} anteil={me.anteil} size={30} />
                  <RankEmblem idx={me.idx} size={18} /><span className="ub-me-txt">{meRang.name[lang==="de" ? "de" : "en"]}</span>
                </NavLink>
              ) : authButton(false)}
            </div>

            <button className="ub-burger" onClick={() => setMenu(m => !m)} aria-label="Menü" aria-expanded={menuOpen}>
              <span />
            </button>
          </div>
        </header>

        <div className={`ub-overlay${menuOpen ? " is-open" : ""}`} onClick={() => setMenu(false)} />

        <aside className={`ub-drawer${menuOpen ? " is-open" : ""}`} aria-hidden={!menuOpen}>
          <div className="ub-drawer-head">
            <div>
              <div className="ub-logo xm-host" style={{ cursor:"pointer" }} onClick={() => { navigate("/"); setMenu(false); }}><Muetze />UNBROKEN</div>
              <div className="ub-drawer-tag">{tagline}</div>
            </div>
            <button className="ub-close" onClick={() => setMenu(false)} aria-label="Schließen">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </button>
          </div>

          <nav className="ub-drawer-nav">
            {navItems.map((item, i) => (
              <NavLink key={item.path} to={item.path} end={!!item.exact} className={linkClass(item)} style={{ "--i": i }}>
                {item.label}
              </NavLink>
            ))}
            <NavLink to={settingsPath} className={() => `is-secondary${isOn(settingsPath) ? " active" : ""}`}>
              {settingsLabel}
            </NavLink>
            <NavLink to={contactPath} className={() => `is-secondary is-tight${isOn(contactPath) ? " active" : ""}`}>
              {contactLabel}
            </NavLink>
          </nav>

          <div className="ub-drawer-foot">
            <SocialLinks />
            {authButton(true)}
          </div>
        </aside>

        <main className="ub-main">
          <div className="ub-container">
            <div className="ub-page" key={location.pathname}>
              <Routes>
                <Route path="/"           element={<PageStart    lang={lang} session={session} />} />
                <Route path="/konzept"    element={<PageConcept  lang={lang} />} />
                <Route path="/concept"    element={<PageConcept  lang={lang} />} />
                <Route path="/umfrage"    element={<PageSurvey   lang={lang} session={session} profile={profile} />} />
                <Route path="/survey"     element={<PageSurvey   lang={lang} session={session} profile={profile} />} />
                <Route path="/ergebnisse" element={<PageResults  lang={lang} />} />
                <Route path="/results"    element={<PageResults  lang={lang} />} />
                <Route path="/manifest"   element={<PageManifesto lang={lang} />} />
                <Route path="/manifesto"  element={<PageManifesto lang={lang} />} />
                {/* Preise stecken jetzt in der Coming-Soon-Seite */}
                <Route path="/preise"     element={<Navigate to="/plan#preise" replace />} />
                <Route path="/pricing"    element={<Navigate to="/plan#preise" replace />} />
                <Route path="/plan"       element={<PagePlan     lang={lang} setLang={setLang} session={session} profile={profile} />} />
                <Route path="/login"      element={<PageLogin    lang={lang} />} />
                <Route path="/warteliste" element={<PageWaitlist lang={lang} session={session} />} />
                <Route path="/waitlist"   element={<PageWaitlist lang={lang} session={session} />} />
                <Route path="/einstellungen" element={<PageSettings lang={lang} setLang={setLang} session={session} />} />
                <Route path="/settings"      element={<PageSettings lang={lang} setLang={setLang} session={session} />} />
                <Route path="/kontakt"       element={<PageContact  lang={lang} session={session} />} />
                <Route path="/contact"       element={<PageContact  lang={lang} session={session} />} />
                <Route path="*"              element={<PageNotFound    lang={lang} />} />
              </Routes>
            </div>
          </div>
        </main>

        <footer className="ub-footer">
          <div className="ub-container ub-footer-inner">
            <div className="ub-footer-copy">
              © {new Date().getFullYear()} UNBROKEN
            </div>
            <div className="ub-footer-right">
              <NavLink to={contactPath} className={() => `ub-footer-link${isOn(contactPath) ? " active" : ""}`}>
                {contactLabel}
              </NavLink>
              <NavLink to={settingsPath} className={() => `ub-footer-link${isOn(settingsPath) ? " active" : ""}`}>
                {settingsLabel}
              </NavLink>
              <SocialLinks />
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
