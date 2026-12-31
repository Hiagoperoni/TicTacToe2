/**
 * O inimigo em cena (SPEC-022 §2.11): sai do retrato, pula até a casa, carimba a peça e volta.
 * Com movimento reduzido fica só a mira na casa. É decoração: quem narra o lance é o avisador.
 */

import { useLayoutEffect, useRef } from 'react';
import type { EnemyId } from '@ttt/shared/contracts';
import type { EnemyPose, Sprite } from '../characters/types';
import { motionReduced } from '../platform/motion';
import { Puppet } from './fx/Puppet';
import { FOE_MS, type FoeMove } from './use-battle';

/** O jeito de cada chefe no salto; quem não está aqui só pula. `spin` termina a volta ao pousar. */
interface Style {
  readonly spin?: number;
  readonly tilt?: number;
  readonly skew?: number;
  readonly flip?: true;
}
const STYLE: Readonly<Partial<Record<EnemyId, Style>>> = {
  moinho: { spin: 360 },
  espelho: { flip: true },
  apressado: { skew: -18 },
  traca: { tilt: -24 },
  carteiro: { tilt: -12 },
  autor: { tilt: 18 },
  gato: { skew: 10, tilt: -10 },
  panela: { tilt: 8 },
  diario: { flip: true, tilt: 6 },
  branco: { skew: 14 },
  trofeu: { spin: 360 },
  bicho: { tilt: -16, skew: 8 },
  ioio: { spin: 720 },
  meia: { skew: -16, tilt: 14 },
  chiclete: { skew: 12 },
  sombra: { flip: true, skew: -20 },
  ferro: { tilt: 20 },
};
/** Mesmas funções em todo quadro: assim o giro completo não some na interpolação. */
const pose = (x: number, y: number, sx = 1, sy = sx, turn = 0, skew = 0): string => `translate(${x}px, ${y}px) rotate(${turn}deg) skewX(${skew}deg) scale(${sx}, ${sy})`;
const LIFT = 46;

export interface FoeActorProps {
  readonly foe: FoeMove | null;
  readonly enemy: EnemyId;
  /** Borrões só pulam; o jeito próprio é dos chefes. */
  readonly boss: boolean;
  readonly sprite: Sprite<EnemyPose>;
  readonly pace: number;
}

export function FoeActor({ foe, enemy, boss, sprite, pace }: FoeActorProps) {
  const layer = useRef<HTMLDivElement>(null);
  const actor = useRef<HTMLDivElement>(null);
  const aim = useRef<HTMLSpanElement>(null);
  /** Encerra o passeio e devolve o retrato. */
  const home = useRef<(() => void) | null>(null);
  const going = useRef(false);

  useLayoutEffect(() => {
    const [root, el, ring] = [layer.current, actor.current, aim.current];
    const face = root?.parentElement?.querySelector<SVGElement>('.boss__face');
    if (!root || !el || !ring || !face) return;
    const flying = going.current;
    going.current = foe !== null && !foe.landed;
    if (foe === null) {
      ring.hidden = true;
      // Pulou a cena no meio do salto: volta na hora. Depois do carimbo, termina a volta.
      if (flying) home.current?.();
      return;
    }
    const cell = root.parentElement!.querySelector<HTMLElement>(`.ttt-cell[data-board="${foe.move.board}"][data-cell="${foe.move.cell}"]`);
    if (cell === null) return;
    const [base, from, to] = [root, face, cell].map((e) => e.getBoundingClientRect()) as [DOMRect, DOMRect, DOMRect];
    ring.hidden = foe.landed;
    // A mira segue a casa: o tabuleiro pode estar voltando do zoom, ou o celular girar.
    let frame = 0;
    const follow = () => {
      const [b, c] = [root.getBoundingClientRect(), cell.getBoundingClientRect()];
      Object.assign(ring.style, { left: `${c.left - b.left}px`, top: `${c.top - b.top}px`, width: `${c.width}px`, height: `${c.height}px` });
      frame = requestAnimationFrame(follow);
    };
    if (!foe.landed) follow();
    const stop = () => cancelAnimationFrame(frame);
    if (motionReduced() || el.animate === undefined) return stop;

    home.current?.();
    el.hidden = false;
    const at = (r: DOMRect): readonly [number, number] => [r.left + r.width / 2 - base.left - el.offsetWidth / 2, r.top + r.height / 2 - base.top - el.offsetHeight / 2];
    const [hx, hy] = at(from);
    // Pousa um pouco acima do centro, para os pés ficarem na casa.
    const [cx, cy] = [at(to)[0], at(to)[1] - el.offsetHeight * 0.18];
    const [mx, my] = [(hx + cx) / 2, Math.min(hy, cy) - LIFT];
    const { spin = 0, tilt = 0, skew = 0, flip } = (boss ? STYLE[enemy] : undefined) ?? {};
    const portrait = face.querySelector<SVGElement>('g');
    if (portrait) portrait.style.opacity = '0';
    const frames: Keyframe[] = foe.landed
      ? [
          { transform: pose(cx, cy, 1.35, 0.65), offset: 0 },
          { transform: pose(cx, cy, 1.1), offset: 0.2, easing: 'ease-out' },
          { transform: pose(mx, my, 1.15), offset: 0.62, easing: 'ease-in' },
          { transform: pose(hx, hy), offset: 1 },
        ]
      : [
          { transform: pose(hx, hy, 1.2, 0.75), offset: 0, easing: 'ease-out' },
          { transform: pose(mx, my, flip === true ? -1.3 : 1.3, 1.3, spin / 2 + tilt, skew), offset: 0.55, easing: 'ease-in' },
          { transform: pose(cx, cy, 1.15, 1.15, spin), offset: 1 },
        ];
    const trip = el.animate(frames, { duration: (foe.landed ? FOE_MS.back : FOE_MS.go) * pace, fill: 'both' });
    const settle = () => {
      home.current = null;
      trip.cancel();
      el.hidden = true;
      if (portrait) portrait.style.opacity = '';
    };
    home.current = settle;
    if (foe.landed) trip.onfinish = settle;
    return stop;
  }, [foe]);

  useLayoutEffect(() => () => home.current?.(), []);

  return (
    <div ref={layer} className="foe-layer" aria-hidden="true">
      <span ref={aim} className="foe-aim" data-testid="foe-aim" hidden />
      <div ref={actor} className="foe-actor" data-testid="foe-actor" hidden>
        <Puppet sprite={sprite} pose="idle" />
      </div>
    </div>
  );
}
