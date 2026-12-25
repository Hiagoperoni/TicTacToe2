/**
 * O chefe se apresenta antes da luta (SPEC-030 §2.8): a tarja de tinta corta a tela, ele entra e o
 * nome carimba. Dois segundos, e qualquer toque ou tecla pula.
 */

import { useEffect, type CSSProperties } from 'react';
import type { EnemyId } from '@ttt/shared/contracts';
import { sfx } from '../audio/foley';
import { ENEMY_SPRITES } from '../characters/enemies';
import { PixelSprite } from '../characters/PixelSprite';
import { useT } from '../i18n/use-i18n';

export const ENTRANCE_MS = 2_200;

export interface EntranceProps {
  readonly enemy: EnemyId;
  readonly pace: number;
  /** A cor do chefe. */
  readonly style?: CSSProperties;
  readonly onDone: () => void;
}

export function Entrance({ enemy, pace, style, onDone }: EntranceProps) {
  const t = useT();
  useEffect(() => {
    sfx('whoosh', { pitch: 0.7 });
    sfx('stamp', { waitMs: 620 * pace });
    sfx('thud', { waitMs: 640 * pace, pitch: 0.8 });
    sfx('scratch', { waitMs: 1_000 * pace, gain: 0.6 });
    const timer = setTimeout(onDone, ENTRANCE_MS * pace);
    window.addEventListener('keydown', onDone, { once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onDone);
    };
  }, []);
  // Quem usa leitor de tela já ouviu o nome e as falas: aqui é só imagem.
  return (
    <div className="entrance" data-testid="entrance" aria-hidden="true" style={{ ...style, '--pace': pace } as CSSProperties} onPointerDown={onDone}>
      <div className="entrance__band">
        <PixelSprite sprite={ENEMY_SPRITES[enemy]} pose="cast" className="entrance__foe" />
        <div className="entrance__text">
          <strong>{t(`enemy.${enemy}.name`)}</strong>
          <span>{t(`enemy.${enemy}.title`)}</span>
        </div>
      </div>
    </div>
  );
}
