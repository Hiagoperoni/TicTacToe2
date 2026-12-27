/** A folha do caderno fora da campanha (SPEC-022 §2.12): peças de tinta e a luz da mesa por cima. */

import type { ReactNode } from 'react';
import type { EnemyId, SkinId } from '@ttt/shared/contracts';
import { FOE_SPRITES } from '../characters/blots';
import { HERO } from '../characters/hero';
import { PixelSprite } from '../characters/PixelSprite';
import { SkinScope, useSkin } from '../skins/skin-context';
import { Mark, type MarkId } from '../ui/marks';
import { PageLight } from './PageLight';

/** Valor de `data-notebook`: sem skin escolhida, o tabuleiro é a folha. */
export const useSheet = (): 'true' | undefined => (useSkin() === 'classic' ? 'true' : undefined);

/** Quanto a luz da mesa passa do tabuleiro, em pixels do jogo. A tela do fliperama tem luz própria. */
const LIT_EDGE: Readonly<Record<SkinId, number | null>> = { classic: 6, wood: 6, paper: 8, pixel: null };

/** Conteúdo de um `.board-stage` com `data-notebook={useSheet()}`. */
export function Sheet({ lightKey, children }: { readonly lightKey?: number; readonly children: ReactNode }) {
  const skin = useSkin();
  const edge = LIT_EDGE[skin];
  return (
    <>
      <SkinScope skin={skin === 'classic' ? 'pixel' : skin}>{children}</SkinScope>
      {edge === null ? null : <PageLight key={`${skin}${lightKey ?? ''}`} scene="desk" on=".ttt-board__grid" bleed={edge} />}
    </>
  );
}

/** Retrato de quem joga: Dona Ana é você; o computador é um borrão. */
export function Face({ who, rival, className }: { readonly who: 'me' | 'computer'; /** Quem joga neste nível; sem ele, um borrão. */ readonly rival?: EnemyId | undefined; readonly className: string }) {
  return who === 'me' ? <PixelSprite sprite={HERO} pose="calm" className={className} /> : <PixelSprite sprite={rival === undefined ? FOE_SPRITES.minion.aprendiz : FOE_SPRITES.boss[rival]} pose="idle" className={className} />;
}

/** Peça numa etiqueta, no material e na cor do tabuleiro. */
export function PieceTile({ mark, className = '' }: { readonly mark: MarkId; readonly className?: string }) {
  const skin = useSkin();
  return (
    <span className={`skin-preview piece-tile ${className}`} data-skin={skin} data-notebook={useSheet()} aria-hidden="true">
      <SkinScope skin={skin === 'classic' ? 'pixel' : skin}>
        <span className={`skin-preview__piece skin-preview__piece--${mark.toLowerCase()}`}><Mark id={mark} /></span>
      </SkinScope>
    </span>
  );
}
