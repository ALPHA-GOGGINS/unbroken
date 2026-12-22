// Gelenkbelastung je Übung: Welche Körperstellen belastet eine Übung und wie stark (0 bis 3)?
// Grundlage ist das Bewegungsmuster aus der Übungsbibliothek, verfeinert über Ausführung und Gerät
// (z. B. brustgestützt entlastet den unteren Rücken, kniend belastet das Knie).
// Genutzt für zwei Dinge:
//  1. „Wo?“ beim Melden von Schmerz zeigt nur Stellen, die die Übung überhaupt belastet.
//  2. Der Ersatz nach einer Schmerzmeldung muss die gemeldete Stelle weniger belasten.
// Stellen-IDs sind Datenfelder und werden nie angezeigt.

export const STELLEN = ["schulter", "ellbogen", "handgelenk", "unterer_ruecken", "knie", "huefte"];

export const STELLE_TEXT = {
  schulter: { de: "Schulter", en: "Shoulder" },
  ellbogen: { de: "Ellbogen", en: "Elbow" },
  handgelenk: { de: "Handgelenk", en: "Wrist" },
  unterer_ruecken: { de: "Unterer Rücken", en: "Lower back" },
  knie: { de: "Knie", en: "Knee" },
  huefte: { de: "Hüfte", en: "Hip" },
  sonstiges: { de: "Sonstiges", en: "Other" },
};
// Für Sätze wie „schont dein Knie“
export const STELLE_DEIN = {
  schulter: { de: "deine Schulter", en: "your shoulder" },
  ellbogen: { de: "deinen Ellbogen", en: "your elbow" },
  handgelenk: { de: "dein Handgelenk", en: "your wrist" },
  unterer_ruecken: { de: "deinen unteren Rücken", en: "your lower back" },
  knie: { de: "dein Knie", en: "your knee" },
  huefte: { de: "deine Hüfte", en: "your hip" },
};

// Grundbelastung je Bewegungsmuster. s = Schulter, e = Ellbogen, h = Handgelenk, r = unterer Rücken, k = Knie, f = Hüfte
const M = {
  HPUSH: { s: 2, e: 2, h: 1, r: 0, k: 0, f: 0 },
  IPUSH: { s: 2, e: 2, h: 1, r: 0, k: 0, f: 0 },
  VPUSH: { s: 3, e: 2, h: 1, r: 1, k: 0, f: 0 },
  FLY: { s: 2, e: 1, h: 0, r: 0, k: 0, f: 0 },
  DIP: { s: 3, e: 2, h: 2, r: 0, k: 0, f: 0 },
  LAT: { s: 2, e: 1, h: 0, r: 0, k: 0, f: 0 },
  TRI: { s: 1, e: 2, h: 1, r: 0, k: 0, f: 0 },
  VPULL: { s: 2, e: 2, h: 1, r: 0, k: 0, f: 0 },
  HROW: { s: 1, e: 2, h: 1, r: 1, k: 0, f: 0 },
  REAR: { s: 2, e: 1, h: 0, r: 0, k: 0, f: 0 },
  BIC: { s: 0, e: 2, h: 2, r: 0, k: 0, f: 0 },
  BRA: { s: 0, e: 2, h: 1, r: 0, k: 0, f: 0 },
  FORE: { s: 0, e: 1, h: 2, r: 0, k: 0, f: 0 },
  SHRUG: { s: 1, e: 0, h: 1, r: 1, k: 0, f: 0 },
  SQ: { s: 0, e: 0, h: 0, r: 1, k: 2, f: 2 },
  QUAD2: { s: 0, e: 0, h: 0, r: 0, k: 2, f: 1 },
  LUNGE: { s: 0, e: 0, h: 0, r: 0, k: 2, f: 2 },
  QISO: { s: 0, e: 0, h: 0, r: 0, k: 2, f: 0 },
  HCURL: { s: 0, e: 0, h: 0, r: 0, k: 1, f: 1 },
  HINGE: { s: 0, e: 0, h: 1, r: 2, k: 1, f: 2 },
  GLUTE: { s: 0, e: 0, h: 0, r: 1, k: 0, f: 2 },
  ABD: { s: 0, e: 0, h: 0, r: 0, k: 0, f: 2 },
  ADD: { s: 0, e: 0, h: 0, r: 0, k: 1, f: 2 },
  CALF: { s: 0, e: 0, h: 0, r: 0, k: 0, f: 0 },
  CORE_AE: { s: 1, e: 1, h: 0, r: 2, k: 0, f: 0 },
  CORE_FL: { s: 0, e: 0, h: 0, r: 1, k: 0, f: 1 },
  CORE_HANG: { s: 1, e: 0, h: 1, r: 1, k: 0, f: 2 },
  CORE_ROT: { s: 0, e: 0, h: 0, r: 2, k: 0, f: 1 },
  CARRY: { s: 1, e: 0, h: 2, r: 1, k: 1, f: 1 },
  CARDIO: { s: 0, e: 0, h: 0, r: 0, k: 1, f: 1 },
  MOB: { s: 0, e: 0, h: 0, r: 0, k: 0, f: 0 },
};
const KEY = { s: "schulter", e: "ellbogen", h: "handgelenk", r: "unterer_ruecken", k: "knie", f: "huefte" };

// Feinheiten über den Namen der Übung (deutscher Name aus der Bibliothek, Kleinschreibung).
// muster: nur für diese Muster; set: Wert setzen; add: Wert verschieben.
const REGELN = [
  // Stütz auf den Händen: Handgelenk trägt, Rumpf hält
  { re: /liegestütz|bergsteiger|bear crawl|burpee|walkout|handstand|planche/, set: { h: 2 }, add: { r: 1 } },
  { re: /unterarmstütz|plank|seitstütz/, set: { h: 0, e: 1 } },
  { re: /wand|hände erhöht/, muster: ["HPUSH", "FLY", "TRI", "FORE"], add: { s: -1, e: -1, h: -1 } },
  // Kniend: Knie liegt auf
  { re: /kniend/, set: { k: 1 } },
  // Drücken schulterfreundlicher
  { re: /floor[- ]press|neutral|landmine|squeeze/, muster: ["HPUSH", "IPUSH", "VPUSH"], add: { s: -1 } },
  { re: /neutral/, muster: ["HPUSH", "IPUSH", "VPUSH"], add: { e: -1 } },
  { re: /maschine|kabel|band/, muster: ["HPUSH", "IPUSH", "VPUSH", "FLY"], add: { h: -1 } },
  { re: /stehend|push press/, muster: ["VPUSH"], set: { r: 2 } },
  { re: /maschine/, muster: ["VPUSH"], set: { r: 0 } },
  { re: /pike|handstand/, muster: ["VPUSH"], set: { h: 3 } },
  { re: /guillotine|negativ|defizit|klatsch|explosiv|archer|pseudo/, muster: ["HPUSH", "IPUSH", "FLY"], add: { s: 1 } },
  // Ziehen
  { re: /neutral|enger/, muster: ["VPULL"], add: { s: -1, h: -1 } },
  { re: /untergriff|chin-up/, muster: ["VPULL", "HROW"], add: { e: 1 } },
  { re: /straight-arm|scapula|dead hang|prone/, muster: ["VPULL"], set: { e: 0 } },
  { re: /brustgestützt|seal row|maschine|sitzend|tisch|inverted|schlingentrainer|bettkante|bauchlage/, muster: ["HROW"], set: { r: 0 } },
  { re: /vorgebeugt|pendlay|yates|meadows|langhantelrudern|landmine-rudern|kettlebell-rudern/, muster: ["HROW"], set: { r: 2 } },
  { re: /hammer strength/, muster: ["HROW"], set: { h: 0 } },
  { re: /einarmiges kurzhantelrudern/, muster: ["HROW"], set: { r: 0, k: 1 } },
  // Arme
  { re: /hammer|zottman|seil/, muster: ["BIC", "BRA", "TRI"], add: { h: -1 } },
  { re: /sz-|kabel/, muster: ["BIC"], add: { h: -1 } },
  { re: /langhantel|21er|drag|scott/, muster: ["BIC", "BRA"], set: { h: 2, e: 2 } },
  { re: /french|überkopf|jm press|tate|verlängerung/, muster: ["TRI"], set: { e: 3, s: 2 } },
  { re: /diamant/, muster: ["TRI"], set: { h: 2, s: 1, e: 2 } },
  { re: /isometri/, add: { s: -1, e: -1, h: -1, k: -1 } },
  // Beine
  { re: /pistol|sissy|shrimp|cossack|sprung|reverse nordic|vorwärts|walking|curtsy/, muster: ["SQ", "QISO", "LUNGE", "QUAD2"], set: { k: 3 } },
  { re: /langhantel|front|zercher|multipresse/, muster: ["SQ"], set: { r: 2 } },
  { re: /belt|hackenschmidt|pendel|goblet|körpergewicht|tempo/, muster: ["SQ"], set: { r: 1 } },
  { re: /belt/, muster: ["SQ"], set: { r: 0 } },
  { re: /beinpresse/, set: { r: 0 } },
  { re: /wandsitzen/, set: { k: 1 } },
  { re: /bulgarian|split/, muster: ["QUAD2"], set: { f: 2, r: 0 } },
  { re: /nordic/, muster: ["HCURL"], set: { k: 2 } },
  { re: /glute bridge/, set: { k: 0, f: 1 } },
  { re: /kreuzheben \(konventionell\)|trap-bar|kettlebell-deadlift/, muster: ["HINGE"], set: { k: 2 } },
  { re: /rumänisch|rdl|good morning|hyperext|superman|schwimmer|rack pulls/, muster: ["HINGE"], set: { k: 0 } },
  { re: /reverse hyper|hüftheben/, muster: ["HINGE"], set: { r: 1 } },
  { re: /swing/, set: { r: 2, f: 2 } },
  { re: /seilspringen|eselswaden/, muster: ["CALF"], set: { k: 1 } },
  { re: /stehend|stufe/, muster: ["CALF"], set: { r: 0, k: 0 } },
  // Rumpf
  { re: /dead bug|vogel-hund|bird dog|hollow/, set: { r: 1 } },
  { re: /rollout|body saw/, set: { s: 2, r: 2 } },
  { re: /pallof|anti-rotation|holzhacker/, muster: ["CORE_ROT"], set: { r: 1, s: 1 } },
  { re: /russian twist|bicycle|scheibenwischer|rumpfbeugen/, muster: ["CORE_ROT"], set: { r: 2 } },
  { re: /copenhagen/, set: { f: 2, k: 1 } },
  { re: /liegend/, muster: ["CORE_HANG"], set: { s: 0, h: 0 } },
  { re: /sit-ups|v-ups|jackknife|flutter/, muster: ["CORE_FL"], set: { r: 2, f: 2 } },
  { re: /cable crunch|crunch/, muster: ["CORE_FL"], set: { f: 0 } },
  // Ausdauer
  { re: /joggen|sprint|sprung|box jumps|high knees|jumping|burpees|seilspringen|treppe|hügel/, muster: ["CARDIO"], set: { k: 2 } },
  { re: /rad|crosstrainer|schwimmen|gehen|shadow|battle/, muster: ["CARDIO"], set: { k: 1 } },
  { re: /rudergerät/, muster: ["CARDIO"], set: { r: 1, k: 1 } },
  { re: /battle|shadow/, muster: ["CARDIO"], set: { s: 2, k: 0 } },
  { re: /sled/, muster: ["CARDIO"], set: { k: 2, f: 2 } },
];

const cache = new WeakMap();

// Belastung einer Übung aus der Bibliothek: { schulter: 0..3, ... }. Unbekannt: null.
export function belastung(u) {
  if (!u || typeof u !== "object") return null;
  if (cache.has(u)) return cache.get(u);
  const base = M[u.muster];
  if (!base) { cache.set(u, null); return null; }
  const v = { ...base };
  const name = String(u.anzeige?.de || "").toLowerCase();
  for (const r of REGELN) {
    if (r.muster && !r.muster.includes(u.muster)) continue;
    if (!r.re.test(name)) continue;
    if (r.set) Object.assign(v, r.set);
    if (r.add) for (const [k, d] of Object.entries(r.add)) v[k] = (v[k] || 0) + d;
  }
  const out = {};
  for (const [k, id] of Object.entries(KEY)) out[id] = Math.max(0, Math.min(3, v[k] || 0));
  cache.set(u, out);
  return out;
}

// Stellen, die beim Melden von Schmerz zur Auswahl stehen. „Sonstiges“ ist immer dabei.
// Ohne Bibliotheksdaten: alle Stellen.
export function schmerzStellen(u) {
  const b = belastung(u);
  return [...STELLEN.filter((s) => !b || b[s] > 0), "sonstiges"];
}

// Entlastet Übung u die Stelle gegenüber der Übung alt? (sonstiges: immer ja)
export function entlastet(u, alt, stelle) {
  if (!stelle || stelle === "sonstiges" || !STELLEN.includes(stelle)) return true;
  const a = belastung(alt), b = belastung(u);
  if (!a || !b) return false;
  return b[stelle] < a[stelle];
}

// Andere Bewegungsmuster, die bei Schmerz an einer Stelle als Ersatz taugen, weil sie dieselbe Region
// trainieren, die Stelle aber anders belasten. Beispiel Knie: statt Kniebeuge hüftdominant (Kreuzheben-Varianten, Hip Thrust).
const BEIN = ["SQ", "QUAD2", "LUNGE", "QISO"];
export const AUSWEICH_MUSTER = {
  knie: Object.fromEntries(BEIN.map((m) => [m, ["GLUTE", "HINGE", "HCURL"]])),
  unterer_ruecken: { SQ: ["QUAD2", "LUNGE", "GLUTE"], HINGE: ["GLUTE", "HCURL"] },
  huefte: { SQ: ["QUAD2"], LUNGE: ["QUAD2"] },
  schulter: { DIP: ["HPUSH"], VPULL: ["HROW"] },
  handgelenk: { DIP: ["HPUSH"] },
};

// Bevorzugte Ersatzübungen je Stelle (in dieser Reihenfolge, sofern Ausstattung und Level passen):
// richtige Grundübungen statt Kleinkram wie Kickbacks. Knie: hüftdominant, Knie bleibt fast still.
// Unterer Rücken: Hüfte arbeitet, Rücken liegt auf (Hip Thrust, Glute Bridge, Reverse Hyper).
export const BEVORZUGT = {
  knie: ["B8", "H26", "B7", "H25", "BW73", "BW72", "BW69", "LG25", "BW74"],
  unterer_ruecken: ["B8", "H26", "BW73", "BW72", "BA34", "B6"],
};
