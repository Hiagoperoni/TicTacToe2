/** Desenho das lições que falam de posição: grades 3×3 com as peças do jogo. */

import { Mark } from '../ui/marks';
import type { LessonId } from './lessons';

interface Picture {
  /** `x`/`o`: peça; `*`: casa em destaque; `X`/`O`: peça em destaque. */
  readonly grid: string;
  /** Segunda grade, depois da seta. */
  readonly then?: string;
}

const PICTURES: Partial<Record<LessonId, Picture>> = {
  line: { grid: 'XXX.o.o..' },
  send: { grid: '..X.o....', then: '..*......' },
  finish: { grid: 'xx*.o.o..' },
  block: { grid: 'oo*.x....', then: 'ooX.x....' },
  execution: { grid: 'x..ox.o.*' },
};

const Grid = ({ cells }: { readonly cells: string }) => (
  <span className="lesson-grid" dir="ltr">
    {Array.from(cells, (c, i) => (
      <i key={i} className={c === '*' || c === 'X' || c === 'O' ? 'on' : undefined}>
        {c === '.' || c === '*' ? null : <Mark id={c.toUpperCase() as 'X' | 'O'} />}
      </i>
    ))}
  </span>
);

export function LessonArt({ id }: { readonly id: LessonId }) {
  const picture = PICTURES[id];
  if (picture === undefined) return null;
  return (
    <div className="lesson__art" dir="ltr" aria-hidden="true" data-testid="lesson-art">
      <Grid cells={picture.grid} />
      {picture.then === undefined ? null : (
        <>
          <b className="lesson__arrow" />
          <Grid cells={picture.then} />
        </>
      )}
    </div>
  );
}
