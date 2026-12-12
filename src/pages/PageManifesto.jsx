const ITEMS_DE = [
  "Wir verkaufen keine Motivation. Motivation kommt und geht – Disziplin bleibt.",
  "Wer selbst durch etwas gegangen ist, versteht es besser als jeder Außenstehende.",
  "Kein starrer Plan schlägt einen, der auf echten Daten echter Menschen basiert.",
  "Rückschläge gehören zum Weg. Sie sind keine Niederlage, sondern Datenpunkte.",
  "Dieses Projekt steht ganz am Anfang – und das sagen wir offen.",
];
const ITEMS_EN = [
  "We don't sell motivation. Motivation comes and goes — discipline stays.",
  "Whoever has lived through something understands it better than any outside expert.",
  "No fixed plan beats one that grows from real data of real people.",
  "Setbacks are part of the path, not a defeat — they're data points.",
  "This project is at the very start — and we say so openly.",
];

export default function PageManifesto({ lang }) {
  const items = lang === "de" ? ITEMS_DE : ITEMS_EN;
  return (
    <div style={{ maxWidth:960 }}>
      <div className="page-head">
        <h1 className="t-h1">{lang==="de"?"MANIFEST":"MANIFESTO"}</h1>
        <div className="rule" />
      </div>
      <ol className="manifest-list">
        {items.map((line, i) => (
          <li key={i} className="manifest-item">
            <span className="manifest-num">{String(i+1).padStart(2,"0")}</span>
            <span className="manifest-text">{line}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
