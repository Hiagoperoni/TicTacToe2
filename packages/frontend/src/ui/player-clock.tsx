/**
 * Barra de jogador com relógio (SPEC-008 R8.5): marca, nome (com o rótulo honesto
 * "Bot" — ADR-010 §4) e tempo restante; destaca a vez e o tempo baixo.
 */

import type { Player } from '@ttt/shared/domain';
import { formatClock, isLowTime } from './clock-display';
import { Mark } from './marks';

export interface PlayerClockProps {
  readonly player: Player;
  readonly name: string;
  readonly badge?: string;
  readonly ms: number;
  readonly active: boolean;
  readonly testId: string;
}

export function PlayerClock({ player, name, badge, ms, active, testId }: PlayerClockProps) {
  const mark = player === 1 ? 'X' : 'O';
  const low = isLowTime(ms);
  return (
    <div
      className={`player-clock player-clock--${mark.toLowerCase()}${active ? ' player-clock--active' : ''}${low ? ' player-clock--low' : ''}`}
      data-testid={testId}
      data-active={active}
    >
      <span className="player-clock__mark" aria-hidden="true">
        <Mark id={mark} />
      </span>
      <span className="player-clock__name">
        {name}
        {badge !== undefined ? <span className="player-clock__badge">{badge}</span> : null}
      </span>
      <span className="player-clock__time" role="timer" aria-label={`${name}: ${formatClock(ms)}`}>
        {formatClock(ms)}
      </span>
    </div>
  );
}
