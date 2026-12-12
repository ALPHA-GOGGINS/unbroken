import { useState, useEffect } from "react";
import { supabase } from "./supabase";

const COUNTRIES_DE = ["Deutschland","Österreich","Schweiz","Anderes Land"];
const COUNTRIES_EN = ["Germany","Austria","Switzerland","Other country"];

export default function WaitlistForm({ lang, session, compact }) {
  const de = lang === "de";

  const [email, setEmail]       = useState("");
  const [country, setCountry]   = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState(null);
  const [position, setPosition] = useState(null);
  const [total, setTotal]       = useState(null);

  // Position haengt am Konto: abgemeldet gibt es keine gespeicherte Position
  useEffect(() => {
    setPosition(null);
    const mail = session?.user?.email;
    if (mail) {
      setEmail(mail);
      loadPosition(mail);
    }
    supabase.rpc("waitlist_count").then(({ data }) => { if (typeof data === "number") setTotal(data); });
  }, [session]);

  const loadPosition = async (mail) => {
    const { data } = await supabase.rpc("waitlist_position", { p_email: mail });
    if (typeof data === "number" && data > 0) setPosition(data);
    return typeof data === "number" && data > 0 ? data : null;
  };

  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());

  const submit = async () => {
    if (!valid || loading) return;
    setLoading(true); setError(null);
    const mail = email.trim().toLowerCase();

    const { error: insErr } = await supabase
      .from("waitlist")
      .insert({ email: mail, country: country || null });

    if (insErr && insErr.code !== "23505") {   // 23505 = schon vorhanden
      setError(de ? "Da ist etwas schiefgelaufen. Versuch es gleich nochmal."
                  : "Something went wrong. Please try again in a moment.");
      setLoading(false);
      return;
    }

    const pos = await loadPosition(mail);
    const { data: cnt } = await supabase.rpc("waitlist_count");
    if (typeof cnt === "number") setTotal(cnt);
    setLoading(false);

    // Bestaetigungsmail im Hintergrund ausloesen — Fehler hier duerfen
    // den erfolgreichen Wartelisten-Eintrag nicht kaputt machen.
    if (!insErr) {
      fetch("/api/send-confirmation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: mail, lang, position: pos }),
      }).catch(() => {});
    }
  };

  // ── Erfolgs-Ansicht ────────────────────────────────────────────────────────
  if (position) return (
    <div style={{ maxWidth: compact ? 520 : 640, width:"100%" }}>
      <div className={`t-h1 wl-success-title${compact ? " is-compact" : ""}`}>
        {de ? "DU BIST DRIN." : "YOU'RE IN."}
      </div>

      <div className="wl-position">
        <strong>#{position}</strong>
        {total && (
          <span>
            {de ? `von ${total} auf der Liste` : `of ${total} on the list`}
          </span>
        )}
      </div>

      <div className="rule" style={{ margin:"28px 0 24px" }}/>

      <p className="t-body">
        {de
          ? "Wir melden uns, sobald es losgeht. Je früher deine Position, desto früher bekommst du Zugang."
          : "We'll reach out the moment it starts. The earlier your spot, the earlier you get access."}
      </p>
    </div>
  );

  // ── Formular ───────────────────────────────────────────────────────────────
  return (
    <div style={{ maxWidth: compact ? 520 : 640, width:"100%" }}>
      {!compact && (
        <div className="page-head" style={{ marginBottom:24 }}>
          <h1 className="t-h1">{de ? "WARTELISTE" : "WAITLIST"}</h1>
          <div className="rule" />
        </div>
      )}

      <p className={compact ? "t-body" : "t-lead"}>
        {de
          ? "Trag dich ein und sichere dir deinen Platz. Kein Spam, keine Weitergabe – nur eine Nachricht, wenn es losgeht."
          : "Sign up and secure your spot. No spam, no sharing — just one message when it launches."}
      </p>

      {total !== null && total > 0 && (
        <p className="wl-count">
          {de ? `${total} BEREITS DABEI` : `${total} ALREADY IN`}
        </p>
      )}

      <form className="panel wl-form" onSubmit={e => { e.preventDefault(); submit(); }}>
        <label className="field">
          <span className="field-label">{de ? "E-Mail" : "Email"}</span>
          <input
            className="input"
            type="email" value={email} inputMode="email" autoComplete="email"
            onChange={e => setEmail(e.target.value)}
            placeholder="deine@email.com"
          />
        </label>

        <div className="field">
          <span className="field-label">{de ? "Land (optional)" : "Country (optional)"}</span>
          <div className="wl-chips">
            {(de ? COUNTRIES_DE : COUNTRIES_EN).map((c, i) => {
              const val = ["DE","AT","CH","OTHER"][i];
              const on  = country === val;
              return (
                <button type="button" key={val} onClick={() => setCountry(on ? "" : val)}
                        className={`chip${on ? " is-on" : ""}`} aria-pressed={on}>
                  {c}
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div className="notice notice-error">
            {error}
          </div>
        )}

        <button type="submit" className="btn btn-primary btn-block" disabled={!valid || loading}>
          {loading ? "…" : (de ? "PLATZ SICHERN" : "SECURE MY SPOT")}
        </button>

        <p className="wl-fine">
          {de
            ? "Deine Adresse wird ausschließlich für die Benachrichtigung zum Start verwendet."
            : "Your address is used solely to notify you at launch."}
        </p>
      </form>
    </div>
  );
}
