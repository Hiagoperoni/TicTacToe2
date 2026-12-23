/**
 * Letra de pixel do jogo (SPEC-022 §3): capitais 5×7 com acentos compostos, gravadas em TTF.
 * Uso: node scripts/pixel-font.mjs → packages/frontend/src/pixel/last-cross.ttf
 * Um pixel do desenho = 100 unidades; 8 pixels por `em`: com 16 px de corpo, cada um ocupa 2 px.
 */
import { writeFileSync } from 'node:fs';

const BASE = {
  A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110', C: '01111 10000 10000 10000 10000 10000 01111',
  D: '11110 10001 10001 10001 10001 10001 11110', E: '1111 1000 1000 1110 1000 1000 1111', F: '1111 1000 1000 1110 1000 1000 1000',
  G: '01111 10000 10000 10011 10001 10001 01110', H: '10001 10001 10001 11111 10001 10001 10001', I: '111 010 010 010 010 010 111',
  J: '0011 0001 0001 0001 0001 1001 0110', K: '1001 1001 1010 1100 1010 1001 1001', L: '1000 1000 1000 1000 1000 1000 1111',
  M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10011 10001 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110',
  P: '11110 10001 10001 11110 10000 10000 10000', Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001',
  S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100', U: '10001 10001 10001 10001 10001 10001 01110',
  V: '10001 10001 10001 10001 10001 01010 00100', W: '10001 10001 10001 10101 10101 11011 10001', X: '10001 10001 01010 00100 01010 10001 10001',
  Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111',
  0: '0110 1001 1001 1001 1001 1001 0110', 1: '010 110 010 010 010 010 111', 2: '0110 1001 0001 0010 0100 1000 1111', 3: '1110 0001 0001 0110 0001 0001 1110',
  4: '1001 1001 1001 1111 0001 0001 0001', 5: '1111 1000 1110 0001 0001 1001 0110', 6: '0110 1000 1000 1110 1001 1001 0110', 7: '1111 0001 0001 0010 0010 0100 0100',
  8: '0110 1001 1001 0110 1001 1001 0110', 9: '0110 1001 1001 0111 0001 0001 0110',
  ' ': '00 00 00 00 00 00 00', '!': '1 1 1 1 1 0 1', '?': '0110 1001 0001 0010 0100 0000 0100', '.': '0 0 0 0 0 0 1', ':': '0 0 1 0 0 1 0', '·': '0 0 0 1 0 0 0',
  '-': '000 000 000 111 000 000 000', '–': '0000 0000 0000 1111 0000 0000 0000', '—': '00000 00000 00000 11111 00000 00000 00000', '+': '000 000 010 111 010 000 000',
  '/': '001 001 010 010 010 100 100', '=': '000 000 111 000 111 000 000', '×': '000 000 101 010 101 000 000', '%': '10001 10010 00010 00100 01000 01001 10001',
  "'": '1 1 0 0 0 0 0', '’': '01 10 00 00 00 00 00', 'ʼ': '01 10 00 00 00 00 00', '"': '101 101 000 000 000 000 000', '“': '0101 1010 0000 0000 0000 0000 0000',
  '”': '0101 1010 0000 0000 0000 0000 0000', '«': '0000 0000 0101 1010 0101 0000 0000', '»': '0000 0000 1010 0101 1010 0000 0000', '…': '00000 00000 00000 00000 00000 00000 10101',
  '(': '01 10 10 10 10 10 01', ')': '10 01 01 01 01 01 10', '&': '01100 10010 10100 01000 10101 10010 01101', '¡': '1 0 1 1 1 1 1', '¿': '0010 0000 0010 0100 1000 1001 0110',
  º: '0110 1001 0110 0000 1111 0000 0000', ª: '0110 1010 0111 0000 1111 0000 0000',
  '✓': '00000 00001 00001 00010 10010 01100 01000', Đ: '01110 01001 01001 11101 01001 01001 01110', Ɓ: '11110 01001 01001 01110 01001 01001 01110',
  Ɗ: '11110 01001 01001 01001 01001 01001 01110', Ƙ: '10011 10010 10100 11000 10100 10010 10001', Ƴ: '10011 10010 01010 00100 00100 00100 00100', Æ: '01111 10100 10100 11111 10100 10100 10111',
  Œ: '01111 10100 10100 10110 10100 10100 01111', Ø: '01111 10001 10011 10101 11001 10001 11110', ẞ: '0110 1001 1001 1010 1001 1001 1010',
};
/** Sinais: linhas do desenho e altura da primeira linha (0 = linha de base, 7 = logo acima da capital). */
const MARKS = {
  '\u0300': ['100 010', 10], '\u0301': ['001 010', 10], '\u0302': ['010 101', 10], '\u0303': ['0101 1010', 10], '\u0304': ['111', 9], '\u0306': ['101 010', 10],
  '\u0307': ['1', 9], '\u0308': ['101', 9], '\u0309': ['11 01 10', 11], '\u030a': ['010 101 010', 11], '\u030b': ['0101 1010', 10], '\u030c': ['101 010', 10],
  '\u0323': ['1', -1], '\u0326': ['01 10', -1], '\u0327': ['01 10', 0], '\u0328': ['10 01', 0], '\u031b': ['1 1', 8],
};
const EXTRA = [',', ';'];
const rowsOf = (text) => text.split(' ').map((row) => [...row].map(Number));

/** Pixels de um caractere (y para cima a partir da linha de base) ou `null` se não há desenho. */
export function pixelsOf(char) {
  if (char === ',' || char === ';') return { width: 2, pixels: [[1, 0], [1, -1], [0, -2], ...(char === ';' ? [[1, 4]] : [])] };
  const [letter, ...marks] = BASE[char] === undefined ? char.normalize('NFD') : [char];
  if (letter === undefined || BASE[letter] === undefined || marks.some((m) => MARKS[m] === undefined)) return null;
  const rows = BASE[letter].split(' ');
  const width = rows[0].length;
  const pixels = [];
  rows.forEach((row, y) => [...row].forEach((on, x) => on === '1' && pixels.push([x, 6 - y])));
  let lift = 0;
  for (const mark of marks) {
    const [text, top] = MARKS[mark];
    const drawn = rowsOf(text);
    const left = mark === '\u031b' ? width : Math.floor((width - drawn[0].length) / 2);
    const above = top > 8;
    drawn.forEach((row, y) => row.forEach((on, x) => on && pixels.push([left + x, top + (above ? lift - 1 : 0) - y])));
    if (above) lift += drawn.length + 1;
  }
  return { width: marks.includes('\u031b') ? width + 1 : width, pixels };
}

/** Todo caractere que a fonte grava: os de base e as capitais acentuadas do alfabeto latino. */
export function charset() {
  const all = [...Object.keys(BASE), ...EXTRA];
  for (let code = 0xc0; code < 0x1f00; code++) {
    const char = String.fromCodePoint(code);
    const latin = code < 0x250 || code >= 0x1e00;
    if (latin && char === char.toUpperCase() && char !== char.toLowerCase() && !all.includes(char) && pixelsOf(char) !== null) all.push(char);
  }
  return all.sort((a, b) => a.codePointAt(0) - b.codePointAt(0));
}

const PIXEL = 100;
class Bytes {
  data = [];
  u8(...v) { for (const x of v) this.data.push(x & 255); return this; }
  u16(...v) { for (const x of v) this.u8(x >> 8, x); return this; }
  u32(...v) { for (const x of v) this.u8(x >>> 24, x >>> 16, x >>> 8, x); return this; }
  pad() { while (this.data.length % 4) this.data.push(0); return this; }
}

/** Uma faixa de pixels vizinhos vira um retângulo. */
function glyph({ pixels }) {
  const out = new Bytes();
  if (pixels.length === 0) return out;
  const on = new Set(pixels.map((p) => p.join()));
  const rects = [];
  for (const [x, y] of pixels) {
    if (on.has([x - 1, y].join())) continue;
    let end = x + 1;
    while (on.has([end, y].join())) end++;
    rects.push([x * PIXEL, y * PIXEL, end * PIXEL, (y + 1) * PIXEL]);
  }
  const min = (i) => Math.min(...rects.map((r) => r[i]));
  const max = (i) => Math.max(...rects.map((r) => r[i]));
  out.u16(rects.length, min(0), min(1), max(2), max(3));
  rects.forEach((_, i) => out.u16(i * 4 + 3));
  out.u16(0);
  rects.forEach(() => out.u8(1, 1, 1, 1));
  const points = rects.flatMap(([l, b, r, t]) => [[l, b], [l, t], [r, t], [r, b]]);
  for (const axis of [0, 1]) points.reduce((last, p) => (out.u16(p[axis] - last), p[axis]), 0);
  return out.pad();
}

export function buildFont() {
  const chars = charset();
  const shapes = [{ width: 5, pixels: pixelsOf('?').pixels }, ...chars.map(pixelsOf)];
  const glyf = new Bytes();
  const loca = new Bytes();
  const hmtx = new Bytes();
  for (const shape of shapes) {
    loca.u32(glyf.data.length);
    glyf.data.push(...glyph(shape).data);
    hmtx.u16((shape.width + 1) * PIXEL, shape.pixels.length ? Math.min(...shape.pixels.map((p) => p[0])) * PIXEL : 0);
  }
  loca.u32(glyf.data.length);

  const ends = [...chars.map((c) => c.codePointAt(0)), 0xffff];
  const segments = ends.length;
  const power = Math.floor(Math.log2(segments));
  const cmap = new Bytes().u16(0, 1, 3, 1).u32(12).u16(4, 16 + segments * 8, 0, segments * 2, 2 ** (power + 1), power, segments * 2 - 2 ** (power + 1));
  cmap.u16(...ends, 0, ...ends, ...ends.map((c, i) => (i === segments - 1 ? 1 : i + 1 - c)), ...ends.map(() => 0));

  const text = ['Last Cross Pixel', 'Regular', 'LastCrossPixel', 'Last Cross Pixel', '1.0', 'LastCrossPixel-Regular'];
  const name = new Bytes().u16(0, text.length, 6 + text.length * 12);
  let at = 0;
  text.forEach((s, i) => { name.u16(3, 1, 0x409, i + 1, s.length * 2, at); at += s.length * 2; });
  text.forEach((s) => name.u16(...[...s].map((c) => c.charCodeAt(0))));

  // Capitais (0 a 700) ficam no meio da linha.
  const [up, down, count] = [900, 200, shapes.length];
  const wide = Math.max(...shapes.map((s) => (s.width + 1) * PIXEL));
  const tables = {
    'OS/2': new Bytes().u16(4, 500, 400, 5, 0, 500, 500, 0, 0, 500, 500, 0, 0, 50, 300, 0).u8(...Array(10).fill(0)).u32(1, 0, 0, 0).u8(0x54, 0x4c, 0x43, 0x20).u16(0x40, 0x20, 0xffff, up, -down, 0, up + 400, down).u32(1, 0).u16(500, 700, 0, 0x20, 2),
    cmap, glyf,
    head: new Bytes().u32(0x10000, 0x10000, 0, 0x5f0f3cf5).u16(3, PIXEL * 8).u32(0, 0, 0, 0).u16(0, -200, wide, 1400, 0, 8, 2, 1, 0),
    hhea: new Bytes().u32(0x10000).u16(up, -down, 0, wide, 0, 0, wide, 1, 0, 0, 0, 0, 0, 0, 0, count),
    hmtx, loca,
    maxp: new Bytes().u32(0x10000).u16(count, 200, 50, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0),
    name,
    post: new Bytes().u32(0x30000, 0).u16(-100, 100).u32(0, 0, 0, 0, 0),
  };
  const names = Object.keys(tables);
  const sum = (d) => { let s = 0; for (let i = 0; i < d.length; i += 4) s = (s + (((d[i] ?? 0) << 24) | ((d[i + 1] ?? 0) << 16) | ((d[i + 2] ?? 0) << 8) | (d[i + 3] ?? 0))) >>> 0; return s; };
  const p = Math.floor(Math.log2(names.length));
  const file = new Bytes().u32(0x10000).u16(names.length, 16 * 2 ** p, p, names.length * 16 - 16 * 2 ** p);
  let offset = 12 + names.length * 16;
  for (const tag of names) {
    const { data } = tables[tag];
    file.u8(...[...tag].map((c) => c.charCodeAt(0))).u32(sum(data), offset, data.length);
    offset += Math.ceil(data.length / 4) * 4;
  }
  const headAt = names.slice(0, names.indexOf('head')).reduce((n, t) => n + Math.ceil(tables[t].data.length / 4) * 4, file.data.length);
  for (const tag of names) file.data.push(...tables[tag].pad().data);
  const fix = (0xb1b0afba - sum(file.data)) >>> 0;
  [24, 16, 8, 0].forEach((shift, i) => { file.data[headAt + 8 + i] = (fix >>> shift) & 255; });
  return Buffer.from(file.data);
}

if (process.argv[1]?.endsWith('pixel-font.mjs')) {
  const font = buildFont();
  writeFileSync('packages/frontend/src/pixel/last-cross.ttf', font);
  console.log(`last-cross.ttf: ${charset().length} caracteres, ${font.length} bytes`);
}
