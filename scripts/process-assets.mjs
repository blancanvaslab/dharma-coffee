// Converts MCP-Image outputs (ink drawn on white) into single-ink transparent WebP art.
// Alpha comes from luminance; colour is replaced with one brand token. Run: npm run assets
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const p = (rel) => fileURLToPath(new URL(rel, import.meta.url));
const SRC = p('../assets-src/');
const OUT = p('../src/assets/img/');
mkdirSync(OUT, { recursive: true });
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const INK = { green: '#073F39', cream: '#F8EACC' };

async function ink(file, color, name, widths, extract) {
  let img = sharp(typeof file === 'string' ? SRC + file : file).removeAlpha();
  if (extract) img = img.extract(extract);
  const { data, info } = await img.greyscale().raw().toBuffer({ resolveWithObject: true });
  const [r, g, b] = rgb(color);
  const out = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0; i < data.length; i++) {
    const a = Math.max(0, Math.min(255, ((232 - data[i]) / 190) * 255));
    out.set([r, g, b, a < 14 ? 0 : a], i * 4);
  }
  const buf = await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } }).trim().png().toBuffer();
  for (const w of widths) {
    await sharp(buf).resize({ width: w }).webp({ quality: 78, alphaQuality: 80, effort: 6 }).toFile(`${OUT}${name}-${w}.webp`);
  }
  const m = await sharp(buf).metadata();
  console.log(name, m.width, m.height);
  return buf;
}

const markGreen = await ink('botanical-mark.jpg', INK.green, 'botanical-green', [160, 480, 960]);
await ink('botanical-mark.jpg', INK.cream, 'botanical-cream', [160, 480, 960]);
const y = { top: 220, height: 1020 };
const beans = [{ left: 140, width: 800 }, { left: 960, width: 980 }, { left: 1980, width: 1060 }];
for (const [tone, hex] of Object.entries(INK)) {
  for (const [i, b] of beans.entries()) await ink('roast-stages.jpg', hex, `bean-${i + 1}-${tone}`, [400, 800], { ...b, ...y });
}
for (const [size, file] of [[64, 'favicon.png'], [180, 'apple-touch-icon.png']]) {
  const inner = Math.round(size * 0.84);
  const mark = await sharp(markGreen).resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
  const off = Math.round((size - inner) / 2);
  await sharp({ create: { width: size, height: size, channels: 4, background: INK.cream } })
    .composite([{ input: mark, top: off, left: off }]).png().toFile(p('../public/' + file));
}

// Journal covers: cream ink printed on an olive plate (opaque, so they crop cleanly)
const OLIVE = '#586D32';
const JOUT = p('../src/assets/journal/');
mkdirSync(JOUT, { recursive: true });
const covers = {
  'journal-branches.jpg': { name: 'arabica-robusta', extract: { left: 40, top: 30, width: 1184, height: 630 } },
  'journal-roast.jpg': { name: 'roast-tray' },
  'journal-tubruk.jpg': { name: 'kopi-tubruk' },
  'journal-map.jpg': { name: 'map-compass' },
  'journal-compass.jpg': { name: 'compass-letters', extract: { left: 30, top: 22, width: 2244, height: 1812 } },
};
for (const [file, { name, extract }] of Object.entries(covers)) {
  let img = sharp(SRC + file).removeAlpha();
  if (extract) img = img.extract(extract);
  const { data, info } = await img.greyscale().raw().toBuffer({ resolveWithObject: true });
  const ink = rgb(INK.cream);
  const bg = rgb(OLIVE);
  const out = Buffer.alloc(info.width * info.height * 3);
  for (let i = 0; i < data.length; i++) {
    const a = Math.max(0, Math.min(1, (232 - data[i]) / 190));
    for (let c = 0; c < 3; c++) out[i * 3 + c] = Math.round(bg[c] + (ink[c] - bg[c]) * a);
  }
  const buf = await sharp(out, { raw: { width: info.width, height: info.height, channels: 3 } }).png().toBuffer();
  for (const w of [640, 1280]) {
    await sharp(buf).resize({ width: Math.min(w, info.width) }).webp({ quality: 80, effort: 6 }).toFile(`${JOUT}${name}-${w}.webp`);
  }
  console.log('journal', name, info.width, info.height);
}

// Journal covers in natural colour (MCP-Image photographic images): trimmed of any film border, two sizes
for (const name of ['two-beans', 'tubruk', 'roast', 'first-crack', 'glass-spoon', 'label', 'roast-colours', 'for-two', 'grind', 'road', 'bloom', 'resting']) {
  const { width, height } = await sharp(`${SRC}journal-photo-${name}.jpg`).metadata();
  const cut = Math.round(width * 0.015);
  for (const w of [640, 1280, 1920]) {
    await sharp(`${SRC}journal-photo-${name}.jpg`)
      .extract({ left: cut, top: cut, width: width - 2 * cut, height: height - 2 * cut })
      .resize({ width: w }).webp({ quality: 80, effort: 6 }).toFile(`${JOUT}photo-${name}-${w}.webp`);
  }
}

// Article margins: green ink on clear ground, shown beside the text on the cream page
const wipe = async (file, boxes) =>
  sharp(SRC + file)
    .removeAlpha()
    .composite(boxes.map(([left, top, right, bottom]) => ({
      input: { create: { width: right - left, height: bottom - top, channels: 3, background: '#ffffff' } }, left, top,
    })))
    .png()
    .toBuffer();
const margin = (file, name, extract) => ink(file, INK.green, `margin-${name}`, [400, 800], extract);
for (const n of ['tubruk-grounds', 'tubruk-pour', 'tubruk-settle', 'tubruk-finished', 'two-beans']) await margin(`margin-${n}.jpg`, n);
await margin('journal-roast.jpg', 'roast-tray');
// the two plants from the engraved plate, without its small unexplained details and numerals
const plants = await wipe('journal-branches.jpg', [
  [90, 620, 232, 730], [170, 700, 310, 730], [286, 650, 312, 715], [385, 632, 442, 728], [430, 650, 466, 664],
  [515, 565, 575, 668], [482, 628, 516, 638], [755, 650, 878, 730], [1003, 650, 1125, 728],
]);
await margin(plants, 'arabica', { left: 60, top: 40, width: 540, height: 700 });
await margin(plants, 'canephora', { left: 670, top: 40, width: 530, height: 700 });

// Archive engravings: transparent art shown whole on the archive, and the same art set on a flat plate for the article cover
const plate = async (name, ground, pieces) => {
  const buf = await sharp({ create: { width: 1920, height: 1200, channels: 3, background: ground } }).composite(pieces).png().toBuffer();
  for (const w of [640, 1280, 1920]) await sharp(buf).resize({ width: w }).webp({ quality: 82, effort: 6 }).toFile(`${JOUT}plate-${name}-${w}.webp`);
};
const fit = (buf, width, height) => sharp(buf).resize({ width, height, fit: 'inside' }).toBuffer();
for (const [name, file] of [['pour', 'margin-tubruk-pour.jpg'], ['tray', 'journal-roast.jpg']]) {
  const art = await ink(file, INK.green, `margin-${name === 'pour' ? 'tubruk-pour' : 'roast-tray'}`, [400, 800]);
  for (const w of [640, 1280]) await sharp(art).resize({ width: w, withoutEnlargement: true }).webp({ quality: 80, alphaQuality: 82, effort: 6 }).toFile(`${JOUT}art-${name}-${w}.webp`);
  const pale = await sharp(await sharp(art).ensureAlpha().extractChannel(3).toBuffer({ resolveWithObject: true }).then(({ data, info }) =>
    sharp({ create: { width: info.width, height: info.height, channels: 3, background: INK.cream } }).joinChannel(data).png().toBuffer())).toBuffer();
  await plate(name, OLIVE, [{ input: await fit(pale, 1250, 960), gravity: 'centre' }]);
}
const cherry = await ink('botanical-mark.jpg', INK.cream, 'botanical-cream', [160, 480, 960]);
const big = await sharp(cherry).resize({ width: 1500 }).toBuffer({ resolveWithObject: true });
await plate('cherries', OLIVE, [{
  input: await sharp(big.data).extract({ left: 0, top: Math.round((big.info.height - 1200) / 2), width: 1500, height: 1200 }).toBuffer(), left: 210, top: 0,
}]);
const stages = [];
for (const [i, b] of beans.entries()) {
  const art = await sharp(await ink('roast-stages.jpg', INK.cream, `bean-${i + 1}-cream`, [400, 800], { ...b, ...y }))
    .resize({ width: [360, 450, 520][i] }).toBuffer({ resolveWithObject: true });
  stages.push({ input: art.data, left: [170, 640, 1210][i], top: Math.round((1200 - art.info.height) / 2) });
}
await plate('heat', OLIVE, stages);
