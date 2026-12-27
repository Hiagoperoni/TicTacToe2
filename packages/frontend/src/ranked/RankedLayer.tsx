/** Botão da ranqueada na página do online e a camada que ela abre. */

import { Layer } from '../a11y/Layer';
import { useT } from '../i18n/use-i18n';
import { RankBadge, rankName } from './RankBadge';
import { RankedScreen } from './RankedScreen';
import type { RankedRoute } from './use-ranked';

export function RankedCard({ route }: { readonly route: RankedRoute }) {
  const t = useT();
  const { rank } = route.profiles[route.rules];
  return (
    <button type="button" className="menu-item menu-item--gold ranked-card" data-testid="open-ranked" onClick={route.open}>
      <RankBadge rank={rank} decorative />
      <span className="ranked-card__text"><strong>{t('ranked.title')}</strong><span className="menu-item__meta">{rankName(t, rank)}</span></span>
    </button>
  );
}

export function RankedLayer({ route, onPlay }: { readonly route: RankedRoute; readonly onPlay: (() => void) | null }) {
  return <Layer className="puzzle-layer"><RankedScreen profiles={route.profiles} rules={route.rules} onRules={route.setRules} onPlay={onPlay} onBack={route.close} /></Layer>;
}
