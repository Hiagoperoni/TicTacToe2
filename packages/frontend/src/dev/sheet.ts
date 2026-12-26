/**
 * Quadro a quadro (SPEC-030 §2.6): `await lab.sheet('agiota', 'chefe perde')` no console toca a cena
 * com um relógio de mentira e cola os momentos lado a lado, para conferir o movimento numa imagem só.
 */

import type { EnemyId, FoeRank } from '@ttt/shared/contracts';
import { flushSync } from 'react-dom';
import type { LabScene } from './scenes';

interface Take {
  readonly foe: EnemyId;
  readonly rank: FoeRank;
  readonly scene: LabScene;
}

let clock = 0;
let id = 1;
let raf: { id: number; fn: (t: number) => void }[] = [];
const timers = new Map<number, { at: number; fn: () => void }>();
const born = new Map<Animation, number>();
/** Já terminou: a que segura o último quadro continua na lista do navegador e não pode recomeçar. */
const done = new WeakSet<Animation>();
let faked = false;

function fakeClock(): void {
  if (faked) return;
  faked = true;
  // Segue de onde o relógio de verdade está: rastro e luz de antes vencem na hora certa.
  clock = performance.now();
  const w = window as unknown as Record<string, unknown>;
  w['setTimeout'] = (fn: () => void, ms = 0) => (timers.set(id, { at: clock + ms, fn }), id++);
  w['clearTimeout'] = (i: number) => void timers.delete(i);
  w['requestAnimationFrame'] = (fn: (t: number) => void) => (raf.push({ id, fn }), id++);
  w['cancelAnimationFrame'] = (i: number) => void (raf = raf.filter((r) => r.id !== i));
  performance.now = () => clock;
  Date.now = () => 1e12 + clock;
  const animate = Element.prototype.animate;
  Element.prototype.animate = function (...args) {
    const motion = animate.apply(this, args);
    motion.pause();
    motion.currentTime = 0;
    motion.pause = () => undefined;
    motion.play = () => undefined;
    born.set(motion, clock);
    return motion;
  };
}

const breathe = (): Promise<void> => new Promise((done) => {
  const channel = new MessageChannel();
  channel.port1.onmessage = () => done();
  channel.port2.postMessage(0);
});

async function advance(ms: number): Promise<void> {
  const end = clock + ms;
  while (clock < end) {
    clock = Math.min(end, clock + 16);
    for (const [i, t] of [...timers].sort((a, b) => a[1].at - b[1].at)) if (t.at <= clock && timers.delete(i)) flushSync(() => t.fn());
    for (const motion of document.getAnimations()) if (!born.has(motion) && !done.has(motion)) {
      motion.pause();
      born.set(motion, clock);
    }
    for (const [motion, at] of born) {
      // Cancelada pelo jogo: mexer no tempo dela a traria de volta.
      if (motion.playState === 'idle') {
        born.delete(motion);
        continue;
      }
      const last = motion.effect?.getComputedTiming().endTime as number;
      if (clock - at < last) motion.currentTime = clock - at;
      else {
        born.delete(motion);
        done.add(motion);
        try { motion.finish(); } catch { motion.currentTime = last; }
      }
    }
    const queue = raf;
    raf = [];
    queue.forEach((r) => r.fn(clock));
    await breathe();
  }
}

/** Cópia parada do palco: o que está animado fica como está agora. */
function still(stage: HTMLElement): HTMLElement {
  const copy = stage.cloneNode(true) as HTMLElement;
  const [from, to] = [stage.querySelectorAll<HTMLElement>('*'), copy.querySelectorAll<HTMLElement>('*')];
  from.forEach((el, i) => {
    const twin = to[i]!;
    if (el instanceof HTMLCanvasElement) (twin as HTMLCanvasElement).getContext('2d')?.drawImage(el, 0, 0);
    const style = getComputedStyle(el);
    if (el.getAnimations().length > 0 || el.closest('.battle-fx') !== null) Object.assign(twin.style, { transform: style.transform, opacity: style.opacity, clipPath: style.clipPath, filter: style.filter });
    twin.style.animation = 'none';
    twin.style.transition = 'none';
  });
  return copy;
}

const ready = (): boolean => document.querySelector('.battle-fx[data-phase="cast"], [data-hero]') !== null;

export function installSheet(show: (take: Take) => void): void {
  const lab = {
    /** `from` e `to`: trecho da cena, em ms, contando do começo dela. */
    async sheet(foe: EnemyId, scene: LabScene, { rank = 'boss' as FoeRank, cols = 5, rows = 3, from = 0, to = 4_500, full = false } = {}): Promise<string> {
      fakeClock();
      document.getElementById('lab-sheet')?.remove();
      flushSync(() => show({ foe, rank, scene }));
      for (let i = 0; i < 400 && !ready(); i++) await advance(16);
      await advance(from);
      const stage = document.getElementById('lab-stage')!;
      const { clientWidth: w, clientHeight: h } = stage;
      const board = document.createElement('div');
      board.id = 'lab-sheet';
      board.style.cssText = 'position:fixed;inset:0;z-index:999;background:#17111f';
      // Em tela larga, só o tabuleiro interessa.
      const wide = !full && w > 900 && !scene.startsWith('chefe');
      const [cx, cw, ch] = wide ? [w * 0.2, w * 0.58, h * 0.93] : w > 900 ? [w * 0.4, w * 0.6, h * 0.62] : [0, w, h];
      const k = Math.min(innerWidth / cols / cw, innerHeight / rows / ch);
      for (let n = 0; n < cols * rows; n++) {
        const cell = document.createElement('div');
        const copy = still(stage);
        copy.removeAttribute('id');
        cell.style.cssText = `position:absolute;overflow:hidden;width:${cw * k}px;height:${ch * k}px;left:${(n % cols) * cw * k}px;top:${Math.floor(n / cols) * ch * k}px;outline:1px solid #fff`;
        copy.style.cssText = `position:absolute;overflow:hidden;width:${w}px;height:${h}px;left:${-cx * k}px;top:0;transform:scale(${k});transform-origin:0 0`;
        cell.append(copy);
        board.append(cell);
        await advance((to - from) / (cols * rows));
      }
      document.body.append(board);
      return `${foe} ${scene} ${clock}`;
    },
    advance,
  };
  (window as unknown as Record<string, unknown>)['lab'] = lab;
}
