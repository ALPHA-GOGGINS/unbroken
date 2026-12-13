import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { tx } from "./tx";

// Nur für Admins sichtbar: wird ausschließlich aus PagePlan.jsx im AdminModule eingebunden.
// Die Daten kommen aus Supabase (RLS: Admin hat Tier 3 und darf alles lesen).

const P = {
  text:"#F4F2EE", dim:"#8F8D88", accent:"#F4F2EE", panel:"#161616",
  border:"#2A2A2A", bg:"#0A0A0A", ok:"#8FA06B", bad:"#E05252",
};

// Soll-Werte laut Content-Paket v4 (README)
const SOLL = { plaene: 30, module: 15, regeln: 28, bausteine: 28, ton: 11, challenge: 40 };

// Reihenfolge: erst was Nutzer sehen (Challenge, Module), dann die Logik dahinter, zuletzt der Status.
const TABS = [
  { id:"challenge", de:"40-Tage-Challenge", en:"40-day challenge" },
  { id:"module",    de:"Mental-Module",     en:"Mental modules" },
  { id:"regeln",    de:"Regeln",            en:"Rules" },
  { id:"bausteine", de:"Textbausteine",     en:"Text blocks" },
  { id:"ton",       de:"Ton",               en:"Tone" },
  { id:"status",    de:"Status",            en:"Status" },
];

const label = { fontFamily:"var(--font-display)", fontSize:11, color:P.accent, letterSpacing:"0.08em" };
const meta  = { fontSize:12, color:P.dim, lineHeight:1.6 };
const card  = { background:P.bg, border:`1px solid ${P.border}`, borderRadius:4, padding:"12px 14px", marginBottom:8 };
const pre   = { whiteSpace:"pre-wrap", fontSize:13, color:P.text, lineHeight:1.7, marginTop:10 };

function Row({ children }) {
  return <div style={{ ...card, display:"flex", flexDirection:"column", gap:6 }}>{children}</div>;
}

function Details({ summary, children }) {
  return (
    <details>
      <summary style={{ cursor:"pointer", color:P.text, fontSize:14, listStyle:"none" }}>{summary}</summary>
      <div style={{ marginTop:8 }}>{children}</div>
    </details>
  );
}

export default function AdminContent({ lang }) {
  const de = lang === "de";
  const [tab, setTab] = useState("challenge");
  const [docs, setDocs] = useState(null);
  const [planCount, setPlanCount] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      supabase.from("content_docs").select("doc_id, daten"),
      supabase.from("training_plans").select("plan_id", { count:"exact", head:true }),
    ]).then(([d, p]) => {
      if (cancelled) return;
      const err = d.error || p.error;
      if (err) { setError(err.message); return; }
      setDocs(Object.fromEntries((d.data || []).map((r) => [r.doc_id, r.daten])));
      setPlanCount(p.count ?? 0);
    });
    return () => { cancelled = true; };
  }, []);

  if (error) {
    return <div style={{ ...meta, color:P.bad }}>{de ? "Fehler beim Laden: " : "Load error: "}{error}</div>;
  }
  if (!docs || planCount === null) {
    return <div style={meta}>{de ? "Lade Inhalte …" : "Loading content …"}</div>;
  }

  const mods      = docs.mental_module?.module ?? [];
  const regeln    = docs.regeln?.regeln ?? [];
  const bausteine = docs.textbausteine?.bausteine ?? [];
  const ton       = docs.ton_varianten?.texte ?? {};
  const tage      = docs.challenge_40_tage?.tage ?? [];

  const L = lang;
  const bausteinIds = new Set(bausteine.map((b) => b.baustein_id));
  const modIds      = new Set(mods.map((m) => m.modul_id));
  const defekteVerweise = [];
  regeln.forEach((r) => {
    (r.textbausteine ?? []).forEach((t) => { if (!bausteinIds.has(t)) defekteVerweise.push(`${r.regel_id} → ${t}`); });
    if (r.mental_modul && !modIds.has(r.mental_modul)) defekteVerweise.push(`${r.regel_id} → ${r.mental_modul}`);
  });
  const nichtGenutzt = bausteine
    .filter((b) => !regeln.some((r) => (r.textbausteine ?? []).includes(b.baustein_id)))
    .map((b) => b.baustein_id);

  const checks = [
    { name: de ? "Trainingspläne" : "Training plans", ist: planCount, soll: SOLL.plaene },
    { name: de ? "Mental-Module" : "Mental modules", ist: mods.length, soll: SOLL.module },
    { name: de ? "Regeln" : "Rules", ist: regeln.length, soll: SOLL.regeln },
    { name: de ? "Textbausteine" : "Text blocks", ist: bausteine.length, soll: SOLL.bausteine },
    { name: de ? "Ton-Texte" : "Tone texts", ist: Object.keys(ton).length, soll: SOLL.ton },
    { name: de ? "Challenge-Tage" : "Challenge days", ist: tage.length, soll: SOLL.challenge },
  ];
  const alleOk = checks.every((c) => c.ist === c.soll) && defekteVerweise.length === 0;

  return (
    <div>
      <div style={{ ...label, marginBottom:12 }}>
        {de ? "INHALTE — CONTENT-PAKET V4 (LIVE AUS SUPABASE)" : "CONTENT — PACKAGE V4 (LIVE FROM SUPABASE)"}
      </div>

      <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:16 }}>
        {TABS.map((t) => {
          const on = tab === t.id;
          return (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              padding:"7px 12px", borderRadius:4, cursor:"pointer", fontSize:12,
              fontFamily:"Inter, sans-serif", border:`1px solid ${on ? P.accent : P.border}`,
              background: on ? "rgba(255,255,255,0.14)" : "transparent", color: on ? P.accent : P.dim,
            }}>{de ? t.de : t.en}</button>
          );
        })}
      </div>

      {tab === "status" && (
        <div>
          <div style={{ ...card, borderColor: alleOk ? P.ok : P.bad }}>
            <div style={{ fontFamily:"var(--font-display)", fontSize:16, color: alleOk ? P.ok : P.bad, letterSpacing:"0.05em" }}>
              {alleOk
                ? (de ? "ALLES VORHANDEN" : "EVERYTHING PRESENT")
                : (de ? "UNVOLLSTÄNDIG – SIEHE UNTEN" : "INCOMPLETE – SEE BELOW")}
            </div>
          </div>

          {checks.map((c) => {
            const ok = c.ist === c.soll;
            return (
              <div key={c.name} style={{ ...card, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <span style={{ fontSize:14, color:P.text }}>{c.name}</span>
                <span style={{ fontSize:14, color: ok ? P.ok : P.bad, fontFamily:"var(--font-display)" }}>
                  {c.ist} / {c.soll} {ok ? "✓" : "✗"}
                </span>
              </div>
            );
          })}

          <div style={{ ...card, borderColor: defekteVerweise.length ? P.bad : P.border }}>
            <div style={label}>{de ? "QUERVERWEISE" : "CROSS-REFERENCES"}</div>
            <div style={{ ...meta, marginTop:6 }}>
              {defekteVerweise.length === 0
                ? (de ? "Alle Regeln verweisen auf existierende Textbausteine und Module."
                      : "All rules point to existing text blocks and modules.")
                : defekteVerweise.join(", ")}
            </div>
          </div>

          {nichtGenutzt.length > 0 && (
            <div style={card}>
              <div style={label}>{de ? "HINWEIS: NIRGENDS VERWENDET" : "NOTE: NOT USED ANYWHERE"}</div>
              <div style={{ ...meta, marginTop:6 }}>
                {nichtGenutzt.join(", ")} – {de
                  ? "kein Regel-Verweis. Entscheidung nötig: einbauen oder streichen."
                  : "no rule refers to it. Decision needed: add or remove."}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "module" && (
        <div>
          {[...mods].sort((a, b) => a.reihenfolge - b.reihenfolge).map((m) => (
            <Row key={m.modul_id}>
              <Details summary={`${m.reihenfolge}. ${tx(m.anzeige?.titel, L)}`}>
                <div style={meta}>{tx(m.anzeige?.untertitel, L)} · {tx(m.woerter, L)} {de ? "Wörter" : "words"} · {tx(m.lesezeit_min, L)} min · {de ? "Trigger" : "trigger"}: {m.freischalt_trigger}</div>
                <div style={pre}>{tx(m.text, L)}</div>
              </Details>
            </Row>
          ))}
        </div>
      )}

      {tab === "regeln" && (
        <div>
          {regeln.map((r) => (
            <Row key={r.regel_id}>
              <Details summary={`${r.regel_id} · ${tx(r.name, L)}`}>
                <div style={meta}>
                  {de ? "Priorität" : "Priority"} {r.prioritaet} · {tx(r.kategorie_anzeige, L) || r.kategorie} · {de ? "Auslöser" : "trigger"}: {r.ausloeser}
                </div>
                <div style={{ ...meta, marginTop:6 }}><span style={label}>{de ? "BEDINGUNG" : "CONDITION"}</span><br />{tx(r.bedingung_text, L)}</div>
                <div style={{ ...meta, marginTop:6 }}><span style={label}>{de ? "AKTION" : "ACTION"}</span><br />{tx(r.aktion_text, L)}</div>
                {r.begruendung_intern && <div style={{ ...meta, marginTop:6 }}><span style={label}>{de ? "BEGRÜNDUNG" : "RATIONALE"}</span><br />{tx(r.begruendung_intern, L)}</div>}
                {r.nachricht && <div style={{ ...meta, marginTop:6 }}><span style={label}>{de ? "NACHRICHT AN NUTZER" : "MESSAGE TO USER"}</span><br />{tx(r.nachricht.standard, L)}</div>}
                <div style={{ ...meta, marginTop:6 }}>
                  {de ? "Textbausteine" : "Text blocks"}: {(r.textbausteine ?? []).join(", ") || "–"} · {de ? "Modul" : "module"}: {r.mental_modul ?? "–"}
                </div>
              </Details>
            </Row>
          ))}
        </div>
      )}

      {tab === "bausteine" && (
        <div>
          {bausteine.map((b) => (
            <Row key={b.baustein_id}>
              <Details summary={`${b.baustein_id} · ${b.anlass_intern}`}>
                <div style={meta}>{tx(b.kategorie_anzeige, L) || b.kategorie}</div>
                <div style={{ ...pre, marginTop:6 }}><span style={label}>STANDARD</span>{"\n"}{tx(b.standard, L)}</div>
                <div style={{ ...pre, marginTop:6 }}><span style={label}>KNALLHART</span>{"\n"}{tx(b.knallhart, L)}</div>
              </Details>
            </Row>
          ))}
        </div>
      )}

      {tab === "ton" && (
        <div>
          {Object.entries(ton).map(([key, v]) => (
            <Row key={key}>
              <div style={label}>{key}</div>
              <div style={{ ...meta, color:P.text }}>Standard: {tx(v.standard, L)}</div>
              <div style={{ ...meta, color:P.text }}>Knallhart: {tx(v.knallhart, L)}</div>
            </Row>
          ))}
        </div>
      )}

      {tab === "challenge" && (
        <div>
          {[1, 2, 3, 4, 5, 6].map((woche) => {
            const wt = tage.filter((t) => t.woche === woche);
            if (!wt.length) return null;
            return (
              <div key={woche} style={{ marginBottom:14 }}>
                <div style={{ ...label, marginBottom:6 }}>{de ? `WOCHE ${woche}` : `WEEK ${woche}`}</div>
                {wt.map((t) => (
                  <Row key={t.tag}>
                    <Details summary={`${de ? "Tag" : "Day"} ${t.tag} · ${tx(t.anzeige_typ, L) || t.typ}${t.meilenstein ? " · ★" : ""}`}>
                      <div style={{ ...meta, color:P.text }}>{tx(t.mental_aufgabe?.text, L)}</div>
                      <div style={{ ...meta, marginTop:4 }}>{t.mental_aufgabe?.kategorie}</div>
                      {t.meilenstein && (
                        <div style={{ ...meta, marginTop:6, color:P.accent }}>
                          Standard: {tx(t.meilenstein.standard, L)}<br />Knallhart: {tx(t.meilenstein.knallhart, L)}
                        </div>
                      )}
                    </Details>
                  </Row>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
