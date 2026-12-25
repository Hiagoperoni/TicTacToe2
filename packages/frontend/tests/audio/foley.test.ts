import { describe, expect, it, vi } from 'vitest';
import { Foley } from '../../src/audio/foley';
import { FOLEY, type Sfx } from '../../src/audio/foley-recipes';
import { CRAFT_SCORE, FALL_SCORE, HIT_SCORE, POWER_SCORE, WIN_SCORE } from '../../src/battle/fx/score';

function fakeContext() {
  const param = () => ({ value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });
  const start = vi.fn();
  const gains: { readonly disconnect: ReturnType<typeof vi.fn> }[] = [];
  const context = {
    currentTime: 0,
    sampleRate: 100,
    createGain: () => {
      const node = { gain: param(), connect: vi.fn(), disconnect: vi.fn() };
      gains.push(node);
      return node;
    },
    createOscillator: () => ({ type: 'sine', frequency: param(), connect: vi.fn(), start, stop: vi.fn() }),
    createBiquadFilter: () => ({ type: 'lowpass', frequency: param(), Q: param(), connect: vi.fn() }),
    createBuffer: (_: number, size: number) => ({ getChannelData: () => new Float32Array(size) }),
    createBufferSource: () => ({ buffer: null, loop: false, connect: vi.fn(), start, stop: vi.fn() }),
  };
  return { context, start, gains };
}
const make = () => {
  const fake = fakeContext();
  return { ...fake, foley: new Foley(fake.context as unknown as AudioContext, {} as AudioNode, () => 0.5) };
};

describe('ruídos de cena (SPEC-030 §2.7)', () => {
  it('todo som existe, é curto e não passa do volume seguro', () => {
    for (const [id, layers] of Object.entries(FOLEY)) {
      const { foley, start } = make();
      foley.play(id as Sfx);
      expect(start, id).toHaveBeenCalledTimes(layers.length);
      for (const layer of layers) {
        expect((layer.at ?? 0) + layer.ms, id).toBeLessThanOrEqual(1_500);
        expect(layer.gain, id).toBeLessThan(1);
      }
    }
  });

  it('sons iguais colados viram um só, e a cena cheia tem um teto de vozes', () => {
    const { foley, start } = make();
    foley.play('tap');
    foley.play('tap');
    expect(start).toHaveBeenCalledTimes(FOLEY.tap.length);
    const before = start.mock.calls.length;
    for (const id of Object.keys(FOLEY) as Sfx[]) foley.play(id);
    const extra = Object.keys(FOLEY).filter((id) => id !== 'tap').slice(0, 11).reduce((n, id) => n + FOLEY[id as Sfx].length, 0);
    expect(start.mock.calls.length - before).toBe(extra);
  });

  it('pular a cena cala só o que ainda não começou', () => {
    const { foley, gains } = make();
    foley.play('boom');
    const playing = gains[0]!;
    const from = gains.length;
    foley.play('coin', { waitMs: 500 });
    foley.hush();
    expect(playing.disconnect).not.toHaveBeenCalled();
    expect(gains[from]!.disconnect).toHaveBeenCalled();
  });

  it('cada chefe, técnica e golpe tem trilha própria', () => {
    for (const book of [CRAFT_SCORE, HIT_SCORE, POWER_SCORE, WIN_SCORE, FALL_SCORE]) {
      const all = Object.values(book).map((score) => JSON.stringify(score));
      expect(new Set(all).size).toBe(all.length);
    }
  });
});
