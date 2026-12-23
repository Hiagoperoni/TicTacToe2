/** Onde o recado da lição cabe sem tapar o que ele explica (SPEC-026 §2.3). */

export interface Box {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}
export interface Size {
  readonly width: number;
  readonly height: number;
}

const GAP = 14;
const EDGE = 8;
const clamp = (v: number, max: number) => Math.max(EDGE, Math.min(v, max - EDGE));

/** Embaixo, em cima, à direita ou à esquerda; sem lugar, encosta no pé da tela. */
export function placeCard(spot: Box | null, card: Size, view: Size): { readonly left: number; readonly top: number } {
  const middle = { left: clamp((view.width - card.width) / 2, view.width - card.width), top: clamp((view.height - card.height) / 2, view.height - card.height) };
  if (spot === null) return middle;
  const left = clamp(spot.left + spot.width / 2 - card.width / 2, view.width - card.width);
  const top = clamp(spot.top + spot.height / 2 - card.height / 2, view.height - card.height);
  const [right, bottom] = [spot.left + spot.width, spot.top + spot.height];
  if (bottom + GAP + card.height + EDGE <= view.height) return { left, top: bottom + GAP };
  if (spot.top - GAP - card.height >= EDGE) return { left, top: spot.top - GAP - card.height };
  if (right + GAP + card.width + EDGE <= view.width) return { left: right + GAP, top };
  if (spot.left - GAP - card.width >= EDGE) return { left: spot.left - GAP - card.width, top };
  // Quase cabe ao lado: melhor cobrir uma beirada do que o pé inteiro.
  const side = Math.max(view.width - right, spot.left);
  if (side >= card.width * 0.7) return { left: view.width - right === side ? view.width - card.width - EDGE : EDGE, top };
  return { left: middle.left, top: Math.max(EDGE, view.height - card.height - EDGE) };
}
