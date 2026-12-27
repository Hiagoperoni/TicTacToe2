/** O que aconteceu na jogada, em texto: falas, conta do golpe, avisos do inimigo (SPEC-014 §3.3). */

import type { BattleState, ScoredHit, StrikePlan } from '@ttt/shared/contracts';
import type { EnemyPose, Sprite } from '../characters/types';
import { quadrantName } from '../i18n/names';
import { useT } from '../i18n/use-i18n';
import { Talk, type TalkProps } from '../story/Talk';
import { ScoreBreakdown } from './ScoreBreakdown';
import { strikeWarning } from './warning';

export interface NewsProps {
  readonly battle: BattleState;
  /** O golpe anunciado: perto da hora, vem escrito aqui no celular em pé. */
  readonly plan: StrikePlan | null;
  readonly name: string;
  readonly stageName: string | undefined;
  readonly opening: TalkProps['lines'];
  readonly cue: TalkProps['lines'][number] | null;
  readonly sprite: Sprite<EnemyPose>;
  readonly voice: number;
  readonly hits: readonly ScoredHit[];
  /** Muda a cada golpe novo, para a conta recomeçar. */
  readonly hitsKey: number;
  readonly news: readonly string[];
  /** A Borracha fere também no lance do chefe. */
  readonly erased: readonly ScoredHit[];
  readonly playing: boolean;
  readonly myTurn: boolean;
  /** Tocou onde não podia: diz onde pode. */
  readonly astray: string | null;
  /** Antes do primeiro lance: diz qual peça é de quem. */
  readonly intro: boolean;
}

export function News({ battle, plan, name, stageName, opening, cue, sprite, voice, hits, hitsKey, news, erased, playing, myTurn, astray, intro }: NewsProps) {
  const t = useT();
  const used = battle.events.find((e) => e.type === 'techniqueUsed');
  const velha = battle.events.find((e) => e.type === 'velha');
  const blocked = battle.events.find((e) => e.type === 'blocked');
  // A linha mais importante da luta vem primeiro: a conta longa pode passar da dobra, ela não.
  const turned = playing ? undefined : battle.events.find((e) => e.type === 'secondPage');
  const quiet = hits.length === 0 && news.length === 0 && cue === null && velha === undefined && blocked === undefined && erased.length === 0;
  const soon = battle.strikeIn <= 2 && battle.config.phases[battle.boardNumber - 1]!.strike !== 'none' && battle.status === 'fighting';
  const warning = soon ? strikeWarning(t, battle, plan) : null;
  return (
    <div className="battle__news" data-testid="battle-news">
      {stageName !== undefined ? <p className="battle__stage" data-testid="battle-stage">{stageName}</p> : null}
      {warning === null || intro ? null : <p className="battle__soon" aria-hidden="true" data-now={battle.strikeIn === 1 ? 'true' : undefined}><b>{warning.what}</b>{warning.where === '' ? null : ` · ${warning.where}`}</p>}
      {intro ? <p className="battle__sides" data-testid="battle-sides">{t('battle.piece', { who: t('common.you'), mark: 'X' })} · {t('battle.piece', { who: name, mark: 'O' })}</p> : null}
      {intro && battle.config.quirk !== null ? <p className="battle__quirk" data-testid="battle-quirk"><b>{t(`quirk.${battle.config.quirk}.name`)}:</b> {t(`quirk.${battle.config.quirk}.text`)}</p> : null}
      {turned === undefined ? null : <p className="battle__good battle__turned" data-testid="battle-turned">{turned.gained > 0 ? t('battle.spare', { n: turned.gained }) : t('battle.secondPage', { enemy: name })}</p>}
      {opening.length > 0 ? <Talk lines={opening} sprite={sprite} voice={voice} /> : null}
      {cue !== null ? <Talk lines={[cue]} sprite={sprite} voice={voice} /> : null}
      {hits.length > 0 ? <ScoreBreakdown key={hitsKey} hits={hits} /> : null}
      {news.map((text) => <p key={text} className="battle__bad">{text}</p>)}
      {velha !== undefined && !playing ? <p className="battle__good">{t('battle.velhaGot', { n: velha.gained })}</p> : null}
      {playing ? null : battle.events.map((e) => (e.type === 'techniqueBack' ? <p key={e.type} className="battle__good">{t('battle.techniqueBack', { technique: t(`technique.${e.id}.name`) })}</p> : null))}
      {blocked !== undefined ? <p className="battle__good">{t('battle.blocked', { n: blocked.amount })}</p> : null}
      {erased.map((hit) => <p key="borracha" className="battle__good">{t('relic.borracha.name')}: {t('battle.damage', { n: hit.damage })}</p>)}
      {astray !== null ? <p key={astray} className="battle__bad" role="alert" data-testid="battle-astray">{astray}</p> : null}
      {quiet && astray === null ? <p>{used !== undefined ? t('battle.used', { technique: t(`technique.${used.use.id}.name`) }) : myTurn ? t('battle.turn') : playing ? t('battle.skip') : t('battle.thinking', { enemy: name })}</p> : null}
      {quiet && myTurn && astray === null && battle.game.activeBoard !== null ? <p className="battle__where" aria-hidden="true">{t('hint.playIn', { quadrant: quadrantName(t, battle.game.activeBoard) })}</p> : null}
    </div>
  );
}
