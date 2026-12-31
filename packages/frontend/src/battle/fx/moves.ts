/**
 * O que o poder faz no tabuleiro (SPEC-027 §2.4). `castMoves` anima a posição de antes: as peças
 * saem do papel. `actMoves` anima a de depois, partindo de onde cada coisa estava: anda no ar, cai,
 * amassa e levanta poeira. O tabuleiro em si nunca está errado: acabou a cena, sobra a posição.
 */

import { boardOrigins, cellOrigins } from '@ttt/shared/battle/techniques';
import type { GameState } from '@ttt/shared/domain';
import { LEAD_MS, SCENE_MS, castMs, type Scene } from '../scene';
import type { Crew } from './crew';

const CELLS = Array.from({ length: 9 }, (_, i) => i);
/**
 * Sombra da peça no papel (SPEC-039 §6): a cor da hora misturada com a tinta da própria peça. No alto
 * ela se afasta e clareia; perto do papel volta para baixo da peça e escurece.
 */
const drop = (y: number, force: number): string => `drop-shadow(${(y * 0.3).toFixed(1)}px ${y}px 0 color-mix(in srgb, var(--cast-ink, currentColor) 34%, rgb(var(--sh) / ${force})))`;
const HIGH = drop(15, 0.3);
const SHADE = drop(10, 0.42);
const NEAR = drop(3, 0.62);
const BARE = drop(0, 0);

const taken = (game: GameState, board: number, cell: number): boolean => (((game.x[board]! | game.o[board]!) >> cell) & 1) === 1;
const at = (offset: number, transform: string, filter = BARE, easing = 'linear'): Keyframe => ({ offset, transform, filter, easing, opacity: 1, zIndex: 5 });
const up = (dx = 0, dy = 0, scale = 1.28): string => `translate(${dx}px, calc(${dy}px - 26%)) scale(${scale})`;
const FLOOR = 'translate(0px, calc(0px - 0%)) scale(1)';

/** Voa de (dx, dy) até o lugar e despenca. O impacto é em `HIT` da duração. */
const HIT = 0.66;
const flight = (dx: number, dy: number, big: number): Keyframe[] => [
  at(0, up(dx, dy, big), SHADE, 'cubic-bezier(0.4, 0, 0.2, 1)'),
  at(0.5, up(0, 0, big), HIGH, 'cubic-bezier(0.6, 0, 1, 0.6)'),
  at(HIT, `translate(0px, calc(0px + 4%)) scale(${1 + (big - 1) * 0.7}, ${1 - (big - 1) * 0.9})`, NEAR),
  at(0.8, `translate(0px, calc(0px - 6%)) scale(${1 - (big - 1) * 0.25}, ${1 + (big - 1) * 0.35})`, NEAR),
  at(1, FLOOR),
];

/** Adianta ou segura a tinta que o React acabou de pôr na tela: carimbo de quadrante e risco da trinca. */
function retime(el: Element | null, ms: number | 'done'): void {
  if (el === null || el.getAnimations === undefined) return;
  for (const motion of el.getAnimations({ subtree: true })) {
    if (!('animationName' in motion)) continue; // só o CSS; os nossos têm hora própria
    // O brilho de onde jogar gira sem parar: não tem fim para adiantar.
    if (motion.effect?.getComputedTiming().iterations === Infinity) continue;
    if (ms === 'done') motion.finish();
    else motion.currentTime = -ms;
  }
}

function lift(crew: Crew, el: HTMLElement | null, wait: number, ms: number, scale: number): void {
  crew.play(el, [at(0, FLOOR, BARE, 'cubic-bezier(0.2, 0, 0, 1.4)'), at(0.7, up(0, 0, scale * 1.04), HIGH), at(1, up(0, 0, scale), SHADE)], ms, { delay: wait, fill: 'forwards' });
}

export function castMoves(crew: Crew, scene: Scene): void {
  const { use, before } = scene;
  if (use === null) return;
  const total = castMs(scene);
  const own = SCENE_MS[use.id].cast;
  const wait = total - own;

  const boards = boardOrigins(use);
  if (boards !== null) {
    boards.forEach((from, board) => from !== board && lift(crew, crew.quadrant(board), wait, own, 1.07));
    return;
  }
  if (!('board' in use)) return;
  const quadrant = crew.quadrant(use.board);
  const pieces = CELLS.filter((cell) => taken(before, use.board, cell));

  if (use.id === 'rotate' || use.id === 'shuffle' || use.id === 'gravity') {
    pieces.forEach((cell) => lift(crew, crew.glyph(use.board, cell), wait, own, 1.28));
  } else if (use.id === 'invert') {
    // Sobe e vira de lado: do outro lado está a marca do outro.
    pieces.forEach((cell, i) => crew.play(crew.glyph(use.board, cell), [at(0, 'translateY(0%) scale(1) rotateY(0deg)', BARE, 'ease-out'), at(0.55, 'translateY(-26%) scale(1.28) rotateY(0deg)', SHADE, 'ease-in'), at(1, 'translateY(-26%) scale(1.28) rotateY(90deg)', SHADE)], own - 60, { delay: wait + i * 10, fill: 'forwards' }));
  } else if (use.id === 'nibble') {
    // Três mordidas, cada uma leva um pedaço da peça.
    const bitten = ['inset(0 0 0 0)', 'inset(0 0 34% 0)', 'inset(0 32% 34% 0)', 'inset(50% 50% 50% 50%)'];
    const bites = [0.56, 0.68, 0.8];
    crew.play(crew.glyph(use.board, use.cell), [0, ...bites].map((offset, i) => ({ offset, clipPath: bitten[i]!, transform: i === 0 ? 'none' : `rotate(${i % 2 === 0 ? 9 : -9}deg)`, easing: 'steps(1, end)' })).concat({ offset: 1, clipPath: bitten[3]!, transform: 'none', easing: 'linear' }), total - LEAD_MS, { delay: LEAD_MS, fill: 'forwards' });
  } else if (use.id === 'paw') {
    // Duas cutucadas de aviso; na terceira a peça sai do lugar.
    const poke = (offset: number, turn: number, dy = 0, scale = 1): Keyframe => ({ offset, transform: `translateY(${dy}%) rotate(${turn}deg) scale(${scale})`, zIndex: 5 });
    crew.play(crew.glyph(use.board, use.cell), [poke(0, 0), poke(0.33, 0), poke(0.36, -14), poke(0.42, 5), poke(0.48, 0), poke(0.52, 18), poke(0.6, -6), poke(0.68, 0), poke(0.77, 0), poke(0.82, -24, -8, 1.1), poke(1, 0, -26, 1.28)], total - LEAD_MS, { delay: LEAD_MS, fill: 'forwards' });
  } else if (use.id === 'haunt') {
    // Escurece devagar, encolhe debaixo da mão e some: quem volta é a peça dela.
    const dusk = (offset: number, k: number, transform = 'none', opacity = 1): Keyframe => ({ offset, opacity, transform, filter: `brightness(${1 - k * 0.6}) hue-rotate(${Math.round(k * 50)}deg)`, zIndex: 5 });
    crew.play(crew.glyph(use.board, use.cell), [dusk(0, 0), dusk(0.3, 0.2, 'skewX(-6deg)'), dusk(0.44, 0.4, 'skewX(8deg) scale(1.04)'), dusk(0.58, 0.7, 'skewX(-12deg) scale(1.08)'), dusk(0.72, 0.9, 'scale(1.14)'), dusk(0.8, 1, 'scale(0.5, 0.3)'), dusk(0.84, 1, 'scale(0.2, 0.05)', 0), dusk(1, 1, 'scale(0.2, 0.05)', 0)], total - LEAD_MS, { delay: LEAD_MS, fill: 'forwards' });
  } else if (use.id === 'bomb') {
    // Tudo treme cada vez mais; no estouro, cada peça voa para um lado.
    pieces.forEach((cell) => {
      const [dx, dy] = [(cell % 3) - 1, Math.floor(cell / 3) - 1];
      const far = (n: number): string => `${(n === 0 ? 0.3 : n) * 460}%`;
      const jitter = Array.from({ length: 12 }, (_, i): Keyframe => ({ offset: 0.2 + i * 0.056, transform: `translate(${(i % 2 === 0 ? 1 : -1) * (i + 2) * 0.9}%, 0%) rotate(${(i % 2 === 0 ? 1 : -1) * i}deg)`, zIndex: 5 }));
      crew.play(crew.glyph(use.board, cell), [{ offset: 0, transform: 'translate(0%, 0%) rotate(0deg)', opacity: 1 }, ...jitter, { offset: 0.89, transform: 'translate(0%, 0%) rotate(0deg) scale(1)', opacity: 1 }, { offset: 1, transform: `translate(${far(dx)}, ${far(dy)}) rotate(${(dx + dy || 1) * 260}deg) scale(0.6)`, opacity: 0 }], total, { fill: 'forwards' });
    });
  } else if (use.id === 'erase') {
    // Some em faixas, no ritmo da borracha.
    const rubbed = [0.32, 0.44, 0.56, 0.68, 0.8, 0.9];
    crew.play(quadrant?.querySelector('.ttt-highlight--final') ?? null, [{ offset: 0, clipPath: 'inset(0% 0 0 0)', easing: 'steps(1, end)' }, ...rubbed.map((offset, i) => ({ offset, clipPath: `inset(${Math.round(((i + 1) / rubbed.length) * 100)}% 0 0 0)`, easing: 'steps(1, end)' })), { offset: 1, clipPath: 'inset(100% 0 0 0)' }], total - LEAD_MS, { delay: LEAD_MS, fill: 'forwards' });
  } else if (use.id === 'tear') {
    // Balança, solta e é arrancado da folha.
    const turn = (offset: number, transform: string, opacity = 1): Keyframe => ({ offset, transform, opacity, zIndex: 5 });
    crew.play(quadrant, [turn(0, 'none'), turn(0.2, 'rotate(-3deg) translateX(-3px)'), turn(0.35, 'rotate(4deg) translateX(4px)'), turn(0.5, 'rotate(-5deg) translateX(-4px)'), turn(0.62, 'rotate(6deg) scale(1.06)'), turn(1, 'translate(30px, -120px) rotate(38deg) scale(0.9)', 0)], own, { delay: wait, fill: 'forwards' });
    if (quadrant !== null) for (const k of [0.2, 0.35, 0.5, 0.64]) crew.after(wait + own * k, () => crew.debris.burst('scrap', crew.box(quadrant), k > 0.6 ? 26 : 5, k > 0.6 ? 5 : 2.5));
  }
}

/** Quando a peça ou o quadrante toca o papel, contando do início do `act`. */
export const impactMs = (scene: Scene | null): number => {
  if (scene === null) return 190;
  const { act } = SCENE_MS[scene.id];
  return scene.id === 'invert' ? act * 0.55 : scene.id === 'redirect' || scene.id === 'erase' || ['tear', 'nibble', 'bomb', 'lock', 'blank', 'stick', 'haunt'].includes(scene.id) ? 60 : act * 0.75 * HIT;
};

export function actMoves(crew: Crew, scene: Scene, after: GameState): void {
  const { use, before } = scene;
  if (use === null) return;
  const { act } = SCENE_MS[use.id];
  // A última peça cai junto com o fim; as outras, um pouco antes.
  const each = act * 0.75;
  const slack = act - each - 60;
  const land = (wait: number) => wait + each * HIT;

  const boards = boardOrigins(use);
  if (boards !== null) {
    const moved = CELLS.filter((board) => boards[board] !== board);
    const homes = CELLS.map((board) => crew.quadrant(board)).map((el) => (el === null ? null : crew.box(el)));
    moved.forEach((board, i) => {
      const [el, from, to] = [crew.quadrant(board), homes[boards[board]!], homes[board]];
      if (el === null || !from || !to) return;
      retime(el, 'done');
      const wait = (slack * i) / moved.length;
      crew.play(el, flight(from.x - to.x, from.y - to.y, 1.07), each, { delay: wait, fill: 'backwards' });
      crew.after(land(wait), () => crew.slam(el, i === moved.length - 1 ? 3 : 1.4));
    });
    return;
  }
  if (!('board' in use)) return;
  const quadrant = crew.quadrant(use.board);
  const pieces = CELLS.filter((cell) => taken(after, use.board, cell));

  if (use.id === 'rotate' || use.id === 'shuffle' || use.id === 'gravity') {
    const from = cellOrigins(before, use)!;
    pieces.forEach((cell, i) => {
      const [el, home, to] = [crew.glyph(use.board, cell), crew.cell(use.board, from[cell]!), crew.cell(use.board, cell)];
      if (el === null || home === null || to === null) return;
      const [a, b] = [crew.box(home), crew.box(to)];
      const wait = (slack * i) / pieces.length;
      crew.play(el, flight(a.x - b.x, a.y - b.y, 1.28), each, { delay: wait, fill: 'backwards' });
      crew.after(land(wait), () => crew.slam(to, i === pieces.length - 1 ? 1.8 : 0.5));
    });
  } else if (use.id === 'paw') {
    const [home, to] = [crew.cell(use.board, use.cell), crew.cell(use.to, use.cell)];
    if (home === null || to === null) return;
    const [a, b] = [crew.box(home), crew.box(to)];
    crew.play(crew.glyph(use.to, use.cell), flight(a.x - b.x, a.y - b.y, 1.28), each, { fill: 'backwards' });
    crew.after(land(0), () => crew.slam(to, 1.6));
  } else if (use.id === 'invert') {
    pieces.forEach((cell, i) => {
      crew.play(crew.glyph(use.board, cell), [at(0, 'translateY(-26%) scale(1.28) rotateY(-90deg)', SHADE, 'ease-out'), at(0.36, 'translateY(-30%) scale(1.3) rotateY(0deg)', SHADE, 'ease-in'), at(0.62, 'translateY(4%) scale(1.2, 0.74) rotateY(0deg)', NEAR), at(0.8, 'translateY(-6%) scale(0.93, 1.1) rotateY(0deg)'), at(1, 'translateY(0%) scale(1) rotateY(0deg)')], act * 0.88, { delay: i * 10, fill: 'backwards' });
      crew.after(act * 0.88 * 0.62 + i * 10, () => crew.slam(crew.cell(use.board, cell), i === pieces.length - 1 ? 1.8 : 0.4));
    });
  } else if (use.id === 'detour') {
    // Pegadas de poeira do destino antigo ao novo, e o novo pula.
    const old = before.activeBoard === null ? null : crew.quadrant(before.activeBoard);
    if (old === null || quadrant === null) return;
    const [a, b] = [crew.box(old), crew.box(quadrant)];
    CELLS.forEach((i) => crew.after(i * 45, () => crew.debris.dust({ x: a.x + ((b.x - a.x) * i) / 8, y: a.y + ((b.y - a.y) * i) / 8 - Math.sin((i / 8) * Math.PI) * 18 }, 10, 3)));
    bounce(crew, quadrant, 330, 2);
  } else if (use.id === 'stick' || use.id === 'haunt') {
    // A peça nova brota do papel: a goma estica e volta; a sombra sobe do chão.
    const grow = (offset: number, sx: number, sy: number, turn = 0): Keyframe => ({ offset, transform: `rotate(${turn}deg) scale(${sx}, ${sy})`, transformOrigin: '50% 100%', zIndex: 5 });
    crew.play(crew.glyph(use.board, use.cell), use.id === 'stick' ? [grow(0, 1.7, 0.3), grow(0.34, 0.8, 1.4, -5), grow(0.6, 1.2, 0.84, 4), grow(0.8, 0.94, 1.08), grow(1, 1, 1)] : [grow(0, 1.4, 0.05), grow(0.5, 0.9, 1.24), grow(0.76, 1.06, 0.94), grow(1, 1, 1)], act * 0.8, { fill: 'backwards' });
    crew.after(act * 0.4, () => crew.slam(crew.cell(use.board, use.cell), 1.6));
  } else if (use.id !== 'nibble') bounce(crew, quadrant, 0, use.id === 'redirect' || use.id === 'lock' ? 2.4 : use.id === 'bomb' ? 3 : 1.4);
}

/** O quadrante inteiro salta e cai no lugar. */
function bounce(crew: Crew, el: HTMLElement | null, wait: number, power: number): void {
  const frame = (offset: number, transform: string): Keyframe => ({ offset, transform, zIndex: 5 });
  crew.play(el, [frame(0, 'none'), frame(0.4, 'translateY(-14px) scale(1.06)'), frame(0.7, 'translateY(2px) scale(1.05, 0.93)'), frame(1, 'none')], 330, { delay: wait });
  crew.after(wait + 230, () => crew.slam(el, power));
}

/** Quadrante que acaba de fechar: a marca grande espera a peça cair e então carimba. */
export function closeMoves(crew: Crew, board: number, wait: number): void {
  const el = crew.quadrant(board);
  retime(el?.querySelector('.ttt-highlight--final') ?? null, wait);
  retime(el?.querySelector('.ttt-winline') ?? null, wait);
  crew.after(wait + 170, () => crew.slam(el, 2.4));
}
