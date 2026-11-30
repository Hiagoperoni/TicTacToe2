import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSynth } from '../../src/audio/synth';

function mockAudioContextCtor() {
  const start = vi.fn();
  const stop = vi.fn();
  const connect = vi.fn();
  const resume = vi.fn().mockResolvedValue(undefined);
  const param = () => ({
    value: 0,
    setValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  });

  class FakeAudioContext {
    currentTime = 0;
    state: AudioContextState = 'suspended';
    destination = {} as AudioDestinationNode;
    resume = resume;
    createGain = vi.fn(() => ({ gain: param(), connect }));
    createOscillator = vi.fn(() => ({ type: 'sine', frequency: param(), connect, start, stop }));
    createBiquadFilter = vi.fn(() => ({ type: 'lowpass', frequency: param(), Q: param(), connect }));
  }

  return { FakeAudioContext, start, stop, resume };
}

describe('Synth (SPEC-005 A1)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('play não lança com contexto indisponível (jsdom) e resume resolve', async () => {
    const synth = createSynth({ createContext: () => null });
    expect(() => synth.play('impact')).not.toThrow();
    expect(() => synth.play('select')).not.toThrow();
    expect(() => synth.play('quadrantWin')).not.toThrow();
    expect(() => synth.play('error')).not.toThrow();
    expect(() => synth.play('gameOverWin')).not.toThrow();
    expect(() => synth.play('gameOverLose')).not.toThrow();
    await expect(synth.resume()).resolves.toBeUndefined();
  });

  it('instancia AudioContext global via new, sintetiza arpejo/acorde e respeita mute', async () => {
    const { FakeAudioContext, start, resume } = mockAudioContextCtor();
    vi.stubGlobal('AudioContext', FakeAudioContext);

    const synth = createSynth();
    await synth.resume();
    expect(resume).toHaveBeenCalledTimes(1);

    synth.play('quadrantWin');
    expect(start).toHaveBeenCalledTimes(3); // 3 notas do arpejo

    synth.setMuted(true);
    synth.play('gameOverWin');
    expect(start).toHaveBeenCalledTimes(3);
  });
});
