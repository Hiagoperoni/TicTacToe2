/** Contrarregra das cenas: acha as peças no palco, agenda quedas e desfaz tudo ao sair (SPEC-027 §2.4). */

import { hushSfx, sfx } from '../../audio/foley';
import type { Debris, Point } from './debris';
import type { ScarKind } from './scars';
import { BIT_SFX } from './score';
import { palette } from '../../characters/palette';
import { lightColor, troupe } from './troupe';

export interface Box extends Point {
  readonly w: number;
  readonly h: number;
}

export class Crew {
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();
  private readonly running = new Set<Animation>();

  constructor(
    readonly stage: HTMLElement,
    private readonly layer: HTMLElement,
    readonly debris: Debris,
    private readonly pace: number,
    private readonly mark: ((kind: ScarKind, u: number, v: number, r: number) => void) | null = null,
  ) {
    debris.onLight = (at, radius, color, ms, wait) => this.glow(at, radius, color, ms, wait);
    debris.onSound = (bit, power, x, wait) => sfx(BIT_SFX[bit], { gain: 0.14 + power * 0.5, pan: x * 2 - 1, waitMs: wait * this.pace });
  }

  /** Meio e tamanho de um elemento, nas medidas da camada de efeitos. */
  box(el: Element): Box {
    const [r, base] = [el.getBoundingClientRect(), this.layer.getBoundingClientRect()];
    return { x: r.left - base.left + r.width / 2, y: r.top - base.top + r.height / 2, w: r.width, h: r.height };
  }

  board(): HTMLElement {
    return this.stage.querySelector<HTMLElement>('.ttt-board__grid') ?? this.stage;
  }

  quadrant(board: number): HTMLElement | null {
    return this.stage.querySelector(`.ttt-quadrant[data-board="${board}"]`);
  }

  cell(board: number, cell: number): HTMLElement | null {
    return this.stage.querySelector(`.ttt-cell[data-board="${board}"][data-cell="${cell}"]`);
  }

  glyph(board: number, cell: number): HTMLElement | null {
    return this.cell(board, cell)?.querySelector('.ttt-cell__glyph') ?? null;
  }

  after(ms: number, run: () => void): void {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      run();
    }, ms * this.pace);
    this.timers.add(timer);
  }

  /** Navegador antigo e jsdom não têm `animate`: o tabuleiro já está certo sem ele. */
  play(el: Element | null, frames: Keyframe[], duration: number, options: KeyframeAnimationOptions = {}): void {
    const motion = el?.animate?.(frames, { ...options, duration: duration * this.pace, delay: ((options.delay as number | undefined) ?? 0) * this.pace });
    if (motion === undefined) return;
    this.running.add(motion);
    motion.onfinish = () => {
      if (options.fill === undefined) this.running.delete(motion);
    };
  }

  shake(power: number): void {
    // Golpe forte também empurra a câmera para dentro e segura um instante, antes de soltar.
    const push = power >= 3 ? power * 0.006 : 0;
    const at = (x: number, y: number, k: number): Keyframe => ({ transform: `translate(${x * power}px, ${y * power}px) rotate(${x * power * 0.09}deg) scale(${1 + push * k})` });
    this.play(this.stage, [at(0, 0, 0), at(-1, 2, 1), at(1.5, -1, 0.8), at(-1, 1, 0.55), at(0.6, -0.6, 0.3), at(-0.3, 0.3, 0.1), at(0, 0, 0)], 190 + power * 55);
    if (power >= 0.8) sfx(power >= 4.5 ? 'boom' : power >= 2 ? 'thud' : 'tap', { gain: Math.min(1, 0.2 + power * 0.14) });
    if (power >= 4.5) this.hold(70);
  }

  /** Congela a cena um instante no impacto: é o que dá peso. */
  private hold(ms: number): void {
    const still = [...this.running].filter((m) => m.playState === 'running');
    still.forEach((m) => m.pause());
    setTimeout(() => still.forEach((m) => m.playState === 'paused' && m.play()), ms * this.pace);
  }

  /** Clarão que se abre no ponto, em degraus, e ilumina quem está perto. */
  /** `tint`: letra da paleta dos desenhos ou uma cor pronta. */
  glow(at: Point, radius: number, tint: string, ms: number, wait = 0): void {
    const color = tint.length === 1 ? lightColor(palette(tint)[tint], this.stage) : tint;
    troupe.glow(at, radius, color, ms * this.pace, wait * this.pace);
    if (wait > 0) this.after(wait, () => this.flash(at, radius, color, ms));
    else this.flash(at, radius, color, ms);
  }

  private flash({ x, y }: Point, radius: number, color: string, ms: number): void {
    if (this.layer.querySelectorAll('.fx-glow').length > 7) return;
    const el = document.createElement('i');
    el.className = 'fx-glow';
    el.style.cssText = `left:${x}px;top:${y}px;width:${radius * 2}px;height:${radius * 2}px;--glow:${color}`;
    this.layer.append(el);
    this.play(el, [{ opacity: 0.85, transform: 'translate(-50%, -50%) scale(0.35)' }, { offset: 0.25, opacity: 0.7, transform: 'translate(-50%, -50%) scale(1)' }, { opacity: 0, transform: 'translate(-50%, -50%) scale(1.15)' }], ms, { easing: 'steps(9)', fill: 'forwards' });
    setTimeout(() => el.remove(), ms * this.pace + 40);
  }

  /** Marca que fica no tabuleiro até o fim da luta. `size`: raio em lados do tabuleiro. */
  scar(kind: ScarKind, at: Point, size: number): void {
    const board = this.box(this.board());
    const [u, v] = [(at.x - board.x) / board.w + 0.5, (at.y - board.y) / board.h + 0.5];
    if (u > -0.05 && u < 1.05 && v > -0.05 && v < 1.05) this.mark?.(kind, u, v, size);
  }

  /** Toda peça do tabuleiro balança no vento e volta. */
  sway(dir: number, ms: number, wait: number, power = 1): void {
    const glyphs = this.stage.querySelectorAll('.ttt-cell__glyph:has(.ttt-mark)');
    const lean = (offset: number, k: number): Keyframe => ({ offset, transform: `translateX(${dir * k * 5 * power}px) skewX(${-dir * k * 16 * power}deg) rotate(${dir * k * 7 * power}deg)` });
    glyphs.forEach((el, i) => this.play(el, [lean(0, 0), lean(0.15, 0.6), lean(0.3, 1), lean(0.42, 0.6), lean(0.55, 1.2), lean(0.68, 0.7), lean(0.82, 1.3), lean(0.92, -0.4), lean(1, 0)], ms * 0.85, { delay: wait + ((i * 37) % 100) * ms * 0.0015 }));
  }

  /** Impacto no chão: poeira embaixo de quem caiu, e o tabuleiro treme se for pesado. */
  slam(el: Element | null, power: number): void {
    if (el === null) return;
    const { x, y, w, h } = this.box(el);
    this.debris.dust({ x, y: y + h * 0.4 }, w, Math.round(5 + power * 5));
    if (power >= 1) this.shake(power);
  }

  cancel(): void {
    hushSfx();
    this.debris.forget();
    this.timers.forEach(clearTimeout);
    this.timers.clear();
    this.running.forEach((motion) => motion.cancel());
    this.running.clear();
  }
}
