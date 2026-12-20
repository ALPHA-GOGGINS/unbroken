// Konto in "Mein Bereich": Profilbild, Name, Motto, Rang mit Punkten, Abzeichen-Vitrine und Kontoeinstellungen.
// Rang und Abzeichen werden aus Training, Flamme und Kopf berechnet (src/engine/rang.js).
// Name, Motto und Bild liegen in user_progress.konto (sql/13_konto.sql), lokal gespiegelt in ub_konto.
import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "./supabase";
import { Icon, FlameIcon } from "./Icons";
import { Sheet } from "./PlanBuilder";
import { RankEmblem, Medal, Avatar } from "./Rang";
import { RAENGE, PUNKTE } from "./engine/rang.js";
import { tierName } from "./tiers";

const T = {
  de: {
    back: "Mein Bereich",
    kicker: "KONTO",
    since: (d) => `Dabei seit ${d}`,
    noName: "Ohne Namen",
    noMotto: "Noch kein Motto. Schreib eins, das du jeden Tag lesen musst.",
    edit: "Profil bearbeiten",
    tier: "Stufe",
    rank: "Rang",
    pts: "Punkte",
    toNext: (n, r) => `Noch ${n} bis ${r}`,
    maxRank: "Höchster Rang. Halt ihn.",
    stats: [["einheiten", "Einheiten"], ["flammeRekord", "Flammen-Rekord"], ["serie", "Längste Serie"], ["rekorde", "Rekorde"]],
    days: (n) => (n === 1 ? "Tag" : "Tage"),
    ladder: "RANGLEITER",
    ladderSub: "Acht Ränge. Kein Rang wird geschenkt, jeder Punkt kommt aus dem, was du tust.",
    reached: "Erreicht",
    current: "Dein Rang",
    from: (n) => `ab ${n}`,
    howTitle: "SO SAMMELST DU PUNKTE",
    sources: {
      einheit: "Einheit abgeschlossen",
      perfekte_woche: "Perfekte Woche",
      rekord: "Neuer Rekord",
      flammentag: "Flammentag",
      modul: "Mental-Modul gelesen",
      kopf: "Kopf-Aufgabe erledigt",
    },
    each: (n) => `je ${n}`,
    total: "Gesamt",
    badges: "ABZEICHEN",
    badgeCount: (a, b) => `${a} von ${b}`,
    badgeTap: "Tipp ein Abzeichen an.",
    earnedOn: (d) => `Verdient am ${d}`,
    progressTo: (a, b) => `${a} von ${b}`,
    b: {
      erste_einheit: "Erste Einheit",
      einheiten: (n) => `${n} Einheiten`,
      serie: (n) => (n === 40 ? "40 Days Unbroken" : `${n} Tage am Stück`),
      perfekte_woche: "Perfekte Woche",
      perfekte_wochen_4: "4 perfekte Wochen",
      erster_rekord: "Erster Rekord",
      rekorde_10: "10 Rekorde",
      saetze: (n) => `${n.toLocaleString("de-DE")} Sätze`,
      volumen: (n) => `${n / 1000} Tonnen`,
      flamme: (n) => `Flamme ${n}`,
      modul_1: "Erstes Modul",
      modul_alle: "Alle Module",
      kopf_10: "10 Kopf-Aufgaben",
    },
    bHow: {
      erste_einheit: "Schließ deine erste Einheit ab.",
      einheiten: (n) => `Schließ ${n} Einheiten ab.`,
      serie: (n) => `${n} Tage am Stück ohne verpassten Trainingstag. Ruhetage zählen mit.`,
      perfekte_woche: "Jede geplante Einheit einer Woche erledigt.",
      perfekte_wochen_4: "Vier Wochen, in denen jede geplante Einheit erledigt ist.",
      erster_rekord: "Schlag einen deiner bisherigen Werte.",
      rekorde_10: "Zehn Mal einen eigenen Wert geschlagen.",
      saetze: (n) => `${n.toLocaleString("de-DE")} erledigte Arbeitssätze.`,
      volumen: (n) => `${(n / 1000).toLocaleString("de-DE")} Tonnen bewegt (kg × Wiederholungen).`,
      flamme: (n) => `Die Flamme ${n} Tage am Stück brennen lassen.`,
      modul_1: "Lies dein erstes Mental-Modul.",
      modul_alle: "Lies jedes Mental-Modul.",
      kopf_10: "Zehn Tagesaufgaben für den Kopf abgehakt.",
    },
    account: "KONTO",
    photo: "Profilbild",
    photoUp: "Foto wählen",
    photoNew: "Foto ändern",
    photoDel: "Entfernen",
    photoHint: "Wird quadratisch zugeschnitten und klein gespeichert.",
    photoErr: "Dieses Bild lässt sich nicht lesen. Nimm ein JPG oder PNG.",
    name: "Name",
    namePh: "Wie sollen wir dich nennen?",
    motto: "Motto",
    mottoPh: "Ein Satz, der dich antreibt",
    mail: "E-Mail",
    lang: "Sprache",
    langHint: "Gilt für App und Mails.",
    mailWeekly: "Wöchentliche Mail am Montag",
    mailHint: "Neue Module, dein Vorschlag und ein kurzer Wochenrückblick.",
    mailTier: "Ab Operator verfügbar.",
    startDate: (d) => `Startdatum: ${d}`,
    startHint: "Ab hier zählen Tag, Woche und Mental-Module.",
    restart: "Heute neu starten",
    restartYes: "Ja, ab heute",
    signOut: "Abmelden",
    save: "Speichern",
    cancel: "Abbrechen",
    close: "Schließen",
    soon: "Später hier: Ranglisten und exklusive Challenge-Abzeichen.",
    months: ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sep.", "Okt.", "Nov.", "Dez."],
  },
  en: {
    back: "My Area",
    kicker: "ACCOUNT",
    since: (d) => `Member since ${d}`,
    noName: "No name",
    noMotto: "No motto yet. Write one you have to read every day.",
    edit: "Edit profile",
    tier: "Tier",
    rank: "Rank",
    pts: "Points",
    toNext: (n, r) => `${n} to ${r}`,
    maxRank: "Highest rank. Hold it.",
    stats: [["einheiten", "Sessions"], ["flammeRekord", "Flame record"], ["serie", "Longest streak"], ["rekorde", "Records"]],
    days: (n) => (n === 1 ? "day" : "days"),
    ladder: "RANK LADDER",
    ladderSub: "Eight ranks. None are handed out. Every point comes from what you do.",
    reached: "Reached",
    current: "Your rank",
    from: (n) => `from ${n}`,
    howTitle: "HOW YOU EARN POINTS",
    sources: {
      einheit: "Session finished",
      perfekte_woche: "Perfect week",
      rekord: "New record",
      flammentag: "Flame day",
      modul: "Mental module read",
      kopf: "Mind task done",
    },
    each: (n) => `${n} each`,
    total: "Total",
    badges: "BADGES",
    badgeCount: (a, b) => `${a} of ${b}`,
    badgeTap: "Tap a badge.",
    earnedOn: (d) => `Earned on ${d}`,
    progressTo: (a, b) => `${a} of ${b}`,
    b: {
      erste_einheit: "First session",
      einheiten: (n) => `${n} sessions`,
      serie: (n) => (n === 40 ? "40 Days Unbroken" : `${n} days in a row`),
      perfekte_woche: "Perfect week",
      perfekte_wochen_4: "4 perfect weeks",
      erster_rekord: "First record",
      rekorde_10: "10 records",
      saetze: (n) => `${n.toLocaleString("en-GB")} sets`,
      volumen: (n) => `${n / 1000} tonnes`,
      flamme: (n) => `Flame ${n}`,
      modul_1: "First module",
      modul_alle: "All modules",
      kopf_10: "10 mind tasks",
    },
    bHow: {
      erste_einheit: "Finish your first session.",
      einheiten: (n) => `Finish ${n} sessions.`,
      serie: (n) => `${n} days in a row without a missed training day. Rest days count.`,
      perfekte_woche: "Every planned session of a week done.",
      perfekte_wochen_4: "Four weeks with every planned session done.",
      erster_rekord: "Beat one of your previous numbers.",
      rekorde_10: "Beat your own numbers ten times.",
      saetze: (n) => `${n.toLocaleString("en-GB")} working sets done.`,
      volumen: (n) => `${(n / 1000).toLocaleString("en-GB")} tonnes moved (kg × reps).`,
      flamme: (n) => `Keep the flame burning ${n} days in a row.`,
      modul_1: "Read your first mental module.",
      modul_alle: "Read every mental module.",
      kopf_10: "Tick off ten daily mind tasks.",
    },
    account: "ACCOUNT",
    photo: "Profile photo",
    photoUp: "Choose photo",
    photoNew: "Change photo",
    photoDel: "Remove",
    photoHint: "Cropped square and stored small.",
    photoErr: "This image can't be read. Use a JPG or PNG.",
    name: "Name",
    namePh: "What should we call you?",
    motto: "Motto",
    mottoPh: "One line that drives you",
    mail: "Email",
    lang: "Language",
    langHint: "Applies to the app and emails.",
    mailWeekly: "Weekly email on Monday",
    mailHint: "New modules, your suggestion and a short weekly review.",
    mailTier: "Available from Operator.",
    startDate: (d) => `Start date: ${d}`,
    startHint: "Day, week and mental modules count from here.",
    restart: "Restart today",
    restartYes: "Yes, from today",
    signOut: "Sign out",
    save: "Save",
    cancel: "Cancel",
    close: "Close",
    soon: "Coming here later: leaderboards and exclusive challenge badges.",
    months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  },
};

const fmt = (n, l) => Math.round(n).toLocaleString(l === "de" ? "de-DE" : "en-GB");
const dateLong = (iso, l) => new Date(iso + "T00:00:00").toLocaleDateString(l === "de" ? "de-DE" : "en-GB", { day: "numeric", month: "long", year: "numeric" });
const monthYear = (iso, t) => { const [y, m] = iso.split("-").map(Number); return `${t.months[m - 1]} ${y}`; };
const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Zahl hochzählen, sobald das Konto erscheint
function useCountUp(to, ms = 1200) {
  const [v, setV] = useState(() => (reduced() ? to : 0));
  useEffect(() => {
    if (reduced()) return undefined;
    let raf = 0;
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / ms);
      setV(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return reduced() ? to : v;
}

function Count({ to, l }) {
  return <>{fmt(useCountUp(to), l)}</>;
}

function badgeLabel(a, t) {
  if (typeof t.b[a.id] === "string") return t.b[a.id];
  const g = a.id.split("_")[0];
  return t.b[g] ? t.b[g](a.ziel) : a.id;
}
function badgeHow(a, t) {
  if (typeof t.bHow[a.id] === "string") return t.bHow[a.id];
  const g = a.id.split("_")[0];
  return t.bHow[g] ? t.bHow[g](a.ziel) : "";
}

// Bild aus einer Datei quadratisch zuschneiden und als kleines JPEG zurückgeben
function cropImage(file, size = 320) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const s = Math.min(img.naturalWidth, img.naturalHeight);
      const cv = document.createElement("canvas");
      cv.width = size; cv.height = size;
      const ctx = cv.getContext("2d");
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(cv.toDataURL("image/jpeg", 0.86));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bild")); };
    img.src = url;
  });
}

function EditSheet({ t, daten, acc, onSave, onClose }) {
  const [name, setName] = useState(daten.name || "");
  const [motto, setMotto] = useState(daten.motto || "");
  const [bild, setBild] = useState(daten.bild || null);
  const [err, setErr] = useState("");
  const fileRef = useRef(null);
  const pick = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try { setBild(await cropImage(f)); setErr(""); } catch { setErr(t.photoErr); }
  };
  return (
    <Sheet label={t.edit} closeLabel={t.close} onClose={onClose}>
      <div className="kt-edit">
        <div className="kt-edit-photo">
          <Avatar name={name} bild={bild} idx={acc.idx} anteil={acc.anteil} size={96} />
          <div>
            <div className="mb-label">{t.photo}</div>
            <div className="kt-edit-btns">
              <button type="button" className="btn btn-outline btn-sm" onClick={() => fileRef.current?.click()}>
                <Icon name="kamera" size={15} /> {bild ? t.photoNew : t.photoUp}
              </button>
              {bild && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setBild(null)}>{t.photoDel}</button>}
            </div>
            <p className="mb-dim mb-small">{err || t.photoHint}</p>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={pick} />
          </div>
        </div>
        <label className="kt-field">
          <span className="mb-label">{t.name}</span>
          <input value={name} maxLength={32} placeholder={t.namePh} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="kt-field">
          <span className="mb-label">{t.motto}</span>
          <input value={motto} maxLength={70} placeholder={t.mottoPh} onChange={(e) => setMotto(e.target.value)} />
          <small>{motto.length}/70</small>
        </label>
        <div className="kt-edit-foot">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>{t.cancel}</button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => { onSave({ name: name.trim(), motto: motto.trim(), bild }); onClose(); }}>{t.save}</button>
        </div>
      </div>
    </Sheet>
  );
}

export default function Konto({ lang, acc, daten, email, tier, start, today, onSave, onBack, onLang, mail, onMail, onRestart, admin }) {
  const l = lang === "de" ? "de" : "en";
  const t = T[l];
  const [editing, setEditing] = useState(false);
  const [sel, setSel] = useState(null);
  const [askRestart, setAskRestart] = useState(false);
  const fromMail = email ? email.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "";
  const name = daten.name || fromMail || t.noName;
  const earned = acc.abzeichen.filter((a) => a.erreicht).length;
  const pctLabel = Math.round(acc.anteil * 100);
  const selBadge = sel ? acc.abzeichen.find((a) => a.id === sel) : null;
  // Abzeichen: verdiente zuerst (neueste vorn), dann nach Nähe zum Ziel
  const badges = useMemo(() => [...acc.abzeichen].sort((a, b) =>
    a.erreicht !== b.erreicht ? (a.erreicht ? -1 : 1) : a.erreicht ? (a.datum < b.datum ? 1 : -1) : b.anteil - a.anteil), [acc.abzeichen]);
  const ladderRef = useRef(null);
  // Rangleiter auf dem Handy zum aktuellen Rang scrollen
  useEffect(() => {
    const el = ladderRef.current?.querySelector(".is-current");
    if (el && ladderRef.current.scrollWidth > ladderRef.current.clientWidth) {
      ladderRef.current.scrollLeft = el.offsetLeft - ladderRef.current.clientWidth / 2 + el.clientWidth / 2;
    }
  }, []);

  return (
    <div className="kt" style={{ "--ra": acc.rang.farbe[0], "--rb": acc.rang.farbe[1] }}>
      <button type="button" className="kt-back" onClick={onBack}><Icon name="zurueck" size={15} /> {t.back}</button>

      {/* Ausweis */}
      <section className="kt-hero" style={{ "--i": 0 }}>
        <div className="kt-hero-bg" aria-hidden="true"><i /><i /><span className="kt-hero-grain" /></div>
        <div className="kt-hero-main">
          <button type="button" className="kt-avatar-btn" onClick={() => setEditing(true)} aria-label={t.edit}>
            <Avatar name={name} bild={daten.bild} idx={acc.idx} anteil={acc.anteil} size={132} />
            <span className="kt-avatar-cam"><Icon name="kamera" size={15} /></span>
          </button>
          <div className="kt-id">
            <div className="kt-kicker"><span className="kt-dot" />{t.kicker} · {t.since(monthYear(start, t))}</div>
            <h1 className="kt-name">{name}</h1>
            <p className={`kt-motto${daten.motto ? "" : " is-empty"}`}>{daten.motto ? (l === "de" ? `„${daten.motto}“` : `“${daten.motto}”`) : t.noMotto}</p>
            <div className="kt-tags">
              <span className="kt-tag is-rank"><RankEmblem idx={acc.idx} size={22} />{acc.rang.name[l]}</span>
              {tierName(tier) && <span className="kt-tag"><Icon name="schild" size={14} />{t.tier} {tierName(tier)}</span>}
              <button type="button" className="kt-tag is-btn" onClick={() => setEditing(true)}><Icon name="stift" size={14} />{t.edit}</button>
            </div>
          </div>
        </div>
        <div className="kt-xp">
          <div className="kt-xp-row">
            <span className="kt-xp-num"><b><Count to={acc.punkte} l={l} /></b> {t.pts}</span>
            <span className="kt-xp-next">{acc.naechster ? <>{t.toNext(fmt(acc.fehlen, l), acc.naechster.name[l])}<RankEmblem idx={acc.idx + 1} size={18} locked /></> : t.maxRank}</span>
          </div>
          <div className="kt-xp-bar" role="progressbar" aria-valuenow={pctLabel} aria-valuemin={0} aria-valuemax={100}><span style={{ "--w": acc.anteil }} /></div>
        </div>
      </section>

      {/* Kennzahlen */}
      <section className="kt-stats">
        {t.stats.map(([k, label], i) => (
          <div key={k} className="kt-stat" style={{ "--i": i + 1 }}>
            <span className="kt-stat-ic">{k === "flammeRekord" ? <FlameIcon an stufe={3} size={16} /> : <Icon name={{ einheiten: "hantel", serie: "ziel", rekorde: "pokal" }[k]} size={16} />}</span>
            <b><Count to={acc.zahlen[k] || 0} l={l} />{(k === "flammeRekord" || k === "serie") && <small> {t.days(acc.zahlen[k] || 0)}</small>}</b>
            <span>{label}</span>
          </div>
        ))}
      </section>

      {/* Rang */}
      <section className="kt-card kt-rank" style={{ "--i": 5 }}>
        <div className="kt-rank-head">
          <div className="kt-rank-big">
            <span className="kt-rank-glow" aria-hidden="true" />
            <RankEmblem idx={acc.idx} size={112} />
          </div>
          <div>
            <div className="mb-label">{t.current}</div>
            <h2 className="kt-rank-name">{acc.rang.name[l]}</h2>
            <p className="kt-rank-line">{acc.rang.satz[l]}</p>
          </div>
        </div>
        <div className="mb-label kt-sub">{t.ladder}</div>
        <p className="mb-dim mb-small">{t.ladderSub}</p>
        <ol className="kt-ladder" ref={ladderRef} style={{ "--done": acc.idx, "--part": acc.anteil, "--n": RAENGE.length }}>
          <span className="kt-ladder-line" aria-hidden="true"><i /></span>
          {RAENGE.map((r, i) => (
            <li key={r.id} className={i < acc.idx ? "is-done" : i === acc.idx ? "is-current" : ""}>
              <RankEmblem idx={i} size={i === acc.idx ? 52 : 40} locked={i > acc.idx} />
              <b>{r.name[l]}</b>
              <span>{i <= acc.idx ? (i === acc.idx ? t.current : t.reached) : t.from(fmt(r.ab, l))}</span>
            </li>
          ))}
        </ol>
        <div className="mb-label kt-sub">{t.howTitle}</div>
        <ul className="kt-points">
          {acc.quellen.map((q) => (
            <li key={q.id}>
              <span className="kt-points-ic">{q.id === "flammentag" ? <FlameIcon an stufe={2} size={15} /> : <Icon name={{ einheit: "hantel", perfekte_woche: "haken", rekord: "pokal", modul: "kopf", kopf: "schild" }[q.id]} size={15} />}</span>
              <span className="kt-points-name">{t.sources[q.id]}<small>{t.each(PUNKTE[q.id])}</small></span>
              <span className="kt-points-n">{fmt(q.anzahl, l)} ×</span>
              <b>{fmt(q.punkte, l)}</b>
            </li>
          ))}
          <li className="is-total"><span /><span className="kt-points-name">{t.total}</span><span /><b>{fmt(acc.punkte, l)}</b></li>
        </ul>
      </section>

      {/* Abzeichen */}
      <section className="kt-card kt-badges" style={{ "--i": 6 }}>
        <div className="kt-card-head">
          <div className="mb-label">{t.badges}</div>
          <span className="kt-count">{t.badgeCount(earned, acc.abzeichen.length)}</span>
        </div>
        <div className="kt-badge-grid">
          {badges.map((a, i) => (
            <button key={a.id} type="button" className={`kt-badge${a.erreicht ? " is-on" : ""}${sel === a.id ? " is-sel" : ""}`} style={{ "--j": i }}
              aria-pressed={sel === a.id} onClick={() => setSel(sel === a.id ? null : a.id)}>
              <Medal gruppe={a.gruppe} erreicht={a.erreicht} anteil={a.anteil} size={64} />
              <span>{badgeLabel(a, t)}</span>
            </button>
          ))}
        </div>
        {selBadge ? (
          <div className="kt-badge-detail" key={selBadge.id}>
            <Medal gruppe={selBadge.gruppe} erreicht={selBadge.erreicht} anteil={selBadge.anteil} size={56} />
            <div>
              <b>{badgeLabel(selBadge, t)}</b>
              <p>{badgeHow(selBadge, t)}</p>
              {selBadge.erreicht
                ? <span className="kt-badge-when"><Icon name="haken" size={13} /> {t.earnedOn(dateLong(selBadge.datum, l))}</span>
                : <span className="kt-badge-prog"><i style={{ "--w": selBadge.anteil }} /><em>{t.progressTo(fmt(Math.min(selBadge.wert, selBadge.ziel), l), fmt(selBadge.ziel, l))}</em></span>}
            </div>
          </div>
        ) : <p className="mb-dim mb-small kt-badge-hint">{t.badgeTap}</p>}
        <p className="kt-soon"><Icon name="stern" size={13} /> {t.soon}</p>
      </section>

      {/* Konto */}
      <section className="kt-card kt-settings" style={{ "--i": 7 }}>
        <div className="mb-label">{t.account}</div>
        <ul className="kt-rows">
          {email && (
            <li>
              <span className="kt-row-ic"><Icon name="mail" size={16} /></span>
              <span className="kt-row-txt"><b>{t.mail}</b><span>{email}</span></span>
            </li>
          )}
          <li>
            <span className="kt-row-ic"><Icon name="sprache" size={16} /></span>
            <span className="kt-row-txt"><b>{t.lang}</b><span>{t.langHint}</span></span>
            <div className="segmented kt-seg" role="group" aria-label={t.lang}>
              {[["de", "Deutsch"], ["en", "English"]].map(([v, lab]) => (
                <button key={v} type="button" className={l === v ? "is-on" : ""} aria-pressed={l === v} onClick={() => onLang?.(v)}>{lab}</button>
              ))}
            </div>
          </li>
          <li>
            <span className="kt-row-ic"><Icon name="glocke" size={16} /></span>
            <span className="kt-row-txt"><b>{t.mailWeekly}</b><span>{tier >= 2 ? t.mailHint : t.mailTier}</span></span>
            <label className={`kt-switch${tier < 2 ? " is-off" : ""}`}>
              <input type="checkbox" aria-label={t.mailWeekly} disabled={tier < 2} checked={!!mail} onChange={(e) => onMail?.(e.target.checked)} />
              <span aria-hidden="true" />
            </label>
          </li>
          <li>
            <span className="kt-row-ic"><Icon name="verlauf" size={16} /></span>
            <span className="kt-row-txt"><b>{t.startDate(dateLong(start, l))}</b><span>{t.startHint}</span></span>
            {start !== today && (askRestart
              ? <span className="kt-confirm"><button type="button" className="btn btn-ghost btn-sm" onClick={() => setAskRestart(false)}>{t.cancel}</button><button type="button" className="btn btn-outline btn-sm" onClick={() => { onRestart?.(); setAskRestart(false); }}>{t.restartYes}</button></span>
              : <button type="button" className="btn btn-outline btn-sm" onClick={() => setAskRestart(true)}>{t.restart}</button>)}
          </li>
        </ul>
        {admin && <div className="kt-admin">{admin}</div>}
        <button type="button" className="kt-signout" onClick={() => supabase.auth.signOut()}><Icon name="abmelden" size={15} /> {t.signOut}</button>
      </section>

      {editing && <EditSheet t={t} daten={daten} acc={acc} onSave={onSave} onClose={() => setEditing(false)} />}
    </div>
  );
}
