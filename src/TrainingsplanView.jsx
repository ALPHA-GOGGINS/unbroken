import { useState, useEffect } from "react";
import { supabase } from "./supabase";
import { tx } from "./tx";

const P = { text:"#F4F2EE", dim:"#8F8D88", accent:"#F4F2EE", panel:"#161616", border:"#2A2A2A", bg:"#111111" };

const EQUIPMENT_OPTIONS = [
  { id: "gym", de: "Gym", en: "Gym" },
  { id: "homegym", de: "Home-Gym", en: "Home Gym" },
  { id: "bodyweight", de: "Körpergewicht", en: "Bodyweight" },
];
const LEVEL_OPTIONS = [
  { id: "anfaenger", de: "Anfänger", en: "Beginner" },
  { id: "fortgeschritten", de: "Fortgeschritten", en: "Advanced" },
];
const TAGE_OPTIONS = [3, 4, 5, 6, 7];

function Segmented({ options, value, onChange, getLabel }) {
  return (
    <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
      {options.map((opt) => {
        const id = typeof opt === "object" ? opt.id : opt;
        const active = value === id;
        return (
          <button key={id} onClick={() => onChange(id)} style={{
            padding:"7px 13px", borderRadius:4, fontSize:12, fontWeight:600,
            fontFamily:"Inter, sans-serif", cursor:"pointer",
            background: active ? P.accent : "transparent",
            color: active ? "#0A0A0A" : P.dim,
            border:`1px solid ${active ? P.accent : P.border}`,
          }}>
            {getLabel(opt)}
          </button>
        );
      })}
    </div>
  );
}

function ExerciseRow({ ex, lang }) {
  const de = lang === "de";
  const a = ex.anzeige || {};
  return (
    <div style={{
      display:"flex", justifyContent:"space-between", gap:12, flexWrap:"wrap",
      padding:"12px 0", borderBottom:`1px solid ${P.border}`,
    }}>
      <div style={{ flex:"1 1 240px" }}>
        <div style={{ fontSize:14, color:P.text, fontWeight:600, marginBottom:2 }}>
          {tx(a.uebung, lang)}
        </div>
        <div style={{ fontSize:11, color:P.dim }}>
          {tx(a.muskeln, lang)}
          {a.stufe && <span style={{ color:P.accent }}> · {tx(a.stufe, lang)}</span>}
        </div>
        {ex.hinweis && (
          <div style={{ fontSize:11, color:P.dim, opacity:0.75, marginTop:4, maxWidth:420 }}>
            {tx(ex.hinweis, lang)}
          </div>
        )}
        {ex.technik && (
          <div style={{ fontSize:11, color:P.accent, marginTop:4 }}>{tx(ex.technik, lang)}</div>
        )}
      </div>
      <div style={{ display:"flex", gap:16, alignItems:"center", flexShrink:0 }}>
        <div style={{ textAlign:"center", minWidth:80 }}>
          <div style={{ fontSize:15, color:P.text, fontWeight:700 }}>{tx(a.saetze_wdh, lang)}</div>
          <div style={{ fontSize:9, color:P.dim, letterSpacing:"0.06em" }}>{de ? "SÄTZE × WDH" : "SETS × REPS"}</div>
        </div>
        <div style={{ textAlign:"center", minWidth:64 }}>
          <div style={{ fontSize:13, color:P.dim }}>{tx(ex.pause?.anzeige, lang)}</div>
          <div style={{ fontSize:9, color:P.dim, letterSpacing:"0.06em" }}>{de ? "PAUSE" : "REST"}</div>
        </div>
      </div>
    </div>
  );
}

function TrainingstagCard({ tag, lang }) {
  const de = lang === "de";
  return (
    <div style={{ background:P.panel, border:`1px solid ${P.border}`, borderRadius:6, padding:20 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", marginBottom:8, flexWrap:"wrap", gap:8 }}>
        <div style={{ fontFamily:"var(--font-display)", fontWeight:700, fontSize:17, color:P.text }}>
          {tx(tag.anzeige, lang)}
        </div>
        {tag.dauer_min_geschaetzt && (
          <div style={{ fontSize:11, color:P.dim }}>
            ~{tag.dauer_min_geschaetzt} {de ? "Min." : "min"}
          </div>
        )}
      </div>
      <div>
        {tag.uebungen.map((ex) => <ExerciseRow key={ex.nr} ex={ex} lang={lang} />)}
      </div>
    </div>
  );
}

export default function TrainingsplanView({ lang, profile }) {
  const de = lang === "de";
  const EQUIPMENT_FROM_PROFILE = { gym: "gym", home_gym: "homegym", bodyweight: "bodyweight" };
  const [equipment, setEquipment] = useState(EQUIPMENT_FROM_PROFILE[profile?.equipment] || "gym");
  const [level, setLevel] = useState(
    profile?.training_level === "beginner" ? "anfaenger" : "fortgeschritten"
  );
  const [tage, setTage] = useState(profile?.days_per_week || 3);
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [disclaimer, setDisclaimer] = useState(null);

  useEffect(() => {
    supabase.from("content_docs").select("daten").eq("doc_id", "ui_labels").maybeSingle()
      .then(({ data }) => setDisclaimer(data?.daten?.disclaimer?.lang ?? null));
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    supabase
      .from("training_plans")
      .select("daten")
      .eq("equipment", equipment)
      .eq("level", level)
      .eq("tage", tage)
      .maybeSingle()
      .then(({ data, error: err }) => {
        if (cancelled) return;
        if (err || !data) {
          setPlan(null);
          setError(de ? "Für diese Kombination gibt es noch keinen Plan." : "No plan exists for this combination yet.");
        } else {
          setPlan(data.daten);
        }
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [equipment, level, tage, de]);

  return (
    <div>
      <div style={{
        display:"flex", flexDirection:"column", gap:12, marginBottom:24,
        background:"rgba(0,0,0,0.15)", border:`1px solid ${P.border}`, borderRadius:6, padding:16,
      }}>
        <div>
          <div style={{ fontSize:10, color:P.dim, letterSpacing:"0.1em", marginBottom:6 }}>EQUIPMENT</div>
          <Segmented options={EQUIPMENT_OPTIONS} value={equipment} onChange={setEquipment} getLabel={(o) => de ? o.de : o.en} />
        </div>
        <div>
          <div style={{ fontSize:10, color:P.dim, letterSpacing:"0.1em", marginBottom:6 }}>LEVEL</div>
          <Segmented options={LEVEL_OPTIONS} value={level} onChange={setLevel} getLabel={(o) => de ? o.de : o.en} />
        </div>
        <div>
          <div style={{ fontSize:10, color:P.dim, letterSpacing:"0.1em", marginBottom:6 }}>
            {de ? "TAGE PRO WOCHE" : "DAYS PER WEEK"}
          </div>
          <Segmented options={TAGE_OPTIONS} value={tage} onChange={setTage} getLabel={(o) => o} />
        </div>
      </div>

      {loading && (
        <div style={{ fontSize:13, color:P.dim, padding:20 }}>{de ? "Lädt…" : "Loading…"}</div>
      )}

      {error && !loading && (
        <div style={{ fontSize:13, color:"#E05252", padding:20 }}>{error}</div>
      )}

      {plan && !loading && !error && (
        <div>
          <div style={{ marginBottom:20 }}>
            <div style={{ fontFamily:"var(--font-display)", fontWeight:700, fontSize:21, color:P.text, marginBottom:4 }}>
              {tx(plan.anzeige?.split, lang)}
            </div>
            <div style={{ fontSize:12, color:P.dim, lineHeight:1.6, maxWidth:640 }}>
              {tx(plan.anzeige?.begruendung, lang)}
            </div>
            <div style={{ display:"flex", gap:16, marginTop:12, flexWrap:"wrap" }}>
              <div style={{ fontSize:11, color:P.accent }}>
                {de ? `${plan.block.wochen}-Wochen-Block` : `${plan.block.wochen}-week block`}
              </div>
              <div style={{ fontSize:11, color:P.dim }}>
                {de ? `Entlastungswoche: Woche ${plan.block.deload_woche}` : `Deload: week ${plan.block.deload_woche}`}
              </div>
            </div>
          </div>

          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(110px, 1fr))", gap:6, marginBottom:20 }}>
            {plan.wochenmuster.map((w) => (
              <div key={w.position} style={{
                border:`1px ${w.typ === "ruhe" ? "dashed" : "solid"} ${P.border}`, borderRadius:4, padding:"10px 12px",
              }}>
                <div style={{ fontSize:10, color:P.dim, letterSpacing:"0.08em" }}>{de ? `TAG ${w.position}` : `DAY ${w.position}`}</div>
                <div style={{ fontSize:13, color: w.typ === "ruhe" ? P.dim : P.text, fontWeight: w.typ === "ruhe" ? 400 : 600, marginTop:2 }}>
                  {tx(w.anzeige, lang)}
                </div>
              </div>
            ))}
          </div>

          <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
            {plan.wochenmuster
              .filter((w) => w.vorlage && plan.trainingstage[w.vorlage])
              .filter((w, i, arr) => arr.findIndex((x) => x.vorlage === w.vorlage) === i)
              .map((w) => (
                <TrainingstagCard key={w.vorlage} tag={plan.trainingstage[w.vorlage]} lang={lang} />
              ))}
          </div>

          {disclaimer && (
            <p style={{ fontSize:11, color:P.dim, lineHeight:1.6, marginTop:18, maxWidth:640 }}>
              {tx(disclaimer, lang)}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
