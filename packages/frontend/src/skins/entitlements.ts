/**
 * Posse de cosméticos (SPEC-013 §4). Skin e cor são SEMPRE locais: cada jogador
 * vê o tabuleiro com o que ELE possui — nada disso trafega no online, então o
 * oponente nunca vê (nem herda) a skin do outro.
 *
 * Fase de teste: tudo liberado. Quando a economia (base 04) existir, troque
 * `UNLOCK_ALL` por uma consulta ao inventário; a UI já mostra o cadeado.
 */

import type { PieceColorId, SkinId } from '@ttt/shared/contracts';

export const UNLOCK_ALL = true;

export function ownsSkin(skin: SkinId): boolean {
  return UNLOCK_ALL || skin === 'classic';
}

/** Cor é comprada por símbolo: ter "verde" no X não libera "verde" no O. */
export function ownsPieceColor(_side: 'x' | 'o', color: PieceColorId): boolean {
  return UNLOCK_ALL || color === 'default';
}
