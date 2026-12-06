// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { useTilt } from '../../src/ui/motion/use-tilt';

function Probe() {
  const ref = useTilt();
  return <div ref={ref} data-testid="probe" />;
}

function mockMedia(matches: Record<string, boolean>) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: matches[query] ?? false }));
  window.matchMedia = globalThis.matchMedia;
}

function setup() {
  vi.stubGlobal('requestAnimationFrame', undefined);
  const view = render(<Probe />);
  const el = view.getByTestId('probe');
  el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100, right: 200, bottom: 100, x: 0, y: 0, toJSON: () => ({}) });
  return el;
}

/** jsdom não tem PointerEvent: um MouseEvent com o tipo certo carrega clientX/Y. */
function move(el: HTMLElement, clientX: number, clientY: number) {
  el.dispatchEvent(new MouseEvent('pointermove', { clientX, clientY, bubbles: true }));
}

const FINE = '(hover: hover) and (pointer: fine)';
const REDUCED = '(prefers-reduced-motion: reduce)';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('inclinação do tabuleiro (SPEC-012 A5)', () => {
  it('com mouse, escreve --tx/--ty em [-1, 1] e volta a 0 ao sair', () => {
    mockMedia({ [FINE]: true });
    const el = setup();
    expect(el.dataset.tilt).toBe('on');
    move(el, 200, 25);
    expect(el.style.getPropertyValue('--tx')).toBe('1.000');
    expect(el.style.getPropertyValue('--ty')).toBe('-0.500');
    fireEvent.pointerLeave(el);
    expect(el.style.getPropertyValue('--tx')).toBe('0.000');
  });

  it('desligada com movimento reduzido', () => {
    mockMedia({ [FINE]: true, [REDUCED]: true });
    const el = setup();
    move(el, 200, 25);
    expect(el.dataset.tilt).toBeUndefined();
    expect(el.style.getPropertyValue('--tx')).toBe('');
  });

  it('desligada em telas de toque (sem hover fino)', () => {
    mockMedia({});
    const el = setup();
    move(el, 200, 25);
    expect(el.style.getPropertyValue('--tx')).toBe('');
  });
});
