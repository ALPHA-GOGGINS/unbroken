import { StrictMode, useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { supabase } from "./supabase";
import AppRouter from "./AppRouter";
import { Schnee } from "./Winter";
import Onboarding from "./Onboarding";
import { setLokalKonto } from "./lokal.js";
import "./styles.css";

const SHOW_INTRO = !sessionStorage.getItem("introSeen");

function Root() {
  const [session, setSession] = useState(undefined);
  const [profile, setProfile] = useState(undefined);
  const [introGone, setIntroGone] = useState(!SHOW_INTRO);
  // Browser-Speicher auf das angemeldete Konto umstellen (src/lokal.js), bevor Mein Bereich daraus liest.
  if (session !== undefined) setLokalKonto(session?.user?.id);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, s) => setSession(s));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session === null) { setProfile(null); return; }
    if (!session) return;

    // Wichtig: erst auf "unbekannt" zuruecksetzen. Sonst steht hier beim
    // Login noch das alte null aus dem abgemeldeten Zustand, und die
    // Bedingung weiter unten zeigt bestehenden Nutzern kurz das
    // Onboarding – wer schnell klickt, ueberschreibt sein eigenes Profil.
    setProfile(undefined);

    let abgebrochen = false;
    supabase.from("profiles").select("*").eq("id", session.user.id).maybeSingle()
      .then(({ data, error }) => {
        if (abgebrochen) return;
        // Netzfehler darf NICHT als "kein Profil" gelten – sonst landet
        // ein bestehender Nutzer im Onboarding. Dann lieber Fehlerzustand.
        if (error) { setProfile({ __error: true }); return; }
        setProfile(data ?? null);
      })
      .catch(() => { if (!abgebrochen) setProfile({ __error: true }); });
    return () => { abgebrochen = true; };
  }, [session]);

  if (session === undefined || (session && profile === undefined)) {
    return (
      <div className="ub-fullscreen">
        <div className="ub-splash-logo">UNBROKEN</div>
      </div>
    );
  }

  if (session && profile?.__error) {
    return (
      <div className="ub-fullscreen">
        <div style={{ maxWidth:440, textAlign:"center" }}>
          <div className="t-label" style={{ fontSize:14, marginBottom:16 }}>
            VERBINDUNG FEHLGESCHLAGEN
          </div>
          <p className="t-body" style={{ margin:"0 auto 32px" }}>
            Dein Profil konnte gerade nicht geladen werden. Bitte lade die Seite neu.
          </p>
          <button className="btn btn-primary" onClick={() => window.location.reload()}>
            NEU LADEN
          </button>
        </div>
      </div>
    );
  }

  if (session && (!profile || !profile.training_level)) {
    return (
      <Onboarding
        user={session.user}
        onDone={() => supabase.from("profiles").select("*").eq("id", session.user.id).single().then(({ data }) => setProfile(data))}
      />
    );
  }

  return (
    <BrowserRouter>
      <AppRouter
        session={session}
        profile={profile}
        showIntro={SHOW_INTRO && !introGone}
        onIntroDone={() => { sessionStorage.setItem("introSeen","1"); setIntroGone(true); }}
      />
    </BrowserRouter>
  );
}

// Service Worker registrieren (nur in Produktion sinnvoll)
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}

// Vercel Web Analytics + Speed Insights: laden ihr Skript von /_vercel/...
// und senden nur auf der Vercel-Domain, lokal passiert nichts.
// Breite des senkrechten Scrollbalkens (Windows: ~17px, Handy/Mac: 0) als --sbw.
// 100vw zählt den Balken mit; vollbreite Abschnitte ziehen ihn ab, sonst wird die Seite zu breit.
function scrollbarBreite() {
  const de = document.documentElement;
  const sbw = Math.max(0, window.innerWidth - de.clientWidth);
  if (de.style.getPropertyValue("--sbw") !== `${sbw}px`) de.style.setProperty("--sbw", `${sbw}px`);
}
scrollbarBreite();
window.addEventListener("resize", scrollbarBreite);
if ("ResizeObserver" in window) new ResizeObserver(scrollbarBreite).observe(document.documentElement);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Root />
    <Schnee />
    <Analytics />
    <SpeedInsights />
  </StrictMode>
);
