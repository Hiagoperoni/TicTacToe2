/**
 * Linha SVG sobre a trinca vencedora (micro ou macro), calculada a partir do
 * domínio puro `winningLineCells` (SPEC-005 R5.7).
 */

import { winningLineCells, type Player } from '@ttt/shared/domain';

function cellCenter(index: number): readonly [number, number] {
  const col = index % 3;
  const row = Math.floor(index / 3);
  return [col * 33.333 + 16.667, row * 33.333 + 16.667];
}

export function WinLine({
  mask,
  winner,
  strokeWidth = 5,
}: {
  readonly mask: number;
  readonly winner: Player;
  readonly strokeWidth?: number;
}) {
  const line = winningLineCells(mask);
  if (line === null) return null;
  const [x1, y1] = cellCenter(line[0]);
  const [x2, y2] = cellCenter(line[2]);
  const cls = winner === 1 ? 'ttt-winline__stroke--x' : 'ttt-winline__stroke--o';

  return (
    <svg className="ttt-winline" viewBox="0 0 100 100" aria-hidden="true" data-testid="win-line">
      <path
        pathLength={1}
        className={`ttt-winline__stroke ${cls}`}
        strokeWidth={strokeWidth}
        d={`M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`}
      />
    </svg>
  );
}
