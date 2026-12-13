import { useState, useRef, useEffect } from "react";
import { useLocation } from "react-router-dom";

const TOPICS = [
  { id:"support",  de:"Support",   en:"Support" },
  { id:"feedback", de:"Feedback",  en:"Feedback" },
  { id:"idea",     de:"Idee",      en:"Idea" },
  { id:"other",    de:"Sonstiges", en:"Other" },
];

const MAX = 4000;

export default function PageContact({ lang, session }) {
  const de = lang === "de";
  const location = useLocation();
  const params   = new URLSearchParams(location.search);

  const [topic, setTopic]     = useState(TOPICS.some(t => t.id === params.get("topic")) ? params.get("topic") : "feedback");
  const [name, setName]       = useState("");
  const [email, setEmail]     = useState(session?.user?.email || "");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");      // Honeypot, fuer Menschen unsichtbar
  const [state, setState]     = useState("idle");  // idle | sending | sent | error
  const startedAt = useRef(Date.now());

  useEffect(() => { if (session?.user?.email) setEmail(e => e || session.user.email); }, [session]);

  const validMail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
  const validText = message.trim().length >= 10;
  const canSend   = validMail && validText && state !== "sending";

  const submit = async () => {
    if (!canSend) return;
    setState("sending");
    try {
      const r = await fetch("/api/send-feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic, name, email: email.trim(), message: message.trim(), lang,
          page: params.get("from") || document.referrer || "",
          userId: session?.user?.id || null,
          website, startedAt: startedAt.current,
        }),
      });
      setState(r.ok ? "sent" : "error");
    } catch {
      setState("error");
    }
  };

  if (state === "sent") return (
    <div className="narrow">
      <div className="t-h1 wl-success-title">{de ? "NACHRICHT IST RAUS." : "MESSAGE SENT."}</div>
      <div className="rule" style={{ margin:"28px 0 24px" }}/>
      <p className="t-lead">
        {de
          ? "Danke. Wir lesen jede Nachricht selbst und antworten dir an die angegebene Adresse, meist innerhalb von 48 Stunden."
          : "Thanks. We read every message ourselves and reply to the address you gave, usually within 48 hours."}
      </p>
      <button className="btn btn-outline" style={{ marginTop:32 }}
              onClick={() => { setMessage(""); startedAt.current = Date.now(); setState("idle"); }}>
        {de ? "NOCH EINE NACHRICHT" : "SEND ANOTHER"}
      </button>
    </div>
  );

  return (
    <div className="narrow">
      <div className="page-head" style={{ marginBottom:24 }}>
        <h1 className="t-h1">{de ? "KONTAKT" : "CONTACT"}</h1>
        <div className="rule" />
      </div>

      <p className="t-lead">
        {de
          ? "Problem, Frage oder Idee? Schreib uns direkt. Jede Nachricht landet bei uns im Postfach, nicht in einem Ticketsystem."
          : "Problem, question or idea? Write to us directly. Every message lands in our inbox, not in a ticket system."}
      </p>

      <form className="panel wl-form" onSubmit={e => { e.preventDefault(); submit(); }} noValidate>
        <div className="field">
          <span className="field-label">{de ? "Worum geht es?" : "What is it about?"}</span>
          <div className="wl-chips" role="group">
            {TOPICS.map(t => (
              <button type="button" key={t.id} onClick={() => setTopic(t.id)}
                      className={`chip${topic === t.id ? " is-on" : ""}`} aria-pressed={topic === t.id}>
                {de ? t.de : t.en}
              </button>
            ))}
          </div>
        </div>

        <div className="contact-row">
          <label className="field">
            <span className="field-label">{de ? "Name (optional)" : "Name (optional)"}</span>
            <input className="input" value={name} maxLength={80} autoComplete="name"
                   onChange={e => setName(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">{de ? "E-Mail für die Antwort" : "Email for our reply"}</span>
            <input className="input" type="email" inputMode="email" autoComplete="email" value={email}
                   onChange={e => setEmail(e.target.value)} placeholder={de ? "deine@email.com" : "your@email.com"} />
          </label>
        </div>

        <label className="field">
          <span className="field-label">{de ? "Nachricht" : "Message"}</span>
          <textarea className="textarea" rows={7} maxLength={MAX} value={message}
                    onChange={e => setMessage(e.target.value)}
                    placeholder={topic === "support"
                      ? (de ? "Was ist passiert? Auf welchem Gerät und welcher Seite?" : "What happened? Which device and which page?")
                      : (de ? "Was sollen wir wissen?" : "What should we know?")} />
          <span className="contact-count">{message.length} / {MAX}</span>
        </label>

        <label className="contact-hp" aria-hidden="true">
          Website
          <input tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)} />
        </label>

        {state === "error" && (
          <div className="notice notice-error">
            {de ? "Die Nachricht konnte nicht gesendet werden. Versuch es gleich nochmal."
                : "Your message couldn't be sent. Please try again in a moment."}
          </div>
        )}

        <button type="submit" className="btn btn-primary btn-block" disabled={!canSend}>
          {state === "sending" ? "…" : (de ? "NACHRICHT SENDEN" : "SEND MESSAGE")}
        </button>

        <p className="wl-fine">
          {de
            ? "Deine Adresse nutzen wir nur, um dir auf diese Nachricht zu antworten."
            : "We only use your address to reply to this message."}
        </p>
      </form>
    </div>
  );
}
