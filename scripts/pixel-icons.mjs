/**
 * Ícones e telas de abertura (SPEC-022 §2.8): o X de tinta na folha do caderno, em 32×32.
 * Uso: node scripts/pixel-icons.mjs → refaz cada PNG no tamanho que ele já tem.
 */
import { globSync, readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const N = 32;
const COLOR = { p: '#f3ecd9', e: '#cdb995', u: '#d9e4e8', m: '#e0a9a0', r: '#9c2f48', R: '#d1495b', k: '#2b2136', l: '#8d6bc4', n: '#241a30' };
const grid = (fill) => Array.from({ length: N }, () => Array(N).fill(fill));
const put = (g, x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (g[j]?.[i] !== undefined) g[j][i] = c; };

function inkX(g, x, y, size, thick) {
  const arms = (dx, dy, t, c) => { for (let i = 0; i <= size - thick; i++) { put(g, x + dx + i, y + dy + i, t, t, c); put(g, x + dx + size - thick - i, y + dy + i, t, t, c); } };
  arms(1, 1, thick, 'e');
  arms(0, 0, thick, 'k');
  // O veio passa pelo miolo de cada braço (espessura ímpar), como no logo.
  const core = (thick - 1) / 2;
  for (let i = 0; i <= size - thick; i++) { put(g, x + core + i, y + core + i, 1, 1, 'l'); put(g, x + size - thick - i + core, y + core + i, 1, 1, 'l'); }
  put(g, x + 1, y + size, 2, 2, 'k');
  put(g, x + size - 3, y + size, 2, 4, 'k');
}
function paper(g) {
  put(g, 0, 0, N, N, 'p');
  for (let y = 5; y < N; y += 6) put(g, 0, y, N, 1, 'u');
}
/** Folha com capa: para ícone que aparece inteiro. */
const cover = () => {
  const g = grid('r');
  put(g, 0, 0, N, 1, 'R');
  const inner = grid('p');
  paper(inner);
  put(inner, 5, 0, 1, N, 'm');
  for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) g[y][x] = inner[y][x];
  put(g, 2, N - 3, N - 4, 1, 'e');
  put(g, N - 3, 2, 1, N - 4, 'e');
  inkX(g, 7, 5, 19, 5);
  return g;
};
/** Folha até a borda: o aparelho recorta em círculo ou gota. */
const bleed = () => { const g = grid('p'); paper(g); inkX(g, 9, 8, 14, 3); return g; };
/** Só o X: camada da frente do Android, sobre a cor de fundo do projeto. */
const alone = () => { const g = grid(null); inkX(g, 9, 8, 14, 3); return g; };

const crc = (data) => { let c = ~0; for (const b of data) { c ^= b; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0); } return ~c >>> 0; };
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length);
  body.copy(out, 4);
  out.writeUInt32BE(crc(body), body.length + 4);
  return out;
}
/** Desenha a grade em `side` px no centro; `round` corta em círculo. */
function png(width, height, g, { side = Math.min(width, height), ground = null, round = false, alpha = true } = {}) {
  const channels = alpha ? 4 : 3;
  const raw = Buffer.alloc((width * channels + 1) * height);
  const [left, top] = [Math.floor((width - side) / 2), Math.floor((height - side) / 2)];
  const rgb = Object.fromEntries(Object.entries(COLOR).map(([k, v]) => [k, [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16))]));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const key = g[Math.floor(((y - top) * N) / side)]?.[Math.floor(((x - left) * N) / side)] ?? ground;
      const cut = round && Math.hypot(x + 0.5 - width / 2, y + 0.5 - height / 2) > width / 2;
      const at = y * (width * channels + 1) + 1 + x * channels;
      if (key === null || cut) continue;
      raw.set(alpha ? [...rgb[key], 255] : rgb[key], at);
    }
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width);
  head.writeUInt32BE(height, 4);
  head.set([8, alpha ? 6 : 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const redo = (pattern, draw) => {
  for (const file of globSync(`packages/frontend/${pattern}`)) {
    const old = readFileSync(file);
    writeFileSync(file, draw(old.readUInt32BE(16), old.readUInt32BE(20)));
    console.log(file);
  }
};
const RES = 'android/app/src/main/res';
redo('public/icons/icon-[0-9]*.png', (w, h) => png(w, h, cover()));
redo('resources/icon.png', (w, h) => png(w, h, cover()));
redo('public/icons/{apple-touch-icon,icon-maskable-512}.png', (w, h) => png(w, h, bleed(), { alpha: false }));
redo('ios/App/App/Assets.xcassets/AppIcon.appiconset/*.png', (w, h) => png(w, h, bleed(), { alpha: false }));
redo(`${RES}/mipmap-*/ic_launcher.png`, (w, h) => png(w, h, cover()));
redo(`${RES}/mipmap-*/ic_launcher_round.png`, (w, h) => png(w, h, bleed(), { round: true }));
redo(`${RES}/mipmap-*/ic_launcher_foreground.png`, (w, h) => png(w, h, alone()));
const splash = (w, h) => png(w, h, cover(), { side: Math.max(N, Math.floor((Math.min(w, h) * 0.3) / N) * N), ground: 'n', alpha: false });
redo(`${RES}/drawable*/splash.png`, splash);
redo('ios/App/App/Assets.xcassets/Splash.imageset/*.png', splash);

const rects = cover().flatMap((row, y) => row.map((c, x) => [x, y, c])).reduce((out, [x, y, c]) => {
  const last = out[out.length - 1];
  if (last && last.y === y && last.c === c) last.w++;
  else out.push({ x, y, w: 1, c });
  return out;
}, []);
writeFileSync('packages/frontend/public/icons/icon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${N} ${N}" shape-rendering="crispEdges">\n${rects.map((r) => `  <rect x="${r.x}" y="${r.y}" width="${r.w}" height="1" fill="${COLOR[r.c]}" />`).join('\n')}\n</svg>\n`);
