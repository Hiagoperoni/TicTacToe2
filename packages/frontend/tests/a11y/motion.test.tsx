// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyMotion, motionReduced } from '../../src/platform/motion';

const system = (reduce: boolean) => vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduce && query.includes('reduced-motion'), addEventListener: () => undefined }));
afterEach(() => vi.unstubAllGlobals());

describe('SPEC-016 I12: o ajuste vence o sistema', () => {
  it.each([
    [true, 'off', false], [false, 'on', true], [true, 'auto', true], [false, 'auto', false],
  ] as const)('sistema pede redução: %s, ajuste %s → reduz: %s', (reduce, choice, expected) => {
    system(reduce);
    applyMotion(choice);
    expect([motionReduced(), document.documentElement.dataset.motion]).toEqual([expected, expected ? 'reduce' : 'full']);
  });
});
