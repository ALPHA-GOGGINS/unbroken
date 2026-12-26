// Baut App-Icon, Favicon und Link-Vorschaubild nach design/icons/public/.
//   node design/icons/build-app-icons.cjs   (braucht Playwright mit Chromium)
// Zeichen: "U" und Punkt aus Inter Tight ExtraBold (Schrift der Website), als Pfade eingebettet.
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const OUT = path.join(__dirname, "public");
const U = "M985 1490H1344V530Q1344 363 1265 239.5Q1186 116 1044 48Q902 -20 714 -20Q525 -20 383.5 48Q242 116 163 239.5Q84 363 84 530V1490H443V560Q443 482 477.5 422Q512 362 573 328Q634 294 714 294Q794 294 855 328Q916 362 950.5 422Q985 482 985 560Z";
const TEXT = "#F4F2EE", SIGNAL = "#FF4B3A", BG = "#0A0A0A", BG_TOP = "#1B1B1B";

// Zeichen mittig in ein Quadrat der Kantenlänge s, `anteil` = Breite des Zeichens. dot = Punktradius in Schrifteinheiten.
function zeichen(s, anteil, dot = 205, gap = 95) {
  const w = 1260 + gap + dot * 2, k = (s * anteil) / w;
  const x = (s - w * k) / 2 - 84 * k, y = s / 2 + 735 * k;
  return `<g transform="translate(${x.toFixed(3)} ${y.toFixed(3)}) scale(${k.toFixed(6)} ${(-k).toFixed(6)})"><path fill="${TEXT}" d="${U}"/><circle fill="${SIGNAL}" cx="${1344 + gap + dot}" cy="${dot - 20}" r="${dot}"/></g>`;
}
const svg = (s, inhalt, r = 0) => `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}"><defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${BG_TOP}"/><stop offset="1" stop-color="${BG}"/></linearGradient></defs><rect width="${s}" height="${s}" rx="${r}" fill="url(#b)"/>${inhalt}</svg>`;

const favicon = svg(64, zeichen(64, 0.76, 250, 70), 13);
const og = `<!doctype html><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@600;800&family=JetBrains+Mono:wght@500&display=block">
<style>body{margin:0;width:1200px;height:630px;background:linear-gradient(#161616,${BG});color:${TEXT};font-family:"Inter Tight";position:relative;overflow:hidden}
h1{position:absolute;left:72px;right:72px;top:176px;margin:0;font-size:196px;line-height:1;font-weight:800;letter-spacing:-.035em;white-space:nowrap}h1 i{font-style:normal;color:${SIGNAL}}
p{position:absolute;left:82px;top:408px;margin:0;font-size:48px;font-weight:600;letter-spacing:-.02em;color:#B4B2AD}
small{position:absolute;left:82px;bottom:60px;font:500 24px "JetBrains Mono";letter-spacing:.12em;color:#77756F}</style>
<h1>UNBROKEN<i>.</i></h1><p>Disziplin. Kein Puder.</p><small>unbroken40.com</small>`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, "favicon.svg"), favicon + "\n");
  const b = await chromium.launch();
  const png = async (inhalt, w, h = w) => {
    const p = await b.newPage({ viewport: { width: w, height: h }, ignoreHTTPSErrors: true });
    await p.setContent(inhalt.startsWith("<svg") ? `<style>body{margin:0}svg{display:block;width:${w}px;height:${h}px}</style>${inhalt}` : inhalt, { waitUntil: "networkidle" });
    await p.evaluate(() => document.fonts.ready);
    const buf = await p.screenshot({ omitBackground: true });
    await p.close();
    return buf;
  };
  const save = (name, buf) => fs.writeFileSync(path.join(OUT, name), buf);
  const voll = svg(512, zeichen(512, 0.62));
  save("icon-192.png", await png(svg(512, zeichen(512, 0.62), 112), 192));
  save("icon-512.png", await png(svg(512, zeichen(512, 0.62), 112), 512));
  save("icon-maskable-512.png", await png(svg(512, zeichen(512, 0.52)), 512)); // Sicherheitszone: Kreis mit 80 %
  save("apple-touch-icon.png", await png(voll, 180)); // iOS rundet selbst
  save("og-image.png", await png(og, 1200, 630));
  // favicon.ico mit 16/32/48 (PNG-Einträge)
  const gr = [16, 32, 48], bilder = [];
  for (const s of gr) bilder.push(await png(favicon, s));
  const kopf = Buffer.alloc(6 + 16 * gr.length);
  kopf.writeUInt16LE(1, 2); kopf.writeUInt16LE(gr.length, 4);
  let off = kopf.length;
  gr.forEach((s, i) => {
    const o = 6 + 16 * i;
    kopf[o] = s; kopf[o + 1] = s; kopf.writeUInt16LE(1, o + 4); kopf.writeUInt16LE(32, o + 6);
    kopf.writeUInt32LE(bilder[i].length, o + 8); kopf.writeUInt32LE(off, o + 12); off += bilder[i].length;
  });
  save("favicon.ico", Buffer.concat([kopf, ...bilder]));
  await b.close();
})();
