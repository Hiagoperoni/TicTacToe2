/** Contrarregra das cenas: acha as peças no palco, agenda quedas e desfaz tudo ao sair (SPEC-027 §2.4). */

import type { Debris, Point } from './debris';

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
  ) {}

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
    const at = (x: number, y: number): Keyframe => ({ transform: `translate(${x * power}px, ${y * power}px)` });
    this.play(this.stage, [at(0, 0), at(-1, 2), at(1.5, -1), at(-1, 1), at(0.5, -0.5), at(0, 0)], 170 + power * 45, { easing: 'steps(6)' });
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
    this.debris.forget();
    this.timers.forEach(clearTimeout);
    this.timers.clear();
    this.running.forEach((motion) => motion.cancel());
    this.running.clear();
  }
}
