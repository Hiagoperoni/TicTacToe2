/** O elo com nome, desenho e riscos da divisão: nunca depende só da cor (SPEC-034 §3). */

import { TIER_IDS } from '@ttt/shared/contracts';
import { rankInfo } from '@ttt/shared/ranked';
import { PixelSprite } from '../characters/PixelSprite';
import type { Translate } from '../i18n/types';
import { useT } from '../i18n/use-i18n';
import { TIER_ART } from './badges';

/** "Ouro II"; sem elo, "Sem elo". */
export function rankName(t: Translate, rank: number | null): string {
  if (rank === null) return t('ranked.none');
  const { tier, division } = rankInfo(rank);
  return t(`ranked.tier.${tier}`) + (division === null ? '' : ` ${'I'.repeat(division)}`);
}

export interface RankBadgeProps {
  readonly rank: number | null;
  readonly size?: 'small' | 'medium' | 'large';
  /** O nome já está escrito ao lado. */
  readonly decorative?: boolean;
}

export function RankBadge({ rank, size = 'medium', decorative = false }: RankBadgeProps) {
  const t = useT();
  const info = rank === null ? null : rankInfo(rank);
  const name = rankName(t, rank);
  return (
    <span className={`rank-badge rank-badge--${size}`} data-tier={info?.tier ?? 'none'} data-testid="rank-badge" data-rank={rank ?? undefined} {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': name })}>
      {info === null ? <span className="rank-badge__none">?</span> : <PixelSprite sprite={TIER_ART[info.tier]} pose="item" />}
      <span className="rank-badge__marks">{Array.from({ length: info?.division == null ? 0 : info.division }, (_, i) => <i key={i} />)}</span>
    </span>
  );
}

/** Do mais baixo ao mais alto. */
export const TIERS = TIER_IDS;
