/**
 * Textos do seletor de skin (SPEC-012 A6).
 */

import type { SkinId } from '@ttt/shared/contracts';

export const SKIN_LABELS: Record<SkinId, { readonly name: string; readonly blurb: string }> = {
  classic: { name: 'Clássico', blurb: 'Vetor limpo, foco total' },
  wood: { name: 'Madeira', blurb: 'Tábua rústica entalhada, peças envernizadas' },
  pixel: { name: 'Pixel Art', blurb: 'Sprites 8×8 num fliperama' },
  paper: { name: 'Papel e Lápis', blurb: 'Grafite no caderno, como na escola' },
};
