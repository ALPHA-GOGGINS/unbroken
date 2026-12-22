import { useState, useEffect } from "react";

const SHEET_URL = "https://script.google.com/macros/s/AKfycbwjNHBJN0rwqb3mjLvfHEUp58B9vNO0-B7Y1GyFNIImbc8uVeu2PI0tuXT60PhbXJe75Q/exec";

const CAT_EN = {
  "Motivation fehlt":"Lack of motivation","Zu wenig Zeit":"Not enough time","Umfeld / Freunde bremsen mich":"Environment / friends hold me back",
  "Rückschläge nach guten Phasen":"Setbacks after good phases","Impulskontrolle / schädliche Gewohnheiten":"Impulse control / harmful habits",
  "Ich weiß nicht, wo ich anfangen soll":"I don't know where to start","Sonstiges (unsortiert)":"Other (unsorted)",
  "Fast nie":"Almost never","Gelegentlich":"Occasionally","Meistens":"Mostly","Fast immer":"Almost always",
  "Gar nicht":"Not at all","Eigene Notizen-App":"My own notes app","Fitness-App":"Fitness app",
  "Freunde als Kontrolle":"Friends keeping me accountable","Hab schon einen Coach":"Already have a coach","Etwas anderes":"Something else",
  "Tägliche Erinnerung":"Daily reminder","Austausch mit Leuten, die dasselbe durchmachen":"Connecting with people going through the same",
  "Persönliches Feedback zu meiner Situation":"Personal feedback on my situation","Ein klarer Wochenplan":"A clear weekly plan","Nichts bisher":"Nothing so far",
};

function fetchCounts() {
  return new Promise(resolve => {
    const cb = "ubCb" + Date.now();
    const s = document.createElement("script");
    let fertig = false;
    const ende = d => { if (fertig) return; fertig = true; clearTimeout(t); resolve(d); window[cb] = () => {}; s.remove(); };
    // Antwortet die Tabelle nicht (Blocker, Netz, Google hängt), nicht ewig "…" zeigen
    const t = setTimeout(() => ende(null), 15000);
    window[cb] = d => ende(d || {});
    s.onerror = () => ende(null);
    s.src = `${SHEET_URL}?callback=${cb}`;
    document.body.appendChild(s);
  });
}

function computePct(counts, prefix, lang) {
  const entries = Object.entries(counts).filter(([k]) => k.startsWith(prefix))
    .map(([k,v]) => ({ name: lang==="en"?(CAT_EN[k.slice(prefix.length)]||k.slice(prefix.length)):k.slice(prefix.length), value:v }));
  const total = entries.reduce((s,e) => s+e.value, 0);
  if (!total) return [];
  return entries.map(e => ({ name:e.name, pct:Math.round((e.value/total)*100) })).sort((a,b) => b.pct-a.pct);
}

function ResultBlock({ title, rows, empty }) {
  return (
    <section className="panel result-block">
      <div className="t-label">{title}</div>
      {rows.length===0 ? <div className="t-small">{empty}</div> : (
        <div className="result-rows">
          {rows.map(r => (
            <div key={r.name} className="result-row">
              <div className="result-row-head">
                <span>{r.name}</span><span>{r.pct}%</span>
              </div>
              <div className="result-track">
                <div className="result-bar" style={{ width:`${r.pct}%` }}/>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

// Ladezustand: statt "…" ein Satz, der zeigt, was gerade passiert
const LOAD_STEPS = {
  de: ["Gesammelte Daten werden sortiert", "Antworten werden gezählt", "Auswertung wird aufgebaut"],
  en: ["Sorting the collected data", "Counting the answers", "Building the results"],
};

function ResultsLoading({ lang }) {
  const steps = LOAD_STEPS[lang === "de" ? "de" : "en"];
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI(n => (n + 1) % steps.length), 1600);
    return () => clearInterval(id);
  }, [steps.length]);
  return (
    <div className="results-loading" role="status" aria-live="polite">
      <div className="results-loading-bar" aria-hidden="true"><i /></div>
      <p key={i} className="results-loading-text">{steps[i]}<span className="results-loading-dots" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span></p>
    </div>
  );
}

export default function PageResults({ lang }) {
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const de = lang === "de";

  useEffect(() => {
    fetchCounts().then(d => { setCounts(d || {}); setFailed(!d); setLoading(false); });
  }, []);

  return (
    <div>
      <div className="page-head">
        <h1 className="t-h1">{de?"AKTUELLE AUSWERTUNG":"CURRENT RESULTS"}</h1>
        <p className="t-lead">
          {de?"Diese Zahlen stammen direkt aus den bisher eingegangenen Antworten.":"These numbers come directly from the responses collected so far."}
        </p>
        <div className="rule" />
      </div>
      {loading ? <ResultsLoading lang={lang} /> : failed ? (
        <p className="t-body">{de?"Die Auswertung ist gerade nicht erreichbar. Lade die Seite gleich noch mal.":"The results can't be reached right now. Reload the page in a moment."}</p>
      ) : (
        <div className="results-grid">
          <ResultBlock title={de?"GRÖSSTES HINDERNIS":"BIGGEST OBSTACLE"} rows={computePct(counts,"hindernis:",lang)} empty={de?"Noch keine Antworten.":"No answers yet."} />
          <ResultBlock title={de?"KONSISTENZ":"CONSISTENCY"} rows={computePct(counts,"konsistenz:",lang)} empty={de?"Noch keine Antworten.":"No answers yet."} />
          <ResultBlock title={de?"AKTUELLE METHODE":"CURRENT METHOD"} rows={computePct(counts,"methode:",lang)} empty={de?"Noch keine Antworten.":"No answers yet."} />
          <ResultBlock title={de?"WAS WÜRDE HELFEN":"WHAT WOULD HELP"} rows={computePct(counts,"hilfewunsch:",lang)} empty={de?"Noch keine Antworten.":"No answers yet."} />
        </div>
      )}
    </div>
  );
}
