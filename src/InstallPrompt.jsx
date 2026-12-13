import { useState, useEffect } from "react";
import { createPortal } from "react-dom";

const P = { bg:"#111111", panel:"#161616", border:"#2A2A2A",
            text:"#F4F2EE", dim:"#8F8D88", accent:"#F4F2EE" };

const SEEN_KEY = "ub_install_seen";

// ── Geräteerkennung ──────────────────────────────────────────────────────────
function detect() {
  const ua = navigator.userAgent;
  const iOS = /iPad|iPhone|iPod/.test(ua) ||
              (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  // Auf iOS ist jeder Browser intern Safari – nur Safari selbst kann installieren
  const iOSChrome = iOS && /CriOS|FxiOS|EdgiOS/.test(ua);
  return { iOS, android, iOSChrome };
}

function isInstalled() {
  return window.matchMedia("(display-mode: standalone)").matches ||
         window.navigator.standalone === true;
}

// ── iPhone-Rahmen im echten Seitenverhältnis (ca. 1 : 2,05) ─────────────────
const SVG_STYLE = { width:"100%", maxWidth:110, display:"block" };
function Frame({ children }) {
  return (
    <svg viewBox="0 0 120 248" style={SVG_STYLE}>
      <rect x="2" y="2" width="116" height="244" rx="24" fill="#050505" stroke={P.border} strokeWidth="2"/>
      <rect x="7" y="7" width="106" height="234" rx="19" fill={P.bg}/>
      {children}
      <rect x="46" y="13" width="28" height="8" rx="4" fill="#050505"/>
    </svg>
  );
}

// ── Mockup: iPhone mit Teilen-Leiste ─────────────────────────────────────────
function PhoneShare() {
  return (
    <Frame>
      {/* Inhalt angedeutet */}
      <rect x="18" y="38" width="48" height="7" rx="3" fill={P.dim} opacity="0.35"/>
      <rect x="18" y="52" width="80" height="5" rx="2" fill={P.dim} opacity="0.2"/>
      <rect x="18" y="63" width="64" height="5" rx="2" fill={P.dim} opacity="0.2"/>
      {/* Browser-Leiste unten */}
      <path d="M7 196 H113 V222 A19 19 0 0 1 94 241 H26 A19 19 0 0 1 7 222 Z" fill="#1A1A1A"/>
      <rect x="18" y="210" width="34" height="8" rx="4" fill={P.dim} opacity="0.3"/>
      {/* Teilen-Symbol hervorgehoben */}
      <circle cx="88" cy="214" r="13" fill="rgba(255,255,255,0.18)" stroke={P.accent} strokeWidth="2"/>
      <path d="M88 207.5 L88 218 M84.5 211 L88 207.5 L91.5 211" stroke={P.accent} strokeWidth="1.8"
            strokeLinecap="round" strokeLinejoin="round" fill="none"/>
      <rect x="83.5" y="214" width="9" height="7" rx="1.5" stroke={P.accent} strokeWidth="1.5" fill="none"/>
    </Frame>
  );
}

// ── Mockup: Menü mit "Zum Home-Bildschirm" ───────────────────────────────────
function PhoneAdd() {
  return (
    <Frame>
      {/* Aufgeklapptes Menü */}
      <rect x="13" y="92" width="94" height="142" rx="12" fill="#1A1A1A"/>
      <rect x="23" y="106" width="48" height="6" rx="3" fill={P.dim} opacity="0.3"/>
      <rect x="23" y="125" width="60" height="6" rx="3" fill={P.dim} opacity="0.25"/>
      {/* Hervorgehobene Zeile */}
      <rect x="18" y="143" width="84" height="30" rx="7"
            fill="rgba(255,255,255,0.15)" stroke={P.accent} strokeWidth="1.6"/>
      <rect x="25" y="153" width="44" height="6" rx="3" fill={P.accent}/>
      <rect x="25" y="163" width="28" height="4" rx="2" fill={P.accent} opacity="0.5"/>
      <rect x="80" y="151" width="14" height="14" rx="3" stroke={P.accent} strokeWidth="1.6" fill="none"/>
      <path d="M87 154.5 L87 161.5 M83.5 158 L90.5 158" stroke={P.accent} strokeWidth="1.6" strokeLinecap="round"/>
      <rect x="23" y="188" width="52" height="6" rx="3" fill={P.dim} opacity="0.25"/>
      <rect x="23" y="207" width="40" height="6" rx="3" fill={P.dim} opacity="0.25"/>
    </Frame>
  );
}

// ── Hauptkomponente ──────────────────────────────────────────────────────────
export default function InstallPrompt({ lang, onClose }) {
  const de = lang === "de";
  const { iOS, android, iOSChrome } = detect();
  const [deferred, setDeferred] = useState(null);

  useEffect(() => {
    const handler = (e) => { e.preventDefault(); setDeferred(e); };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const close = () => {
    try { localStorage.setItem(SEEN_KEY, "1"); } catch (e) {}
    onClose();
  };

  const installNative = async () => {
    if (!deferred) return;
    deferred.prompt();
    await deferred.userChoice;
    close();
  };

  const Step = ({ n, children }) => (
    <div style={{ display:"flex", gap:12, alignItems:"flex-start", marginBottom:14 }}>
      <span style={{ fontFamily:"var(--font-display)", fontSize:12, color:P.accent,
                     border:`1px solid ${P.accent}`, borderRadius:"50%",
                     width:22, height:22, display:"flex", alignItems:"center",
                     justifyContent:"center", flexShrink:0 }}>{n}</span>
      <span style={{ fontSize:14, color:P.text, lineHeight:1.55 }}>{children}</span>
    </div>
  );

  // Portal an <body>: Eltern mit transform (Einblend-Animationen) würden
  // position:fixed sonst auf ihren eigenen Rahmen begrenzen.
  return createPortal(
    <div role="dialog" aria-modal="true" style={{
      position:"fixed", inset:0, zIndex:900, background:P.bg,
      overflowY:"auto", padding:"32px 20px",
      display:"flex", flexDirection:"column", alignItems:"center",
    }}>
      <div style={{ width:"100%", maxWidth:420 }}>

        <div style={{ fontFamily:"var(--font-display)", fontWeight:700, letterSpacing:"0.04em",
                      fontSize:"clamp(26px,6vw,36px)", color:P.text, lineHeight:1.15, marginBottom:12 }}>
          {de ? "HOL DIR UNBROKEN AUF DEN HOMEBILDSCHIRM" : "PUT UNBROKEN ON YOUR HOME SCREEN"}
        </div>

        <div style={{ width:48, height:3, background:P.accent, marginBottom:20 }}/>

        <p style={{ fontSize:15, color:P.dim, lineHeight:1.7, marginBottom:32 }}>
          {de
            ? "Ein Tap statt Browser öffnen und Adresse eintippen. Genau die Hürde, an der Disziplin sonst scheitert."
            : "One tap instead of opening a browser and typing an address. Exactly the friction that breaks routines."}
        </p>

        {/* Android / Desktop mit nativem Prompt */}
        {deferred && (
          <button onClick={installNative} style={{
            width:"100%", background:P.accent, border:"none", color:"#0A0A0A",
            padding:"15px 0", borderRadius:4, fontSize:15, fontWeight:700,
            fontFamily:"Inter,sans-serif", letterSpacing:"0.04em",
            cursor:"pointer", marginBottom:16,
          }}>
            {de ? "ZUM HOMEBILDSCHIRM HINZUFÜGEN" : "ADD TO HOME SCREEN"}
          </button>
        )}

        {/* iOS in fremdem Browser */}
        {iOSChrome && (
          <div style={{ background:"rgba(255,255,255,0.08)", border:`1px solid ${P.accent}`,
                        borderRadius:6, padding:"14px 16px", marginBottom:24 }}>
            <div style={{ fontSize:14, color:P.text, lineHeight:1.6 }}>
              {de
                ? "Öffne diese Seite in Safari – nur dort lässt sie sich auf dem iPhone zum Homebildschirm hinzufügen."
                : "Open this page in Safari — adding to the home screen on iPhone only works there."}
            </div>
          </div>
        )}

        {/* iOS-Anleitung */}
        {iOS && !iOSChrome && (
          <div style={{ background:P.panel, border:`1px solid ${P.border}`, borderRadius:6, padding:20, marginBottom:20 }}>
            <div style={{ display:"flex", gap:20, justifyContent:"center", marginBottom:24 }}>
              <PhoneShare /><PhoneAdd />
            </div>
            <Step n="1">{de ? "Unten auf das Teilen-Symbol tippen" : "Tap the share icon at the bottom"}</Step>
            <Step n="2">{de ? "Nach unten scrollen zu „Zum Home-Bildschirm“" : 'Scroll down to "Add to Home Screen"'}</Step>
            <Step n="3">{de ? "Oben rechts auf „Hinzufügen“ tippen" : 'Tap "Add" in the top right'}</Step>
          </div>
        )}

        {/* Android ohne nativen Prompt */}
        {android && !deferred && (
          <div style={{ background:P.panel, border:`1px solid ${P.border}`, borderRadius:6, padding:20, marginBottom:20 }}>
            <Step n="1">{de ? "Oben rechts auf die drei Punkte tippen" : "Tap the three dots in the top right"}</Step>
            <Step n="2">{de ? "„App installieren“ oder „Zum Startbildschirm zufügen“ wählen" : 'Choose "Install app" or "Add to Home screen"'}</Step>
            <Step n="3">{de ? "Bestätigen" : "Confirm"}</Step>
          </div>
        )}

        {/* Desktop-Fallback */}
        {!iOS && !android && !deferred && (
          <div style={{ background:P.panel, border:`1px solid ${P.border}`, borderRadius:6, padding:20, marginBottom:20 }}>
            <div style={{ fontSize:14, color:P.dim, lineHeight:1.7 }}>
              {de
                ? "Auf dem Handy kannst du UNBROKEN als Icon auf deinen Homebildschirm legen. Kein Download, kein App Store. Öffne dazu unbroken40.com auf deinem Smartphone."
                : "On your phone you can put UNBROKEN on your home screen as an icon. No download, no app store. Open unbroken40.com on your smartphone."}
            </div>
          </div>
        )}

        <button onClick={close} style={{
          width:"100%", background:"transparent", border:`1px solid ${P.border}`,
          color:P.dim, padding:"13px 0", borderRadius:4, fontSize:14,
          fontFamily:"Inter,sans-serif", cursor:"pointer",
        }}>
          {de ? "Später" : "Later"}
        </button>
      </div>
    </div>,
    document.body
  );
}

// Hilfsfunktionen für den Trigger
export function shouldShowInstall() {
  if (isInstalled()) return false;
  try { if (localStorage.getItem(SEEN_KEY) === "1") return false; } catch (e) {}
  return true;
}
