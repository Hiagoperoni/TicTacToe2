/** Ficha do chefe (SPEC-023 §2.7): quem é, quanta vida tem, o que faz e uma dica. */

import type { EnemyId } from '@ttt/shared/contracts';
import { ENEMY_SPRITES } from '../characters/enemies';
import { PixelSprite } from '../characters/PixelSprite';
import { halfText } from '../i18n/names';
import { useT } from '../i18n/use-i18n';

export interface BossCardProps {
  readonly boss: EnemyId;
  /** `null`: ainda não se sabe, ou já se leu em outro lugar. */
  readonly life?: number;
  /** Observação da ilha perigosa. */
  readonly note?: string;
  readonly titleId?: string;
}

export function BossCard({ boss, life, note, titleId }: BossCardProps) {
  const t = useT();
  return (
    <div className="boss-card" data-enemy={boss} data-testid="boss-card">
      <PixelSprite sprite={ENEMY_SPRITES[boss]} pose="idle" className="boss-card__face" />
      <p className="boss-card__name"><strong id={titleId}>{t(`enemy.${boss}.name`)}</strong>{life === undefined ? null : <span>{t('run.life', { n: life })}</span>}</p>
      <p className="boss-card__text">{t(`enemy.${boss}.text`)}</p>
      <p className="boss-card__tip">{t('map.tip', { tip: t(`enemy.${boss}.tip`) })}</p>
      <p className="boss-card__half">{halfText(t, boss)}</p>
      {note === undefined ? null : <p className="boss-card__note">{note}</p>}
    </div>
  );
}
