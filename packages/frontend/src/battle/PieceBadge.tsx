/** Etiqueta no canto do retrato: de quem é o X e de quem é o O, na cor da peça (SPEC-022 §2.11). */

import type { CSSProperties } from 'react';
import { useT } from '../i18n/use-i18n';
import { SkinScope, useSkin } from '../skins/skin-context';
import { Mark, type MarkId } from '../ui/marks';

export interface PieceBadgeProps {
  readonly mark: MarkId;
  readonly name: string;
  readonly colors: CSSProperties;
  /** É a vez deste lado: a etiqueta acende. */
  readonly turn: boolean;
}

export function PieceBadge({ mark, name, colors, turn }: PieceBadgeProps) {
  const t = useT();
  const skin = useSkin();
  return (
    <span className={`piece-badge piece-badge--${mark.toLowerCase()}`} data-testid={`piece-${mark.toLowerCase()}`} data-skin-dark={skin === 'pixel'} data-turn={turn} role="img" aria-label={t('battle.piece', { who: name, mark })} style={colors}>
      <SkinScope skin={skin === 'classic' ? 'pixel' : skin}>
        <Mark id={mark} />
      </SkinScope>
    </span>
  );
}
