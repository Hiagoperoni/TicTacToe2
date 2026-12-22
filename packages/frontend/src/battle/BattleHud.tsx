/** Placar da luta (SPEC-014 I12): vidas, golpe anunciado, corrente e relíquias em ordem. */

import { useState } from 'react';
import type { BattleState, RelicId } from '@ttt/shared/contracts';
import { BATTLE_COPY as B } from '../copy/battle';
import { Icon } from '../ui/icons';

export interface BossBarProps {
  readonly battle: BattleState;
  readonly target: number | null;
  readonly onBack: () => void;
}

export function BossBar({ battle, target, onBack }: BossBarProps) {
  const { bossLife, config, strikeIn } = battle;
  return (
    <header className="battle__top">
      <button type="button" className="icon-btn icon-btn--square" aria-label={B.back} data-testid="battle-back" onClick={onBack}>
        <Icon id="menu" />
      </button>
      <div className="boss">
        <div className="boss__line">
          <h2>{B.boss}</h2>
          <span data-testid="board-number">{B.board(battle.boardNumber, config.phases.length)}</span>
        </div>
        <div className="boss__bar" role="meter" aria-label={B.bossLife(bossLife, config.bossLife)} aria-valuemin={0} aria-valuemax={config.bossLife} aria-valuenow={bossLife}>
          <span className="boss__fill" style={{ transform: `scaleX(${bossLife / config.bossLife})` }} />
          <b data-testid="boss-life">{bossLife}</b>
        </div>
        <p className={`boss__strike${strikeIn === 1 ? ' boss__strike--soon' : ''}`} data-testid="strike">
          <strong>{B.strikeIn(strikeIn)}</strong> · {B.strikeAt(target)}
        </p>
      </div>
    </header>
  );
}

export function PlayerBar({ battle }: { readonly battle: BattleState }) {
  const [open, setOpen] = useState<RelicId | null>(null);
  const { playerLife, config, chain, relics } = battle;
  return (
    <div className="me">
      <div className="me__line">
        <span className="me__life" role="img" aria-label={B.playerLife(playerLife, config.playerLife)} data-testid="player-life" data-life={playerLife}>
          {Array.from({ length: config.playerLife }, (_, i) => (
            <span key={i} className={i < playerLife ? 'me__heart' : 'me__heart me__heart--lost'}>♥</span>
          ))}
          <b>{playerLife}</b>
        </span>
        <span className={`me__chain${chain > 0 ? ' me__chain--on' : ''}`} data-testid="chain">{B.chainLabel(chain)}</span>
        <span className="me__relics" data-testid="relics">
          {relics.map((id) => (
            <button key={id} type="button" aria-expanded={open === id} onClick={() => setOpen(open === id ? null : id)}>
              {B.relics[id].name}
            </button>
          ))}
        </span>
      </div>
      {open !== null ? <p className="me__relic-text" role="status">{B.relics[open].text}</p> : null}
    </div>
  );
}
