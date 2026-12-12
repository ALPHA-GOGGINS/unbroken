export default function PageConcept({ lang }) {
  const de = lang === "de";

  return (
    <div className="concept">

      {/* Linke Spalte */}
      <div className="concept-main">
        <div className="page-head" style={{ marginBottom:40 }}>
          <h1 className="t-h1">{de ? "Worum es geht" : "What this is"}</h1>
          <div className="rule" />
        </div>

        <p className="t-body is-strong">
          {de
            ? "Unbroken kommt nicht von jemandem, der bereits oben steht und erklärt, wie man hochkommt. Hinter diesem Projekt steckt jemand, der selbst noch mittendrin ist."
            : "Unbroken isn't built by someone at the top explaining how to get there. It's built by someone still in it — progress, setbacks, and everything in between."}
        </p>

        <p className="t-body is-strong">
          {de
            ? "Das Kernkonzept: Statt eines starren Plans entsteht hier etwas, das sich durch echte Daten von echten Menschen weiterentwickelt."
            : "The core idea: instead of a fixed plan, this evolves through real data from real people."}
        </p>

        <p className="t-body">
          {de
            ? "Dieses Projekt steht ganz am Anfang. Wer jetzt mitmacht, gestaltet mit, was daraus wird."
            : "This project is at the very start. Joining now means shaping what this becomes."}
        </p>

        <div className="concept-who">
          <div className="t-label">{de ? "WER STECKT DAHINTER?" : "WHO'S BEHIND THIS?"}</div>
          <p className="t-body">
            {de
              ? "Unbroken wird von einer einzelnen Person aufgebaut, die selbst mitten im eigenen Weg steckt."
              : "Unbroken is built by a single person who is still in the middle of their own journey."}
          </p>
        </div>
      </div>

      {/* Rechte Spalte – Warum 40 */}
      <aside className="concept-aside">
        <div className="t-label">{de ? "WARUM 40?" : "WHY 40?"}</div>
        <p className="concept-credit">
          {de ? "Inspiriert von David Goggins." : "Inspired by David Goggins."}
        </p>

        <p className="t-body" style={{ color:"var(--text)" }}>
          {de
            ? "Der Name kommt von der 40-Prozent-Regel: Wenn dein Kopf sagt, dass du am Ende bist, hast du in Wahrheit erst etwa 40 Prozent von dem abgerufen, was in dir steckt. Der Rest liegt hinter einer Wand, die dein Verstand baut, lange bevor dein Körper wirklich aufgibt."
            : "The name comes from the 40 percent rule: when your mind tells you you're done, you've actually only tapped about 40 percent of what you've got. The rest sits behind a wall your head builds long before your body gives out."}
        </p>

        <p className="t-body">
          {de
            ? "Das ist keine Ausrede, härter zu trainieren, bis etwas reißt. Es ist eine Erinnerung daran, dass die Stimme, die aufhören will, nicht die Wahrheit sagt. Sie meldet sich viel zu früh."
            : "This isn't an excuse to push until something tears. It's a reminder that the voice telling you to quit isn't telling the truth. It shows up way too early."}
        </p>

        <p className="t-body t-muted">
          {de
            ? "Die Domain trägt die 40, weil genau da die Arbeit anfängt: an dem Punkt, an dem du normalerweise aufhörst."
            : "The domain carries the 40 because that's where the work starts: at the point where you'd normally stop."}
        </p>
      </aside>

    </div>
  );
}
