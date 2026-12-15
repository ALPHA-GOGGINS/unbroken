import { useState } from "react";
import { supabase } from "./supabase";

const STEPS = {
  de: [
    {
      key: "training_level",
      question: "Wie würdest du dein aktuelles Trainingsniveau einschätzen?",
      options: [
        { id: "beginner",     label: "Anfänger",       sub: "Weniger als 6 Monate konsequentes Training" },
        { id: "intermediate", label: "Fortgeschritten", sub: "6 Monate bis 2 Jahre" },
        { id: "experienced",  label: "Erfahren",        sub: "2+ Jahre, ich weiß was ich tue" },
      ],
    },
    {
      key: "equipment",
      question: "Wo trainierst du?",
      options: [
        { id: "gym",        label: "Fitnessstudio",    sub: "Langhantel, Maschinen, volles Equipment" },
        { id: "home_gym",   label: "Heimstudio",       sub: "Eigene Geräte, von Bank und Hanteln bis voll ausgestattet" },
        { id: "bodyweight", label: "Nur Körpergewicht", sub: "Kein Equipment nötig" },
      ],
    },
    {
      key: "days_per_week",
      question: "Wie viele Tage pro Woche kannst du trainieren?",
      options: [
        { id: "3", label: "3 Tage" },
        { id: "4", label: "4 Tage" },
        { id: "5", label: "5 Tage" },
        { id: "6", label: "6 Tage" },
      ],
    },
    {
      key: "goal",
      question: "Was ist dein Hauptziel?",
      options: [
        { id: "strength",        label: "Kraft",             sub: "So stark wie möglich werden" },
        { id: "endurance",       label: "Ausdauer",          sub: "Kardiokapazität aufbauen" },
        { id: "body_comp",       label: "Körperkomposition", sub: "Muskelaufbau, Fettabbau" },
        { id: "mental_toughness",label: "Mentale Stärke",    sub: "Disziplin über alles" },
      ],
    },
  ],
  en: [
    {
      key: "training_level",
      question: "What's your current training level?",
      options: [
        { id: "beginner",     label: "Beginner",      sub: "Less than 6 months consistent training" },
        { id: "intermediate", label: "Intermediate",  sub: "6 months to 2 years" },
        { id: "experienced",  label: "Experienced",   sub: "2+ years, know what I'm doing" },
      ],
    },
    {
      key: "equipment",
      question: "Where do you train?",
      options: [
        { id: "gym",        label: "Full Gym",       sub: "Barbells, machines, full equipment" },
        { id: "home_gym",   label: "Home Gym",       sub: "Your own gear, from a bench and dumbbells to fully equipped" },
        { id: "bodyweight", label: "Bodyweight only", sub: "No equipment needed" },
      ],
    },
    {
      key: "days_per_week",
      question: "How many days per week can you train?",
      options: [
        { id: "3", label: "3 days" },
        { id: "4", label: "4 days" },
        { id: "5", label: "5 days" },
        { id: "6", label: "6 days" },
      ],
    },
    {
      key: "goal",
      question: "What's your primary goal?",
      options: [
        { id: "strength",        label: "Strength",         sub: "Get as strong as possible" },
        { id: "endurance",       label: "Endurance",        sub: "Build cardiovascular capacity" },
        { id: "body_comp",       label: "Body composition", sub: "Build muscle, lose fat" },
        { id: "mental_toughness",label: "Mental toughness", sub: "Discipline over everything" },
      ],
    },
  ],
};

function OptionButton({ label, sub, selected, onClick }) {
  return (
    <button type="button" onClick={onClick} className={`option${selected ? " is-on" : ""}`} aria-pressed={selected}>
      <span className="option-dot" />
      <span>
        <span className="option-title">{label}</span>
        {sub && <span className="option-sub">{sub}</span>}
      </span>
    </button>
  );
}

export default function Onboarding({ user, onDone }) {
  const [lang, setLang] = useState("de");
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [saving, setSaving] = useState(false);

  const steps = STEPS[lang];
  const current = steps[step];
  const selected = answers[current.key];

  const next = () => {
    if (step < steps.length - 1) setStep(s => s + 1);
    else finish();
  };

  const finish = async () => {
    setSaving(true);
    await supabase.from("profiles").upsert({
      id: user.id,
      training_level: answers.training_level,
      equipment: answers.equipment,
      days_per_week: parseInt(answers.days_per_week),
      goal: answers.goal,
      tone: "standard",
    });
    setSaving(false);
    onDone();
  };

  return (
    <div className="ub-fullscreen">
      <div className="onb">
        <div className="onb-top">
          <div className="ub-logo">
            UNBROKEN
          </div>
          <div className="onb-lang">
            {["de", "en"].map(l => (
              <button key={l} onClick={() => setLang(l)} className={lang === l ? "is-on" : ""}>{l.toUpperCase()}</button>
            ))}
          </div>
        </div>

        <div className="onb-step">
          {lang === "de" ? `Schritt ${step + 1} von ${steps.length} – Lass uns dein Profil erstellen.` : `Step ${step + 1} of ${steps.length} — Let's build your profile.`}
        </div>

        <div className="progress">
          {steps.map((_, i) => (
            <span key={i} className={i <= step ? "is-on" : ""} />
          ))}
        </div>

        <div className="panel survey-card">
          <h1 className="survey-q step-anim" key={`q${step}${lang}`}>
            {current.question}
          </h1>
          <div className="option-list step-anim" key={`o${step}${lang}`}>
            {current.options.map(opt => (
              <OptionButton
                key={opt.id} label={opt.label} sub={opt.sub}
                selected={selected === opt.id}
                onClick={() => setAnswers(a => ({ ...a, [current.key]: opt.id }))}
              />
            ))}
          </div>

          <div className="survey-nav">
            <button
              className="btn btn-ghost"
              onClick={() => setStep(s => Math.max(0, s - 1))}
              disabled={step === 0}
            >
              {lang === "de" ? "Zurück" : "Back"}
            </button>
            <button
              className="btn btn-primary"
              onClick={next}
              disabled={!selected || saving}
            >
              {saving ? "…" : step < steps.length - 1 ? (lang === "de" ? "Weiter" : "Next") : (lang === "de" ? "Los geht's" : "Let's go")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
