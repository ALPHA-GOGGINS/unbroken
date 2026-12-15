import { useNavigate } from "react-router-dom";
import { TIERS, featuresForTier } from "../tiers";

function Check() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M2.5 7.2 5.6 10.3 11.5 3.7" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TierCard({ tier, lang, highlight, onWaitlist }) {
  const de = lang === "de";
  const features = featuresForTier(tier.level);
  const inherited = tier.level > 1;

  return (
    <article className={`tier${highlight ? " is-featured" : ""}`}>
      <div className="tier-top">
        <span className="tier-level">TIER {tier.level}</span>
        <span className="tier-badge">{de ? "COMING SOON" : "COMING SOON"}</span>
      </div>
      <div className="tier-name">{tier.name}</div>
      <div className="tier-price">
        <strong>{de ? tier.price : tier.priceEn}</strong>
        <span>{tier.period[lang]}</span>
      </div>

      <div className="tier-divider" />

      {inherited && (
        <div className="tier-inherit">
          {de ? `Alles aus Tier ${tier.level - 1}` : `Everything in Tier ${tier.level - 1}`}
        </div>
      )}

      <ul className="tier-features">
        {features.map((f) => (
          <li key={f.id}>
            <Check />
            <span>{f[lang]}</span>
          </li>
        ))}
      </ul>

      <button className={`btn btn-block ${highlight ? "btn-primary" : "btn-outline"}`} onClick={onWaitlist}>
        {de ? "AUF DIE WARTELISTE" : "JOIN THE WAITLIST"}
      </button>
    </article>
  );
}

export default function PagePricing({ lang }) {
  const de = lang === "de";
  const navigate = useNavigate();
  const goWaitlist = () => navigate(de ? "/warteliste" : "/waitlist");

  return (
    <div>
      <div className="page-head">
        <h1 className="t-h1">{de ? "DEIN LEVEL." : "YOUR LEVEL."}</h1>
        <p className="t-lead">
          {de
            ? "Drei Stufen, ein Ziel: dranbleiben. Alle Stufen sind aktuell noch nicht buchbar – trag dich auf die Warteliste ein und du bekommst als Erster Zugang, sobald es losgeht."
            : "Three tiers, one goal: staying consistent. None of these are bookable yet — join the waitlist and be first in line the moment it launches."}
        </p>
        <div className="rule" />
      </div>

      <div className="pricing-grid">
        {TIERS.map((tier) => (
          <TierCard
            key={tier.key}
            tier={tier}
            lang={lang}
            highlight={tier.level === 2}
            onWaitlist={goWaitlist}
          />
        ))}
      </div>

      <p className="pricing-note">
        {de
          ? "Preise und Funktionsumfang können sich bis zum Launch noch ändern."
          : "Prices and features may still change before launch."}
      </p>
    </div>
  );
}
