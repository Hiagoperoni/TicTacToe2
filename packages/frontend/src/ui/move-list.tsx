/**
 * Lista de lances em DAN (SPEC-009 I8): pares numerados como no PGN, lance atual
 * destacado e rolado até a vista; clicar pula para o lance.
 */

import { useEffect, useRef } from 'react';
import type { ReplayFrame } from '@ttt/shared/notation';

export interface MoveListProps {
  readonly frames: readonly ReplayFrame[];
  readonly current: number;
  readonly onJump: (index: number) => void;
  readonly label: string;
  /** Texto do marcador de quadrante fechado (tooltip/leitor de tela). */
  readonly capturedLabel: string;
}

interface Row {
  readonly number: number;
  readonly cells: readonly (ReplayFrame | null)[];
}

/** Agrupa em pares X/O pela vez de quem jogou (partidas que começam em O ficam alinhadas). */
function rowsOf(frames: readonly ReplayFrame[]): Row[] {
  const rows: Row[] = [];
  for (const frame of frames) {
    if (frame.move === null) continue;
    const ply = frame.state.moveCount - 1;
    const number = Math.floor(ply / 2) + 1;
    const side = ply % 2;
    let row = rows.at(-1);
    if (row === undefined || row.number !== number) {
      row = { number, cells: [null, null] };
      rows.push(row);
    }
    rows[rows.length - 1] = { number, cells: side === 0 ? [frame, row.cells[1] ?? null] : [row.cells[0] ?? null, frame] };
  }
  return rows;
}

export function MoveList({ frames, current, onJump, label, capturedLabel }: MoveListProps) {
  const listRef = useRef<HTMLOListElement | null>(null);
  const activeRef = useRef<HTMLButtonElement | null>(null);
  // Rola só a lista (nunca a página) e centraliza o lance atual.
  useEffect(() => {
    const list = listRef.current;
    const active = activeRef.current;
    if (list === null) return;
    list.scrollTop = active === null ? 0 : active.offsetTop - list.clientHeight / 2 + active.offsetHeight / 2;
  }, [current, frames]);

  return (
    <ol className="move-list" aria-label={label} data-testid="move-list" ref={listRef}>
      {rowsOf(frames).map((row) => (
        <li key={row.number} className="move-list__row">
          <span className="move-list__num">{row.number}.</span>
          {row.cells.map((frame, side) =>
            frame === null ? (
              <span key={side} className="move-list__move move-list__move--empty" />
            ) : (
              <button
                key={side}
                type="button"
                ref={frame.ply === current ? activeRef : undefined}
                className={`move-list__move move-list__move--${side === 0 ? 'x' : 'o'}${frame.ply === current ? ' move-list__move--current' : ''}`}
                aria-current={frame.ply === current ? 'step' : undefined}
                data-testid={`move-${frame.ply}`}
                onClick={() => onJump(frame.ply)}
              >
                {frame.dan}
                {frame.capturedBoard !== null ? (
                  <span className="move-list__capture" title={capturedLabel} aria-label={capturedLabel}>
                    ■
                  </span>
                ) : null}
              </button>
            ),
          )}
        </li>
      ))}
    </ol>
  );
}
