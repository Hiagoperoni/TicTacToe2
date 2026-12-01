/**
 * Sintetizador procedural 100% via Web Audio API (SPEC-005 A1):
 * instancia `new AudioContext()` de forma segura após gesto do usuário,
 * suporta arpejos/acordes multi-notas e modo silenciado.
 */

import { SOUND_RECIPES, type SoundEvent, type SoundRecipe } from './recipes';

export interface SynthController {
  readonly resume: () => Promise<void>;
  readonly play: (event: SoundEvent) => void;
  readonly setMuted: (muted: boolean) => void;
  readonly isMuted: () => boolean;
}

export interface SynthOptions {
  readonly createContext?: () => AudioContext | null;
  readonly initialMuted?: boolean;
}

const ATTACK_SEC = 0.004;

function createContextOrNull(factory: () => AudioContext | null): AudioContext | null {
  try {
    return factory();
  } catch {
    return null;
  }
}

function playRecipe(context: AudioContext, recipe: SoundRecipe): void {
  const now = context.currentTime;
  const master = context.createGain();
  master.gain.value = 0.85;
  master.connect(context.destination);

  for (const tone of recipe.tones) {
    const startAt = now + tone.delaySec;
    const endAt = startAt + Math.max(0.02, tone.durationSec);
    const oscillator = context.createOscillator();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();

    oscillator.type = tone.type;
    oscillator.frequency.setValueAtTime(Math.max(1, tone.fromHz), startAt);
    if (tone.toHz !== tone.fromHz) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, tone.toHz), endAt);
    }

    filter.type = tone.filter.type;
    filter.frequency.value = tone.filter.frequency;
    filter.Q.value = tone.filter.Q;

    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, tone.gain), startAt + ATTACK_SEC);
    gain.gain.exponentialRampToValueAtTime(0.0001, endAt);

    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(master);

    oscillator.start(startAt);
    oscillator.stop(endAt + 0.02);
  }
}

export function createSynth(options: SynthOptions = {}): SynthController {
  const createContext = options.createContext ?? (() => globalAudioContext());
  let contextCache: AudioContext | null = null;
  let muted = options.initialMuted ?? false;

  const resolveContext = (): AudioContext | null => {
    if (contextCache === null) contextCache = createContextOrNull(createContext);
    return contextCache;
  };

  return {
    play: (event) => {
      if (muted) return;
      const context = resolveContext();
      if (context === null) return;
      if (context.state === 'suspended') void context.resume();
      playRecipe(context, SOUND_RECIPES[event]);
    },
    resume: async () => {
      const context = resolveContext();
      if (context !== null) await context.resume();
    },
    setMuted: (nextMuted) => {
      muted = nextMuted;
    },
    isMuted: () => muted,
  };
}

function globalAudioContext(): AudioContext | null {
  const scope = globalThis as unknown as {
    readonly AudioContext?: new () => AudioContext;
    readonly webkitAudioContext?: new () => AudioContext;
  };
  const Ctor = scope.AudioContext ?? scope.webkitAudioContext;
  if (typeof Ctor !== 'function') return null;
  try {
    return new Ctor();
  } catch {
    return null;
  }
}
