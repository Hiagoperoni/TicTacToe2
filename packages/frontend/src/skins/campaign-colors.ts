/**
 * Cores das peças na campanha (SPEC-022 §2.9): a sua é a tinta escolhida, a do chefe é só dele e os
 * borrões (lacaio e miniboss) usam sempre a mesma. Ficam fora da paleta do cenário porque precisam
 * se distinguir entre si e ter 3:1 de contraste sobre o papel; um teste confere.
 */

import type { CSSProperties } from 'react';
import type { EnemyId, FoeRank, Ink, SkinId } from '@ttt/shared/contracts';

export const PAPER = ['#ffffff', '#e6d9bd'] as const;

/** Iguais às gotas da escolha de tinta (`--ink-*`). */
export const INK_COLORS: Readonly<Record<Ink, string>> = { 1: '#5b6878', 2: '#2f4d8c', 3: '#9c2f48', 4: '#2b2136' };

export const BLOT_COLOR = '#7a4e33';

export const BOSS_COLORS: Readonly<Record<EnemyId, string>> = {
  aprendiz: '#97700c',
  moinho: '#c2500f',
  agiota: '#1f7f46',
  apressado: '#0d8296',
  espelho: '#a8329c',
  traca: '#6d7a1c',
  carteiro: '#2878cf',
  professora: '#dd2f6f',
  autor: '#7a45c0',
  gato: '#2b1d80',
  panela: '#c93400',
  diario: '#b1488a',
  branco: '#80785f',
  trofeu: '#8c6a00',
  bicho: '#3c7d2a',
  ioio: '#c2410f',
  meia: '#0f7f6e',
  chiclete: '#d13f86',
  sombra: '#7a35b0',
  ferro: '#cc2222',
};

/** Cada skin pinta a mesma tinta no seu material; na de pixel o fundo é escuro. */
const MATERIAL: Readonly<Record<SkinId, (hex: string) => string>> = {
  classic: (hex) => hex,
  wood: (hex) => `color-mix(in oklab, ${hex} 55%, #2a1608)`,
  // Nanquim e o Gato são quase pretos: na tela escura precisam de mais luz que os outros.
  pixel: (hex) => `color-mix(in oklab, ${hex} ${hex === INK_COLORS[4] || hex === BOSS_COLORS.gato ? 44 : 66}%, #ffffff)`,
  paper: (hex) => hex,
};

export const foeColor = (enemy: EnemyId, rank: FoeRank): string => (rank === 'boss' ? BOSS_COLORS[enemy] : BLOT_COLOR);

/** Variáveis do tabuleiro da luta. */
export function battleColors(skin: SkinId, ink: Ink, enemy: EnemyId, rank: FoeRank): CSSProperties {
  const [x, o] = [MATERIAL[skin](INK_COLORS[ink]), MATERIAL[skin](foeColor(enemy, rank))];
  const soft = (color: string) => `color-mix(in srgb, ${color} 24%, ${skin === 'classic' ? 'var(--px-paper)' : 'transparent'})`;
  // As skins de Madeira, Pixel e Papel leem `--tint-*` no próprio tabuleiro.
  return {
    '--piece-x': x, '--piece-x-soft': soft(x), '--tint-x': x, '--tint-x-soft': soft(x), '--mark-x': x,
    '--piece-o': o, '--piece-o-soft': soft(o), '--tint-o': o, '--tint-o-soft': soft(o), '--mark-o': o,
  } as CSSProperties;
}
