/** O palco da prévia: tabuleiro de verdade, com a peça, a poeira e as técnicas da luta (SPEC-030 §2.2). */

import { useLayoutEffect, useRef, useState } from 'react';
import { isBoardResolved, type GameState } from '@ttt/shared/domain';
import { Crew } from '../../battle/fx/crew';
import { Debris } from '../../battle/fx/debris';
import { actMoves, castMoves, closeMoves, impactMs } from '../../battle/fx/moves';
import { Sheet, useSheet } from '../../pixel/Sheet';
import { motionReduced } from '../../platform/motion';
import { Board } from '../../ui/board';
import { hazardsOf } from '../../battle/marks';
import type { Shot } from './film';

const nothing = () => undefined;
const closedIn = (game: GameState): number[] => Array.from({ length: 9 }, (_, b) => b).filter((b) => isBoardResolved(game, b));

export function Stage({ shot, take }: { readonly shot: Shot; readonly take: number }) {
  const sheet = useSheet();
  const stage = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const debris = useRef<Debris | null>(null);
  const was = useRef<GameState | null>(null);
  const [mark, setMark] = useState<{ readonly left: number; readonly top: number; readonly size: number } | null>(null);
  const { game, scene, phase, aim, last } = shot;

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
  }, [game, scene, phase, take]);

  useLayoutEffect(() => {
    const cell = aim === null ? null : stage.current?.querySelector(`.ttt-cell[data-board="${aim.board}"][data-cell="${aim.cell}"]`);
    if (!cell || layer.current === null) return setMark(null);
    const [r, base] = [cell.getBoundingClientRect(), layer.current.getBoundingClientRect()];
    setMark({ left: r.left - base.left, top: r.top - base.top, size: r.width });
  }, [aim]);

  return (
    <div className="preview__view" aria-hidden="true" data-testid="preview-stage">
      <div ref={stage} className="board-stage training__board" data-notebook={sheet}>
        <Sheet>
          <Board key={take} state={game} disabled lastMove={last} hintMode="none" hazards={hazardsOf(shot.battle)} onPlay={nothing} />
        </Sheet>
      </div>
      <div ref={layer} className="preview__layer">
        <canvas ref={canvas} />
        {mark === null ? null : <i className="preview__aim" style={{ left: mark.left, top: mark.top, width: mark.size, height: mark.size }} />}
      </div>
    </div>
  );
}
