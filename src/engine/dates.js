// Datumshilfen auf Basis lokaler Kalendertage (YYYY-MM-DD). Kein UTC-Versatz um Mitternacht.

export const isoDay = (d = new Date()) => {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, "0"), t = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${t}`;
};
const parse = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); };
export const addDays = (iso, n) => { const d = parse(iso); d.setDate(d.getDate() + n); return isoDay(d); };
export const diffDays = (a, b) => Math.round((parse(a) - parse(b)) / 86400000); // a - b
export const weekdayIdx = (iso) => (parse(iso).getDay() + 6) % 7; // Montag = 0
export const weekStart = (iso) => addDays(iso, -weekdayIdx(iso));
export const dayNrOf = (start, today) => Math.max(1, diffDays(today, start) + 1);
