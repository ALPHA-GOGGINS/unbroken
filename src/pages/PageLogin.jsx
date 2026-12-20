import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabase";


// Supabase liefert Fehler nur auf Englisch: die häufigsten übersetzen
function authError(msg, de) {
  if (!de || !msg) return msg;
  const m = msg.toLowerCase();
  if (m.includes("invalid login credentials")) return "E-Mail oder Passwort stimmt nicht.";
  if (m.includes("email not confirmed")) return "Bitte bestätige zuerst deine E-Mail-Adresse (Link in der Bestätigungsmail).";
  if (m.includes("already registered")) return "Für diese E-Mail gibt es schon ein Konto. Log dich ein.";
  if (m.includes("password should be at least")) return "Das Passwort muss mindestens 6 Zeichen haben.";
  if (m.includes("valid email") || m.includes("invalid format")) return "Bitte gib eine gültige E-Mail-Adresse ein.";
  if (m.includes("rate limit") || m.includes("too many")) return "Zu viele Versuche. Warte kurz und probier es dann noch mal.";
  return msg;
}

export default function PageLogin({ lang }) {
  const [mode, setMode]       = useState("login");
  const [email, setEmail]     = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw]   = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError]     = useState(null);
  const navigate              = useNavigate();
  const de = lang === "de";

  const handle = async () => {
    setLoading(true); setError(null); setMessage(null);
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError(authError(error.message, de));
      else navigate("/plan");
    } else {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) setError(authError(error.message, de));
      else setMessage(de?"Bestätigungs-E-Mail gesendet. Schau auch im Spam-Ordner nach (von noreply@mail.app.supabase.io).":"Confirmation email sent. Check your spam folder too (from noreply@mail.app.supabase.io).");
    }
    setLoading(false);
  };

  return (
    <div className="auth">
      <div className="auth-head">
        <h1 className="auth-title">
          {mode==="login"?(de?"Einloggen":"Log in"):(de?"Konto erstellen":"Create account")}
        </h1>
        <p className="auth-sub">
          {mode==="login"?(de?"Willkommen zurück.":"Welcome back."):(de?"Werde Teil von Unbroken.":"Become part of Unbroken.")}
        </p>
      </div>
      <form className="panel auth-form" onSubmit={e => { e.preventDefault(); if (!loading) handle(); }}>
        <label className="field">
          <span className="field-label">{de ? "E-Mail" : "Email"}</span>
          <input className="input" type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder={de ? "deine@email.com" : "your@email.com"}/>
        </label>
        <div className="field">
          <label className="field-label" htmlFor="login-pw">{de ? "Passwort" : "Password"}</label>
          {/* Auge: Passwort sichtbar machen, um Tippfehler zu sehen */}
          <div className="pw-wrap">
            <input id="login-pw" className="input" type={showPw ? "text" : "password"} autoComplete={mode==="login"?"current-password":"new-password"}
              autoCapitalize="none" autoCorrect="off" spellCheck={false}
              value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••"/>
            <button type="button" className="pw-eye" onClick={() => setShowPw(v => !v)} aria-pressed={showPw}
              aria-label={showPw ? (de ? "Passwort verbergen" : "Hide password") : (de ? "Passwort anzeigen" : "Show password")}
              title={showPw ? (de ? "Passwort verbergen" : "Hide password") : (de ? "Passwort anzeigen" : "Show password")}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
                <circle cx="12" cy="12" r="3" />
                {showPw && <path d="M3 3l18 18" />}
              </svg>
            </button>
          </div>
        </div>
        {error && <div className="notice notice-error">{error}</div>}
        {message && <div className="notice notice-success">{message}</div>}
        <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
          {loading?"...":(mode==="login"?(de?"Einloggen":"Log in"):(de?"Konto erstellen":"Create account"))}
        </button>
        <div className="auth-switch">
          <button type="button" className="btn btn-ghost btn-block" onClick={() => setMode(mode==="login"?"register":"login")}>
            {mode==="login"?(de?"Noch kein Konto? Registrieren":"No account? Register"):(de?"Bereits ein Konto? Einloggen":"Already have an account? Log in")}
          </button>
        </div>
      </form>
    </div>
  );
}
