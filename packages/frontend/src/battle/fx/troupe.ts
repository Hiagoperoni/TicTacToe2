/**
 * O elenco em movimento (SPEC-030 §2.3). O caminho de cada ator é uma animação do navegador; aqui,
 * a cada quadro, o corpo reage a ele: verga com a velocidade, passa do ponto e volta, estica na
 * queda, respira parado, recebe a luz das explosões e deixa sombra no chão e rastro no ar.
 */

import type { Point } from './debris';
import { colorOf, dye, rasterOf, rgbOf, type Raster } from './raster';
import { AGES, blend, css, opposite, paintDrop, paintFall, type Drop, type Fall } from './shade';

/** Subpixels por ponto do desenho: o pixel continua quadrado e o movimento não anda aos pulos. */
const FINE = 4;
/** Folga em volta, para o corpo vergar sem ser cortado. */
export const MARGIN = 0.4;
/** Ponto do chão guardado no elemento do ator, em pixels da camada. */
export const FLOOR_KEY = 'floor';

interface Actor {
  readonly canvas: HTMLCanvasElement;
  readonly host: HTMLElement;
  readonly ctx: CanvasRenderingContext2D;
  readonly raster: Raster;
  /** 0 = objeto duro; 1 = corpo mole. */
  readonly soft: number;
  readonly phase: number;
  x: number;
  y: number;
  /** Inclinação e esticada, e a velocidade de cada uma. */
  bend: number;
  bendV: number;
  long: number;
  longV: number;
  /** Altura do voo de quem não tem chão marcado, de 0 a 1. */
  lift: number;
  seen: boolean;
  /** Onde ficou a última marca do rastro. */
  mark: Point;
  /** Assinatura do último quadro: parado, não redesenha. */
  last: string;
}
interface Light extends Point {
  readonly r: number;
  readonly color: string;
  readonly until: number;
  readonly from: number;
}
interface Ghost {
  readonly raster: Raster;
  readonly matrix: DOMMatrix;
  readonly w: number;
  readonly from: number;
}

const GHOST_MS = 230;
/** Distância entre duas marcas do rastro, em corpos. */
const GHOST_GAP = 0.16;
const clamp = (v: number, max: number): number => Math.max(-max, Math.min(max, v));

class Troupe {
  private readonly actors = new Set<Actor>();
  private lights: Light[] = [];
  private ghosts: Ghost[] = [];
  private ground: CanvasRenderingContext2D | null = null;
  private frame = 0;
  private last = 0;
  private dirty = false;
  /** Para onde a luz da janela empurra as sombras do cenário (`--cast`). */
  private slope = 1;

  /** O chão é um canvas só, atrás de todo mundo: sombras e rastros. */
  setGround(canvas: HTMLCanvasElement | null): void {
    this.ground = canvas?.getContext?.('2d') ?? null;
  }

  join(canvas: HTMLCanvasElement, host: HTMLElement, rows: readonly string[], palette: Readonly<Record<string, string>>, soft: number): () => void {
    dye(host);
    const [ctx, raster] = [canvas.getContext?.('2d') ?? null, rasterOf(rows, palette, canvas)];
    if (ctx === null || raster === null) return () => undefined;
    const side = Math.round(raster.size * FINE * (1 + MARGIN * 2));
    canvas.width = canvas.height = side;
    ctx.imageSmoothingEnabled = false;
    const actor: Actor = { canvas, host, ctx, raster, soft, phase: Math.random() * 6, x: 0, y: 0, bend: 0, bendV: 0, long: 0, longV: 0, lift: 0, seen: false, mark: { x: 0, y: 0 }, last: '' };
    this.actors.add(actor);
    // O recorte rente ao corpo (CSS) também leva a cor dele.
    host.style.setProperty('--shade', css(blend(raster.tones.body, raster.tones.core, 0.35), 0.5));
    this.slope = parseFloat(getComputedStyle(host).getPropertyValue('--cast')) || 1;
    this.paint(actor, 0, []);
    this.wake();
    return () => void this.actors.delete(actor);
  }

  glow({ x, y }: Point, r: number, color: string, ms: number, wait = 0): void {
    const now = performance.now();
    this.lights.push({ x, y, r, color, from: now + wait, until: now + wait + ms });
    this.wake();
  }

  private wake(): void {
    if (this.frame !== 0) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.last) / 1000));
    this.last = now;
    this.lights = this.lights.filter((l) => l.until > now);
    this.ghosts = this.ghosts.filter((g) => now - g.from < GHOST_MS);
    const [shades, drops]: [Fall[], Drop[]] = [[], []];
    for (const actor of this.actors) this.live(actor, now, dt, shades, drops);
    this.paintGround(now, shades, drops);
    this.frame = this.actors.size > 0 || this.lights.length > 0 || this.dirty ? requestAnimationFrame(this.tick) : 0;
  };

  private live(a: Actor, now: number, dt: number, shades: Fall[], drops: Drop[]): void {
    const style = getComputedStyle(a.host);
    const shown = style.display !== 'none' && Number(style.opacity) > 0.02 && style.transform !== 'none' && getComputedStyle(a.canvas).opacity !== '0';
    if (!shown) {
      a.seen = false;
      return;
    }
    const m = new DOMMatrix(style.transform);
    const w = a.host.offsetWidth || 1;
    const turn = Math.atan2(m.b, m.a);
    const [scaleX, scaleY] = [Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)];
    // A origem do transform é o meio do elemento.
    const [x, y] = [m.e + w / 2, m.f + w / 2];
    if (!a.seen) Object.assign(a, { x, y, seen: true, mark: { x, y } });
    const [vx, vy] = [(x - a.x) / dt / w, (y - a.y) / dt / w];
    Object.assign(a, { x, y });
    const jump = Math.abs(vx) > 60 || Math.abs(vy) > 60;
    const [cos, sin] = [Math.cos(-turn), Math.sin(-turn)];
    const flip = m.a * m.d - m.b * m.c < 0 ? -1 : 1;
    const [lx, ly] = jump ? [0, 0] : [(vx * cos - vy * sin) * flip, vx * sin + vy * cos];
    // Molas: perseguem a velocidade e passam do ponto quando ela some.
    const [bend, long] = [clamp(-lx * 0.075, 0.42) * a.soft, clamp(Math.abs(ly) * 0.05 - Math.abs(lx) * 0.018, 0.24) * a.soft];
    const steps = Math.ceil(dt / 0.008);
    for (let i = 0; i < steps; i++) {
      const h = dt / steps;
      a.bendV += ((bend - a.bend) * 260 - a.bendV * 13) * h;
      a.bend += a.bendV * h;
      a.longV += ((long - a.long) * 320 - a.longV * 14) * h;
      a.long += a.longV * h;
    }
    const near = this.lights.filter((l) => l.from <= now && Math.hypot(l.x - x, l.y - y) < l.r * 1.6 + w * 0.5);
    this.paint(a, now, near.map((l) => ({ ...l, x: l.x - x, y: l.y - y })), turn);

    const speed = Math.hypot(vx, vy);
    if (!jump && speed > 3 && this.ghosts.length < 40 && Math.hypot(x - a.mark.x, y - a.mark.y) > w * GHOST_GAP) {
      this.ghosts.push({ raster: a.raster, matrix: m, w, from: now });
      a.mark = { x, y };
    }
    const line = parseFloat(a.host.dataset[FLOOR_KEY] ?? '');
    const fade = Number(style.opacity);
    // Ferramenta voando por cima do papel faz sombra no papel, não no chão lá embaixo.
    if (!Number.isFinite(line) || a.soft < 0.5) {
      // Descola rápido e assenta devagar: o olho acompanha a sombra chegando.
      const lift = jump ? 0 : Math.min(1, speed / 7);
      a.lift += (lift - a.lift) * Math.min(1, dt * (lift > a.lift ? 16 : 11));
      drops.push({ matrix: m, w, lift: a.lift, slope: this.slope, fade, blot: a.raster.blot });
      return;
    }
    // Deitado, a altura do corpo é a largura dele; e quem corre para baixo leva o chão junto.
    const { foot: heel, base, tones, cast, mirror } = a.raster;
    const stand = Math.max(0, Math.cos(turn)) * (heel - 0.5) * 2 + (1 - Math.max(0, Math.cos(turn))) * 0.94;
    const foot = y + (w * (Math.abs(Math.cos(turn)) * scaleY + Math.abs(Math.sin(turn)) * scaleX) * stand) / 2;
    const floor = Math.max(line, foot);
    const k = 1 - Math.min(1, (floor - foot) / (w * 1.1));
    if (k <= 0) return;
    // Cada clarão perto faz a própria sombra, do outro lado e na cor que falta nele.
    const kicks = near.slice(-2).map((l) => {
      const power = 1 - (now - l.from) / (l.until - l.from);
      return { lean: clamp(((x - l.x) / (l.r + w)) * 1.5, 1.1), power, color: opposite(rgbOf(l.color)) };
    });
    // O corpo verga e a sombra verga com ele.
    shades.push({ x, floor, w: w * scaleX, flip, near: k, lean: clamp(this.slope * 0.16 - a.bend * flip * 0.9, 0.7), long: clamp(a.long, 0.3), fade, base, kicks, tones, cast, mirror });
  }

  private paint(a: Actor, now: number, lights: readonly Light[], turn = 0): void {
    const { ctx, raster, soft } = a;
    const [n, side] = [raster.size, a.canvas.width];
    const t = now / 1000 + a.phase;
    const breath = Math.sin(t * 4.4) * 0.016 * soft;
    const sway = Math.sin(t * 2.1) * 0.014 * soft;
    const long = 1 + a.long + breath;
    const wide = 1 / Math.sqrt(Math.max(0.6, long));
    const sign = `${Math.round((a.bend + sway) * n * FINE)}|${Math.round(long * n * FINE)}|${lights.length > 0 ? now : 0}`;
    if (sign === a.last) return;
    a.last = sign;
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, side, side);
    const foot = side / 2 + (n * FINE) / 2;
    const w = Math.round(n * FINE * wide);
    let below = Math.round(foot);
    for (let y = n - 1; y >= 0; y--) {
      const h = (n - y) / n;
      const top = Math.round(foot - (n - y) * FINE * long);
      const dx = (a.bend * h ** 1.7 + sway * h) * n * FINE;
      ctx.drawImage(raster.lit, 0, y, n, 1, Math.round(side / 2 - w / 2 + dx), top, w, below - top);
      below = top;
    }
    ctx.globalCompositeOperation = 'source-atop';
    for (const { x, y, r, color, from, until } of lights) {
      // A luz pega o lado do corpo que está virado para ela.
      const [d, k] = [Math.hypot(x, y) || 1, 1 - (now - from) / (until - from)];
      const [ux, uy] = [(x * Math.cos(-turn) - y * Math.sin(-turn)) / d, (x * Math.sin(-turn) + y * Math.cos(-turn)) / d];
      const g = ctx.createLinearGradient(side / 2 + (ux * n * FINE) / 2, side / 2 + (uy * n * FINE) / 2, side / 2 - (ux * n * FINE) / 3, side / 2 - (uy * n * FINE) / 3);
      g.addColorStop(0, color);
      g.addColorStop(1, 'transparent');
      ctx.globalAlpha = Math.min(0.75, k * (1.1 - Math.min(0.8, d / (r * 2.4))));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, side, side);
    }
  }

  private paintGround(now: number, shades: readonly Fall[], drops: readonly Drop[]): void {
    const ctx = this.ground;
    const busy = shades.length > 0 || drops.length > 0 || this.ghosts.length > 0;
    if (ctx === null || (!busy && !this.dirty)) {
      this.dirty = false;
      return;
    }
    const { canvas } = ctx;
    const [w, h] = [Math.ceil(canvas.clientWidth / 2), Math.ceil(canvas.clientHeight / 2)];
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    for (const drop of drops) paintDrop(ctx, drop);
    for (const shade of shades) paintFall(ctx, shade);
    ctx.imageSmoothingEnabled = false;
    for (const g of this.ghosts) {
      const age = (now - g.from) / GHOST_MS;
      ctx.globalAlpha = 0.62 * (1 - age * 0.7);
      const { a, b, c, d, e, f } = g.matrix;
      ctx.setTransform(a / 2, b / 2, c / 2, d / 2, (e + g.w / 2) / 2, (f + g.w / 2) / 2);
      ctx.drawImage(g.raster.echoes[Math.min(AGES - 1, Math.floor(age * AGES))]!, -g.w / 2, -g.w / 2, g.w, g.w);
    }
    this.dirty = busy;
  }
}

export const troupe = new Troupe();
export const lightColor = (letterColor: string | undefined, el: Element): string => colorOf(letterColor, el);
