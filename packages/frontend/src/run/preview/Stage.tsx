/** O palco da prévia: tabuleiro de verdade, com a peça, a poeira e as técnicas da luta (SPEC-030 §2.2). */

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { isBoardResolved, type GameState } from '@ttt/shared/domain';
import { Crew } from '../../battle/fx/crew';
import { Debris } from '../../battle/fx/debris';
import { actMoves, castMoves, closeMoves, impactMs } from '../../battle/fx/moves';
import { cornerIn } from '../../pixel/PageLight';
import { Sheet, useSheet } from '../../pixel/Sheet';
import { motionReduced } from '../../platform/motion';
import { Board } from '../../ui/board';
import { hazardsOf } from '../../battle/marks';
import type { Clue } from './demos';
import type { Shot } from './film';

const nothing = () => undefined;
const closedIn = (game: GameState): number[] => Array.from({ length: 9 }, (_, b) => b).filter((b) => isBoardResolved(game, b));

interface Spot {
  readonly left: number;
  readonly top: number;
  readonly size: number;
}

export interface StageProps {
  readonly shot: Shot;
  readonly take: number;
  /** O que faz o item valer: aceso só quando ele está em jogo. */
  readonly clue?: Clue | undefined;
  /** O item agindo, em cima do quadrante em que age; sem quadrante, no meio. */
  readonly pop?: { readonly board: number | null; readonly children: ReactNode } | null;
  readonly children?: ReactNode;
}

export function Stage({ shot, take, clue, pop = null, children }: StageProps) {
  const sheet = useSheet();
  const stage = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const debris = useRef<Debris | null>(null);
  const was = useRef<GameState | null>(null);
  const [mark, setMark] = useState<Spot | null>(null);
  const [lit, setLit] = useState<readonly (Spot & { readonly kind: 'board' | 'cell' })[]>([]);
  const [at, setAt] = useState<Spot | null>(null);
  const { game, scene, phase, aim, last, on } = shot;
  const pass = take * 2 + (on ? 1 : 0);
  const spotOf = (selector: string): Spot | null => {
    const part = stage.current?.querySelector<HTMLElement>(selector);
    const view = stage.current?.parentElement;
    if (!part || !view) return null;
    const [left, top] = cornerIn(view, part);
    return { left, top, size: part.offsetWidth };
  };

  useLayoutEffect(() => {
    // Fora do Tab e do leitor de tela: a prévia é para ver, e o texto ao lado diz o mesmo.
    stage.current?.setAttribute('inert', '');
    return () => debris.current?.dispose();
  }, []);

  useLayoutEffect(() => {
    const before = was.current;
    was.current = game;
    if (motionReduced() || stage.current === null || layer.current === null || canvas.current === null) return;
    debris.current ??= new Debris(canvas.current);
    const crew = new Crew(stage.current, layer.current, debris.current, 1);
    if (scene !== null && phase === 'cast') castMoves(crew, scene);
    if (scene !== null && phase === 'act') actMoves(crew, scene, game);
    if (before !== null && before !== game) {
      if (last !== null && phase === null) {
        const cell = crew.cell(last.board, last.cell);
        crew.after(150, () => crew.slam(cell, 0.5));
      }
      const moved = scene?.id === 'swap' || scene?.id === 'carousel';
      const were = closedIn(before);
      if (!moved && phase !== 'cast') closedIn(game).filter((b) => !were.includes(b)).forEach((b) => closeMoves(crew, b, phase === 'act' ? impactMs(scene) : 60));
    }
    return () => crew.cancel();
  }, [game, scene, phase, pass]);

  useLayoutEffect(() => {
    setMark(aim === null ? null : spotOf(`.ttt-cell[data-board="${aim.board}"][data-cell="${aim.cell}"]`));
  }, [aim]);

  useLayoutEffect(() => {
    const boards = (clue?.boards ?? []).map((b) => ({ kind: 'board' as const, spot: spotOf(`.ttt-quadrant[data-board="${b}"]`) }));
    const cells = (clue?.cells ?? []).map(({ board, cell }) => ({ kind: 'cell' as const, spot: spotOf(`.ttt-cell[data-board="${board}"][data-cell="${cell}"]`) }));
    setLit(!on ? [] : [...boards, ...cells].flatMap(({ kind, spot }) => (spot === null ? [] : [{ kind, ...spot }])));
  }, [clue, pass]);

  useLayoutEffect(() => {
    setAt(pop === null ? null : spotOf(pop.board === null ? '.ttt-board__grid' : `.ttt-quadrant[data-board="${pop.board}"]`));
  }, [pop === null, pop?.board, pass]);

  return (
    <div className="preview__view" aria-hidden="true" data-testid="preview-stage">
      <div ref={stage} className="board-stage training__board" data-notebook={sheet}>
        <Sheet>
          <Board key={pass} state={game} disabled lastMove={last} hintMode="none" hazards={hazardsOf(shot.battle)} onPlay={nothing} />
        </Sheet>
      </div>
      <div ref={layer} className="preview__layer">
        {lit.map(({ kind, left, top, size }) => <i key={`${kind}${left}-${top}`} className={`preview__clue preview__clue--${kind}`} style={{ left, top, width: size, height: size }} />)}
        <canvas ref={canvas} />
        {mark === null ? null : <i className="preview__aim" style={{ left: mark.left, top: mark.top, width: mark.size, height: mark.size }} />}
        {pop === null || at === null ? null : <div className="preview__pop" style={{ left: at.left + at.size / 2, top: at.top + at.size / 2 }}>{pop.children}</div>}
        {children}
      </div>
    </div>
  );
}
