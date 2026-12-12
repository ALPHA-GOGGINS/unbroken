import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabase";


export default function PageLogin({ lang }) {
  const [mode, setMode]       = useState("login");
  const [email, setEmail]     = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError]     = useState(null);
  const navigate              = useNavigate();
  const de = lang === "de";

  const handle = async () => {
    setLoading(true); setError(null); setMessage(null);
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError(error.message);
      else navigate("/plan");
    } else {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) setError(error.message);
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
          <span className="field-label">Email</span>
          <input className="input" type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="your@email.com"/>
        </label>
        <label className="field">
          <span className="field-label">Password</span>
          <input className="input" type="password" autoComplete={mode==="login"?"current-password":"new-password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••"/>
        </label>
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
