import { supabase } from "../supabase";

export default function PageSettings({ lang, setLang, session }) {
  const de = lang === "de";

  const choose = async (l) => {
    setLang(l);
    if (session) {
      await supabase.from("profiles").update({ language: l }).eq("id", session.user.id);
    }
  };

  return (
    <div style={{ maxWidth:880 }}>
      <div className="page-head">
        <h1 className="t-h1">{de ? "EINSTELLUNGEN" : "SETTINGS"}</h1>
        <div className="rule" />
      </div>

      <section className="panel settings-row">
        <div>
          <div className="t-label" style={{ marginBottom:8 }}>
            {de ? "SPRACHE" : "LANGUAGE"}
          </div>
          <p className="t-small">
            {session
              ? (de
                  ? "Wird für deinen Account gespeichert und beim nächsten Login automatisch geladen."
                  : "Saved to your account and loaded automatically the next time you log in.")
              : (de
                  ? "Wird auf diesem Gerät gespeichert. Melde dich an, damit deine Sprache auf allen Geräten gilt."
                  : "Saved on this device. Sign in to use your language on all your devices.")}
          </p>
        </div>
        <div className="segmented" role="group">
          {["de", "en"].map((l) => (
            <button key={l} onClick={() => choose(l)} className={lang === l ? "is-on" : ""} aria-pressed={lang === l}>
              {l === "de" ? "Deutsch" : "English"}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
