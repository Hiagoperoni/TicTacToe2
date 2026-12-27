/** Placar da luta (SPEC-014 I12): vidas, golpe anunciado, corrente e relíquias em ordem. */

import type { ReactNode } from 'react';
import type { BattleState, ScoreStep, StrikePlan, SupplyId } from '@ttt/shared/contracts';
import { relicLines, relicName, supplyText } from '../i18n/names';
import type { EnemyPose, HeroPose, Sprite } from '../characters/types';
import { HERO } from '../characters/hero';
import { PixelSprite } from '../characters/PixelSprite';
import { HEART } from '../pixel/hud-sprites';
import { SettingsButton } from '../app/SettingsButton';
import { useT } from '../i18n/use-i18n';
import { Gold } from '../run/Gold';
import { ItemIcon } from '../items/ItemIcon';
import { Icon } from '../ui/icons';
import type { HitFrame } from './sequence';
import { Tip } from './Tip';
import { VelhaMarks } from './VelhaMarks';
import { strikeWarning } from './warning';

export interface BossBarProps {
  readonly battle: BattleState;
  readonly enemy: string;
  /** O que este chefe faz, para o botão ao lado da foto. */
  readonly about: readonly string[];
  readonly sprite: Sprite<EnemyPose>;
  readonly pose: EnemyPose;
  /** O que o golpe anunciado faria agora. */
  readonly plan: StrikePlan | null;
  /** Vida exibida e número do tabuleiro à mostra: seguem a animação, não o motor. */
  readonly life: number;
  readonly boardNumber: number;
  readonly frame: HitFrame | null;
  /** Peça deste lado, no canto do retrato. */
  readonly piece?: ReactNode;
  readonly onBack: () => void;
  readonly onHelp: () => void;
}

export function BossBar({ battle, enemy, about, sprite, pose, plan, life, boardNumber, frame, piece, onBack, onHelp }: BossBarProps) {
  const t = useT();
  const { config, strikeIn } = battle;
  const phase = config.phases[battle.boardNumber - 1]!;
  const warning = strikeWarning(t, battle, plan);
  const notice = warning.where === '' ? warning.what : `${warning.what} · ${warning.where}`;
  const soon = phase.strike !== 'none' && strikeIn === 1;
  const landed = frame?.landed === true ? frame : null;
  return (
    <header className="battle__top">
      <button type="button" className="icon-btn icon-btn--square" aria-label={t('common.back')} data-testid="battle-back" onClick={onBack}>
        <Icon id="menu" />
      </button>
      <div className="boss">
        <PixelSprite sprite={sprite} pose={pose} className="boss__face" />
        {piece}
        <div className="boss__line">
          <h2>{enemy}</h2>
          {boardNumber > 1 ? <span data-testid="board-number">{t('battle.board', { n: boardNumber, total: config.phases.length })}</span> : null}
        </div>
        <div dir="ltr" className={`boss__bar${landed !== null ? ' boss__bar--hit' : ''}`} role="meter" aria-label={t('battle.bossLife', { now: life, max: config.bossLife })} aria-valuemin={0} aria-valuemax={config.bossLife} aria-valuenow={life}>
          <span className="boss__ghost" style={{ transform: `scaleX(${life / config.bossLife})` }} />
          <span className="boss__fill" style={{ transform: `scaleX(${life / config.bossLife})` }} />
          {config.secondPage && battle.turned !== true ? <i className="boss__half" data-testid="half" aria-hidden="true" /> : null}
          <b data-testid="boss-life">{life}</b>
        </div>
        {/* No celular em pé, o botão fica no lugar do aviso por extenso: conta os turnos e explica ao toque. */}
        <Tip className="boss__info" title={enemy} lines={about.includes(notice) ? about : [...about, notice]}>
          <button type="button" className={`boss__about${soon ? ' boss__about--soon' : phase.strike === 'none' ? ' boss__about--calm' : ''}`} aria-label={notice} data-testid="boss-about">
            {phase.strike === 'none' ? 'i' : '!'}{phase.strike !== 'none' && strikeIn > 0 ? <b>{strikeIn}</b> : null}
          </button>
        </Tip>
        {landed !== null ? <span key={landed.dealt} className="boss__loss" data-testid="boss-loss" dir="ltr" aria-hidden="true">−{landed.held ?? landed.hit.damage}</span> : null}
        <p className={`boss__strike${soon ? ' boss__strike--soon' : ''}`} data-testid="strike">
          {phase.strike === 'none' ? warning.what : <strong>{warning.what}</strong>}{warning.where === '' ? null : ` · ${warning.where}`}
        </p>
      </div>
      <button type="button" className="icon-btn icon-btn--square battle__help" aria-label={t('help.open')} data-testid="battle-help-open" onClick={onHelp}>?</button>
      <SettingsButton />
    </header>
  );
}

export interface PlayerBarProps {
  readonly battle: BattleState;
  /** Materiais comprados para esta luta. */
  readonly supplies: readonly SupplyId[];
  readonly pose: HeroPose;
  readonly frame: HitFrame | null;
  /** Peça deste lado, no canto do retrato. */
  readonly piece?: ReactNode;
  /** Vida e ouro perdidos na última jogada do chefe. */
  readonly lost: number;
  readonly stolen: number;
  /** O que age na jogada apontada: acende antes de jogar. */
  readonly lit?: ReadonlySet<ScoreStep['source']>;
}

export function PlayerBar({ battle, supplies, pose, frame, lost, stolen, piece, lit }: PlayerBarProps) {
  const t = useT();
  /** Quem está agindo na conta agora: a relíquia (ou a corrente) acende. */
  const { playerLife, config, chain, relics, shield } = battle;
  const steps = frame === null || frame.landed ? [] : frame.hit.steps.slice(0, frame.shown).map((s) => s.source);
  const acting = steps[steps.length - 1] ?? null;
  /** O acabamento age uma vez por relíquia, na ordem delas: acende a da vez. */
  const polishing = relics.filter((r) => r.finish === acting)[steps.filter((s) => s === acting).length - 1]?.id;
  return (
    <div className="me">
      <PixelSprite sprite={HERO} pose={pose} className="me__face" />
      {piece}
      <div className="me__line tip-row">
        <span className="me__life" role="img" aria-label={t('battle.playerLife', { now: playerLife, max: config.playerLife })} data-testid="player-life" data-life={playerLife}>
          {Array.from({ length: config.playerLife }, (_, i) => (
            <PixelSprite key={i} sprite={HEART} pose={i < playerLife ? 'full' : 'lost'} className="me__heart" />
          ))}
          <b>{playerLife}</b>
          {lost > 0 ? <span className="me__loss" data-testid="player-loss" dir="ltr" aria-hidden="true">−{lost}</span> : null}
        </span>
        <Tip title={t('battle.chain')} lines={[config.chainMult ? t('battle.chainText') : t('battle.chainOff')]}>
          <span tabIndex={0} className={`me__chain${chain > 0 ? ' me__chain--on' : ''}${acting === 'chain' ? ' is-acting' : ''}`} data-testid="chain">{t('battle.chainNow', { n: chain })}</span>
        </Tip>
        <VelhaMarks battle={battle} acting={acting === 'velha'} />
        <span className="me__gold">
          <Gold value={battle.purse} />
          {stolen > 0 ? <span className="me__loss" data-testid="gold-loss" dir="ltr" aria-hidden="true">−{stolen}</span> : null}
        </span>
        <span className="me__relics" data-testid="relics">
          {relics.length + supplies.length === 0 ? <span className="me__empty">{t('battle.noRelics')}</span> : null}
          {supplies.map((id) => (
            <Tip key={id} title={t(`supply.${id}.name`)} lines={[supplyText(t, id), t('battle.supplyOnce')]}>
              <button type="button" className="me__supply" aria-label={t(`supply.${id}.name`)} data-testid={`my-${id}`}><ItemIcon id={id} /></button>
            </Tip>
          ))}
          {relics.map((relic) => (
            <Tip key={relic.id} title={relicName(t, relic)} lines={[...relicLines(t, relic), t('battle.relicAlways')]}>
              <button type="button" className={acting === relic.id || polishing === relic.id ? 'is-acting' : undefined} aria-label={relicName(t, relic)} data-testid={`my-${relic.id}`}>
                <ItemIcon id={relic.id} finish={relic.finish} />
                {lit?.has(relic.id) === true ? <i className="me__lit" aria-hidden="true" /> : null}
                {relic.level > 1 ? <i className="me__level" aria-hidden="true">{'I'.repeat(relic.level)}</i> : null}
                {relic.id === 'fita' ? <i className="me__shield" data-testid="shield" aria-hidden="true">{shield}</i> : null}
              </button>
            </Tip>
          ))}
        </span>
      </div>
    </div>
  );
}
