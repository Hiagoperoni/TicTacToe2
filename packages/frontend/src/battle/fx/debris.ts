/**
 * Pedaços no ar (SPEC-027 §2.4): poeira, moedas, cacos e o próprio inimigo se desfazendo.
 * Um canvas só para a luta inteira, que para de rodar quando nada mais se move.
 */

import { palette } from '../../characters/palette';
import { BITS, type BitId } from './bits';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  readonly gravity: number;
  readonly drag: number;
  /** Quadros até sumir; negativo em `age` é espera. */
  readonly life: number;
  age: number;
  readonly size: number;
  readonly frames: readonly (readonly string[])[] | null;
  readonly color: string;
  /** Pedaço de um desenho: enquanto espera a vez, fica parado no lugar em vez de sumir. */
  readonly waits?: true;
  /** Destino de quem voa para algum lugar. */
  readonly to?: { readonly x: number; readonly y: number; readonly x0: number; readonly y0: number; readonly bow: number };
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** Como o inimigo se desfaz. */
export type Breakup = 'burst' | 'spin' | 'shatter' | 'melt' | 'rub' | 'flutter' | 'rush';

const DUST = ['O', 'o', 'S'] as const;
const STEP_MS = 1000 / 60;
const LIMIT = 1_600;
/** Pedaços que brilham: quando são muitos, iluminam a cena. */
const GLOWING: Readonly<Partial<Record<BitId, string>>> = { spark: 'y', flame: 'g', coin: 'g', shard: 'c' };
const spread = (n: number): number => (Math.random() - 0.5) * n;

export class Debris {
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly colors = new Map<string, string>();
  private live: Particle[] = [];
  private frame = 0;
  private last = 0;
  private readonly unit: number;
  /** Todo anel de impacto também acende: a luz é de quem ouve. */
  onLight: ((at: Point, radius: number, color: string, ms: number, wait: number) => void) | null = null;

  /** Todo punhado que voa também soa: `power` de 0 a 1, `x` de 0 a 1 na tela. */
  onSound: ((bit: BitId, power: number, x: number, wait: number) => void) | null = null;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
    const u = typeof getComputedStyle === 'function' ? parseFloat(getComputedStyle(canvas).getPropertyValue('--u')) : NaN;
    this.unit = Number.isFinite(u) ? u : 2;
  }

  /** Tamanho do pixel do que voa pela tela: cresce com ela, senão some no monitor. */
  private get flying(): number {
    return this.unit * (this.canvas.clientWidth > 700 ? 1.6 : 1.1) * (0.8 + Math.random() * 0.7);
  }

  /** Poeira que se abre para os lados a partir do chão de quem caiu. */
  dust({ x, y }: Point, width: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const side = count === 1 ? 0 : (i / (count - 1)) * 2 - 1 + spread(0.5);
      this.add({ x: x + side * width * 0.46, y: y + spread(6 + width * 0.12), vx: side * (0.7 + width / 90) + spread(0.5), vy: -0.2 - Math.random() * 1.3, gravity: -0.004, drag: 0.93, life: 20 + Math.random() * 24, age: -Math.random() * 5, size: this.unit * (1 + Math.random() * 2.4 + Math.min(1.4, width / 130)), frames: null, color: this.color(DUST[i % 3]!) });
    }
  }

  burst(bit: BitId, { x, y }: Point, count: number, power = 3, wait = 0): void {
    const { frames, gravity } = BITS[bit];
    if (count >= 5) this.onSound?.(bit, Math.min(1, count / 28), x / (this.canvas.clientWidth || 1), wait);
    if (GLOWING[bit] !== undefined && count >= 10) this.onLight?.({ x, y }, 40 + count * 5, this.color(GLOWING[bit]!), 380, wait);
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + spread(0.7);
      const speed = power * (0.45 + Math.random() * 0.8);
      const flat = bit === 'dash';
      this.add({ x: x + spread(10), y: y + (flat ? spread(70) : spread(10)), vx: flat ? power * 3 * (0.6 + Math.random()) : Math.cos(angle) * speed, vy: flat ? 0 : Math.sin(angle) * speed - power * 0.45, gravity, drag: flat ? 1 : 0.985, life: 46 + Math.random() * 34, age: -wait / STEP_MS - Math.random() * 4, size: this.flying, frames, color: '' });
    }
  }

  /** Vento de um lado a outro da tela, em riscos e no que ele carrega. `dir`: 1 = para a direita. */
  gust(bit: BitId, dir: number, count: number, ms: number, wait = 0): void {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    this.onSound?.(bit, Math.min(0.9, count / 40), dir > 0 ? 0.2 : 0.8, wait);
    for (let i = 0; i < count; i++) {
      const vx = dir * (w / 60) * (0.8 + Math.random() * 0.9);
      this.add({ x: (dir > 0 ? 0 : w) - dir * 40, y: Math.random() * h, vx, vy: spread(1.2), gravity: spread(0.05), drag: 1, life: (w + 80) / Math.abs(vx), age: -(wait + (i / count) * ms) / STEP_MS, size: this.flying, frames: BITS[bit].frames, color: '' });
    }
  }

  /** Chove de cima da tela inteira. */
  rain(bit: BitId, count: number, ms: number, wait = 0): void {
    const { clientWidth: w } = this.canvas;
    for (let i = 0; i < 3; i++) this.onSound?.(bit, 0.4, 0.3 + i * 0.2, wait + (ms * i) / 3);
    for (let i = 0; i < count; i++) {
      this.add({ x: Math.random() * w, y: -20, vx: spread(1), vy: 2 + Math.random() * 3, gravity: 0.12, drag: 1, life: 80, age: -(wait + (i / count) * ms) / STEP_MS, size: this.flying, frames: BITS[bit].frames, color: '' });
    }
  }

  /** Vêm das bordas da tela para um ponto só. */
  flock(bit: BitId, to: Point, count: number, ms: number, gap: number, wait = 0): void {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    for (let i = 0; i < count; i++) {
      const k = Math.random();
      const from = [{ x: k * w, y: -16 }, { x: w + 16, y: k * h }, { x: k * w, y: h + 16 }, { x: -16, y: k * h }][i % 4]!;
      this.add({ x: from.x, y: from.y, vx: 0, vy: 0, gravity: 0, drag: 1, life: ms / STEP_MS, age: -(wait + i * gap) / STEP_MS, size: this.flying, frames: BITS[bit].frames, color: '', to: { x: to.x + spread(30), y: to.y + spread(30), x0: from.x, y0: from.y, bow: spread(220) } });
    }
  }

  /** Risco que se desenha ao longo dos pontos e fica um instante na tela. */
  draw(points: readonly Point[], letter: string, ms: number, thick = 2, wait = 0, stay = 40): void {
    const lengths = points.slice(1).map((b, i) => Math.hypot(b.x - points[i]!.x, b.y - points[i]!.y));
    const total = lengths.reduce((a, b) => a + b, 0) || 1;
    const size = this.unit * thick;
    let done = 0;
    lengths.forEach((length, i) => {
      const [a, b] = [points[i]!, points[i + 1]!];
      for (let d = 0; d < length; d += size * 0.8) {
        const when = (wait + ((done + d) / total) * ms) / STEP_MS;
        this.add({ x: a.x + ((b.x - a.x) * d) / length, y: a.y + ((b.y - a.y) * d) / length, vx: 0, vy: 0, gravity: 0, drag: 1, life: ms / STEP_MS - when + wait / STEP_MS + stay, age: -when, size, frames: null, color: this.color(letter) });
      }
      done += length;
    });
  }

  /** Anel de impacto que se abre a partir de um ponto. */
  ring({ x, y }: Point, radius: number, letter: string, wait = 0): void {
    this.onLight?.({ x, y }, radius * 1.5, this.color(letter === 'k' || letter === 'n' ? 'l' : letter), 420, wait);
    const count = 36;
    for (let i = 0; i < count; i++) {
      const [cos, sin] = [Math.cos((Math.PI * 2 * i) / count), Math.sin((Math.PI * 2 * i) / count)];
      const speed = radius * 0.1;
      this.add({ x: x + cos * radius * 0.25, y: y + sin * radius * 0.25, vx: cos * speed, vy: sin * speed, gravity: 0, drag: 0.89, life: 26, age: -wait / STEP_MS, size: this.unit * 2.5, frames: null, color: this.color(letter) });
    }
  }

  /** A cena foi embora: o que ainda ia aparecer não aparece mais. */
  forget(): void {
    this.live = this.live.filter((p) => p.age > -8);
  }

  /** Voam em arco de um ponto a outro, um atrás do outro. */
  stream(bit: BitId, from: Point, to: Point, count: number, ms = 420, gap = 34, wait = 0): void {
    for (let i = 0; i < Math.min(4, count / 5); i++) this.onSound?.(bit, 0.3, from.x / (this.canvas.clientWidth || 1), wait + i * gap * 5);
    for (let i = 0; i < count; i++) {
      this.add({ x: from.x, y: from.y, vx: 0, vy: 0, gravity: 0, drag: 1, life: ms / STEP_MS, age: -(wait + i * gap) / STEP_MS, size: this.flying, frames: BITS[bit].frames, color: '', to: { x: to.x + spread(14), y: to.y + spread(10), x0: from.x + spread(26), y0: from.y + spread(26), bow: 24 + Math.random() * 40 } });
    }
  }

  /** O desenho vira pedaços com as próprias cores. `center` é o meio dele na tela. */
  breakup(rows: readonly string[], center: Point, width: number, how: Breakup): void {
    const side = rows.length;
    const px = width / side;
    const chunk = how === 'shatter' ? 3 : 1;
    for (let r = 0; r < side; r += chunk) for (let c = 0; c < side; c += chunk) {
      const piece = rows.slice(r, r + chunk).map((row) => row.slice(c, c + chunk));
      if (!piece.some((row) => /[^.]/.test(row))) continue;
      const [dx, dy] = [(c + chunk / 2) / side - 0.5, (r + chunk / 2) / side - 0.5];
      const base = { x: center.x + dx * width, y: center.y + dy * width, size: px, frames: [piece], color: '', drag: 0.985, life: 52 + Math.random() * 26, age: -Math.random() * 3 };
      const jump = 5 + Math.random() * 3;
      const shapes: Readonly<Record<Breakup, Partial<Particle>>> = {
        burst: { vx: dx * jump * 1.7, vy: dy * jump * 1.7 - 2, gravity: 0.17 },
        spin: { vx: -dy * 15 + dx * 4, vy: dx * 15 + dy * 4, gravity: 0.03, drag: 0.965 },
        shatter: { vx: dx * jump * 1.2, vy: dy * 3 - 1.6, gravity: 0.22 },
        melt: { vx: spread(0.4), vy: 0.2, gravity: 0.09 + Math.random() * 0.12, age: -(0.5 - dy) * 26 },
        rub: { vx: spread(3) + 1.4, vy: -0.6, gravity: 0.15, age: -(dy + 0.5) * 38 },
        flutter: { vx: dx * 4 + spread(1.5), vy: -1.6 - Math.random() * 1.6, gravity: 0.03, drag: 0.97 },
        rush: { vx: 5 + Math.random() * 9, vy: spread(0.5), gravity: 0.01, drag: 0.99, age: -(0.5 - dx) * 22 },
      };
      this.add({ vx: 0, vy: 0, gravity: 0.15, waits: true, ...base, ...shapes[how] });
    }
  }

  dispose(): void {
    cancelAnimationFrame(this.frame);
    this.live = [];
    this.frame = 0;
  }

  /** `var(--px-…)` só vale no CSS: o canvas precisa da cor pronta. */
  private color(letter: string): string {
    let found = this.colors.get(letter);
    if (found === undefined) {
      const token = /--[\w-]+/.exec(palette(letter)[letter] ?? '')?.[0];
      found = (token === undefined ? '' : getComputedStyle(this.canvas).getPropertyValue(token).trim()) || '#2b2136';
      this.colors.set(letter, found);
    }
    return found;
  }

  private add(p: Particle): void {
    if (this.ctx === null || this.live.length >= LIMIT) return;
    this.live.push(p);
    if (this.frame !== 0) return;
    const { clientWidth: w, clientHeight: h } = this.canvas;
    Object.assign(this.canvas, { width: w, height: h });
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number): void => {
    const ctx = this.ctx!;
    // Tela lenta anda o mesmo tempo em menos quadros; aba parada não dá salto.
    const dt = Math.min(3, (now - this.last) / STEP_MS);
    this.last = now;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.live = this.live.filter((p) => {
      p.age += dt;
      if (p.age < 0) {
        if (p.waits) this.paint(ctx, p);
        return true;
      }
      if (p.age >= p.life) return false;
      this.move(p, dt);
      this.paint(ctx, p);
      return true;
    });
    ctx.globalAlpha = 1;
    this.frame = this.live.length > 0 ? requestAnimationFrame(this.tick) : 0;
  };

  private move(p: Particle, dt: number): void {
    if (p.to !== undefined) {
      const k = (p.age / p.life) ** 1.5;
      p.x = p.to.x0 + (p.to.x - p.to.x0) * k;
      p.y = p.to.y0 + (p.to.y - p.to.y0) * k - Math.sin(k * Math.PI) * p.to.bow;
      return;
    }
    p.vy += p.gravity * dt;
    p.vx *= p.drag ** dt;
    p.vy *= p.drag ** dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }

  private paint(ctx: CanvasRenderingContext2D, p: Particle): void {
    const k = Math.max(0, p.age / p.life);
    // Some em degraus, como o resto do pixel art.
    ctx.globalAlpha = k < 0.55 ? 1 : k < 0.75 ? 0.7 : k < 0.9 ? 0.4 : 0.2;
    if (p.frames === null) {
      const size = Math.round((p.size * (0.7 + Math.sin(k * Math.PI) * 0.9)) / this.unit) * this.unit;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - size / 2), Math.round(p.y - size / 2), size, size);
      return;
    }
    const rows = p.frames[Math.floor(Math.max(0, p.age) / 5) % p.frames.length]!;
    const [left, top] = [p.x - (rows[0]!.length * p.size) / 2, p.y - (rows.length * p.size) / 2];
    const px = Math.ceil(p.size);
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (row[x] === '.') continue;
        ctx.fillStyle = this.color(row[x]!);
        ctx.fillRect(Math.round(left + x * p.size), Math.round(top + y * p.size), px, px);
      }
    });
  }
}
