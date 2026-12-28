// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { drawAttic } from '../../src/pixel/attic';

/** Como no navegador de verdade: imagem de tamanho zero é erro. */
function canvas() {
  const put = vi.fn();
  const context = {
    createImageData: (w: number, h: number) => {
      if (w === 0 || h === 0) throw new DOMException('The source width is zero', 'IndexSizeError');
      return { data: new Uint8ClampedArray(w * h * 4) };
    },
    putImageData: put,
  };
  const target = document.createElement('canvas');
  target.getContext = (() => context) as never;
  return { target, put };
}

describe('SPEC-037 S11: página ainda sem tamanho', () => {
  it('o cenário não desenha nem lança erro; com tamanho, desenha', () => {
    const { target, put } = canvas();
    for (const [w, h] of [[0, 0], [0, 40], [40, 0]] as const) expect(() => drawAttic(w, h, 'day').paint(target)).not.toThrow();
    expect(put).not.toHaveBeenCalled();
    drawAttic(40, 40, 'day').paint(target);
    expect(put).toHaveBeenCalledOnce();
  });
});
