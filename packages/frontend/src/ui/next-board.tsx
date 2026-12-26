/**
 * Prévia do quadrante em que o adversário vai jogar, no topo da ampliação: dá para comparar as
 * casas sem sair dela.
 */

import { applyMove, isBoardResolved, type GameState, type Move } from '@ttt/shared/domain';
import { quadrantName } from '../i18n/names';
import { useT } from '../i18n/use-i18n';
import { Mark } from './marks';

const bits = (mask: number): number => Array.from({ length: 9 }, (_, i) => (mask >> i) & 1).reduce((a, b) => a + b, 0);

export function NextBoard({ state, move }: { readonly state: GameState; readonly move: Move | null }) {
  const t = useT();
  if (move === null) return null;
  // Já com a peça escolhida: ela mesma pode cair no quadrante de destino.
  const after = applyMove(state, move);
  if (after.status !== 'in_progress' || after.activeBoard === null || isBoardResolved(after, move.cell)) return null;
  const [x, o] = [after.x[move.cell]!, after.o[move.cell]!];
  return (
    <figure className="next-board" role="img" aria-label={t('board.next', { quadrant: quadrantName(t, move.cell), x: bits(x), o: bits(o) })} data-testid="next-board" data-board={move.cell}>
      {Array.from({ length: 9 }, (_, cell) => {
        const mark = (x >> cell) & 1 ? 'X' : (o >> cell) & 1 ? 'O' : undefined;
        return <i key={cell} data-mark={mark}>{mark === undefined ? null : <Mark id={mark} />}</i>;
      })}
    </figure>
  );
}
