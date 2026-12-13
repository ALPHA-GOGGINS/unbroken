import { useEffect, useRef } from "react";

export const LANG_KEY = "ub_lang";

export function storedLang() {
  try {
    const l = localStorage.getItem(LANG_KEY);
    return l === "de" || l === "en" ? l : null;
  } catch { return null; }
}

export function storeLang(l) {
  try { localStorage.setItem(LANG_KEY, l); } catch { /* privater Modus */ }
}

// Vorschlag aus der Browsersprache: alles außer Deutsch bekommt Englisch vorgewählt.
function browserGuess() {
  const l = (navigator.languages?.[0] || navigator.language || "de").toLowerCase();
  return l.startsWith("de") ? "de" : "en";
}

// Sprachwahl direkt nach dem Intro. Nur für nicht angemeldete Besucher,
// die noch keine Sprache gewählt haben.
export default function LanguagePrompt({ onChoose }) {
  const guess = browserGuess();
  const firstRef = useRef(null);

  useEffect(() => {
    firstRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  const options = [
    { id: "de", name: "Deutsch", hint: "Weiter auf Deutsch" },
    { id: "en", name: "English", hint: "Continue in English" },
  ];
  if (guess === "en") options.reverse();

  return (
    <div className="lp-backdrop">
      <div className="lp-card" role="dialog" aria-modal="true" aria-labelledby="lp-title">
        <div className="lp-label"><span className="lp-dot" />SPRACHE · LANGUAGE</div>
        <h2 id="lp-title" className="lp-title">
          <span>Wähle deine Sprache.</span>
          <span className="lp-title-2">Choose your language.</span>
        </h2>

        <div className="lp-options">
          {options.map((o, i) => (
            <button
              key={o.id}
              ref={i === 0 ? firstRef : null}
              type="button"
              lang={o.id}
              className={`lp-option${i === 0 ? " is-suggested" : ""}`}
              onClick={() => onChoose(o.id)}
            >
              <span className="lp-code">{o.id.toUpperCase()}</span>
              <span className="lp-text">
                <span className="lp-name">{o.name}</span>
                <span className="lp-hint">{o.hint}</span>
              </span>
              <svg width="20" height="20" viewBox="0 0 22 22" fill="none" aria-hidden="true">
                <path d="M3 11h15M12 5l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          ))}
        </div>

        <p className="lp-note">
          <span lang="de">Du kannst das jederzeit unter Einstellungen ändern.</span>
          <span lang="en">You can change this anytime in Settings.</span>
        </p>
      </div>
    </div>
  );
}
