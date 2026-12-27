/**
 * Barra de jogador com relógio (SPEC-008 R8.5): marca, nome (com o rótulo honesto
 * "Bot" — ADR-010 §4) e tempo restante; destaca a vez e o tempo baixo.
 */

import type { ReactNode } from 'react';
import type { Player } from '@ttt/shared/domain';
import { formatClock, isLowTime } from './clock-display';
import { Face, PieceTile } from '../pixel/Sheet';

export interface PlayerClockProps {
  readonly player: Player;
  readonly name: string;
  readonly badge?: string;
  /** Elo, na ranqueada. */
  readonly rank?: ReactNode;
  readonly ms: number;
  readonly active: boolean;
  readonly testId: string;
  /** Lado da mesa: decide onde a placa fica. */
  readonly side: 'me' | 'them';
  /** Retrato; pessoa do outro lado não tem, só a peça. */
  readonly face?: 'me' | 'computer' | undefined;
}

export function PlayerClock({ player, name, badge, rank, ms, active, testId, side, face }: PlayerClockProps) {
  const mark = player === 1 ? 'X' : 'O';
  const low = isLowTime(ms);
  return (
    <div
      className={`player-clock plank player-clock--${side} player-clock--${mark.toLowerCase()}${active ? ' player-clock--active' : ''}${low ? ' player-clock--low' : ''}`}
      data-testid={testId}
      data-active={active}
    >
      <span className="player-clock__faces" aria-hidden="true">
        {face === undefined ? null : <Face who={face} className="player-clock__face" />}
        <PieceTile mark={mark} />
      </span>
      <span className="player-clock__name">
        {name}
        {rank}
        {badge !== undefined ? <span className="player-clock__badge">{badge}</span> : null}
      </span>
      <span className="player-clock__time" role="timer" aria-label={`${name}: ${formatClock(ms)}`}>
        {formatClock(ms)}
      </span>
    </div>
  );
}
