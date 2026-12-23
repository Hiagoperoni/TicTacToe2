/** Placar da luta (SPEC-014 I12): vidas, golpe anunciado, corrente e relíquias em ordem. */

import type { BattleState } from '@ttt/shared/contracts';
import { quadrantName, relicName, relicText } from '../i18n/names';
import { useT } from '../i18n/use-i18n';
import { Gold } from '../run/Gold';
import { Icon } from '../ui/icons';
import type { HitFrame } from './sequence';
import { Tip } from './Tip';

export interface BossBarProps {
  readonly battle: BattleState;
  readonly enemy: string;
  readonly target: number | null;
  /** Vida exibida e número do tabuleiro à mostra: seguem a animação, não o motor. */
  readonly life: number;
  readonly boardNumber: number;
  readonly frame: HitFrame | null;
  readonly onBack: () => void;
  readonly onHelp: () => void;
}

export function BossBar({ battle, enemy, target, life, boardNumber, frame, onBack, onHelp }: BossBarProps) {
  const t = useT();
  const { config, strikeIn } = battle;
  const phase = config.phases[battle.boardNumber - 1]!;
  const landed = frame?.landed === true ? frame : null;
  return (
    <header className="battle__top">
      <button type="button" className="icon-btn icon-btn--square" aria-label={t('common.back')} data-testid="battle-back" onClick={onBack}>
        <Icon id="menu" />
      </button>
      <div className="boss">
        <div className="boss__line">
          <h2>{enemy}</h2>
          <span data-testid="board-number">{t('battle.board', { n: boardNumber, total: config.phases.length })}</span>
        </div>
        <div dir="ltr" className={`boss__bar${landed !== null ? ' boss__bar--hit' : ''}`} role="meter" aria-label={t('battle.bossLife', { now: life, max: config.bossLife })} aria-valuemin={0} aria-valuemax={config.bossLife} aria-valuenow={life}>
          <span className="boss__ghost" style={{ transform: `scaleX(${life / config.bossLife})` }} />
          <span className="boss__fill" style={{ transform: `scaleX(${life / config.bossLife})` }} />
          <b data-testid="boss-life">{life}</b>
        </div>
        {landed !== null ? <span key={landed.dealt} className="boss__loss" data-testid="boss-loss" dir="ltr" aria-hidden="true">−{landed.hit.damage}</span> : null}
        <p className={`boss__strike${phase.strike !== 'none' && strikeIn === 1 ? ' boss__strike--soon' : ''}`} data-testid="strike">
          {phase.strike === 'none' ? t('battle.noStrike') : <><strong>{t(`battle.strike.${phase.strike}`, { n: strikeIn })}</strong> · {target === null ? t('battle.noTarget') : t('battle.target', { quadrant: quadrantName(t, target) })}</>}
        </p>
      </div>
      <button type="button" className="icon-btn icon-btn--square battle__help" aria-label={t('help.open')} data-testid="battle-help-open" onClick={onHelp}>?</button>
    </header>
  );
}

export interface PlayerBarProps {
  readonly battle: BattleState;
  readonly frame: HitFrame | null;
  readonly gold: number;
  /** Vida perdida na última jogada do chefe. */
  readonly lost: number;
}

export function PlayerBar({ battle, frame, gold, lost }: PlayerBarProps) {
  const t = useT();
  /** Quem está agindo na conta agora: a relíquia (ou a corrente) acende. */
  const acting = frame === null || frame.landed ? null : frame.hit.steps[frame.shown - 1]!.source;
  const { playerLife, config, chain, relics } = battle;
  return (
    <div className="me">
      <div className="me__line tip-row">
        <span className="me__life" role="img" aria-label={t('battle.playerLife', { now: playerLife, max: config.playerLife })} data-testid="player-life" data-life={playerLife}>
          {Array.from({ length: config.playerLife }, (_, i) => (
            <span key={i} className={i < playerLife ? 'me__heart' : 'me__heart me__heart--lost'}>♥</span>
          ))}
          <b>{playerLife}</b>
          {lost > 0 ? <span className="me__loss" data-testid="player-loss" dir="ltr" aria-hidden="true">−{lost}</span> : null}
        </span>
        <Tip title={t('battle.chain')} lines={[t('battle.chainText')]}>
          <span tabIndex={0} className={`me__chain${chain > 0 ? ' me__chain--on' : ''}${acting === 'chain' ? ' is-acting' : ''}`} data-testid="chain">{t('battle.chainNow', { n: chain })}</span>
        </Tip>
        <Gold value={gold} />
        <span className="me__relics" data-testid="relics">
          {relics.length === 0 ? <span className="me__empty">{t('battle.noRelics')}</span> : null}
          {relics.map((relic) => (
            <Tip key={relic.id} title={relicName(t, relic)} lines={[relicText(t, relic), t('battle.relicAlways')]}>
              <button type="button" className={acting === relic.id ? 'is-acting' : undefined} data-testid={`my-${relic.id}`}>
                {relicName(t, relic)}
              </button>
            </Tip>
          ))}
        </span>
      </div>
    </div>
  );
}
