import { useNavigate } from "react-router-dom";
import { supabase } from "../supabase";

export default function PageSettings({ lang, setLang, session }) {
  const de = lang === "de";
  const navigate = useNavigate();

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

      <section className="panel settings-row" style={{ marginTop:16 }}>
        <div>
          <div className="t-label" style={{ marginBottom:8 }}>
            {de ? "HILFE & FEEDBACK" : "HELP & FEEDBACK"}
          </div>
          <p className="t-small">
            {de
              ? "Etwas funktioniert nicht oder du hast eine Idee? Schreib uns, wir antworten persönlich."
              : "Something not working or got an idea? Write to us, we reply personally."}
          </p>
        </div>
        <div>
          <button className="btn btn-outline" onClick={() => navigate(de ? "/kontakt?from=einstellungen" : "/contact?from=settings")}>
            {de ? "NACHRICHT SCHREIBEN" : "WRITE A MESSAGE"}
          </button>
        </div>
      </section>
    </div>
  );
}
