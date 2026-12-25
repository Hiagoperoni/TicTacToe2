/**
 * Sintetizador procedural 100% via Web Audio API (SPEC-005 A1):
 * instancia `new AudioContext()` de forma segura após gesto do usuário,
 * suporta arpejos/acordes multi-notas, ruídos de cena (SPEC-030 §2.7), volume e modo silenciado.
 */

import { Foley, setSpeaker, type SfxOptions } from './foley';
import type { Sfx } from './foley-recipes';
import { SOUND_RECIPES, type SoundEvent, type SoundRecipe } from './recipes';

export interface SynthController {
  readonly resume: () => Promise<void>;
  /** `pitch`: 1 = tom de fábrica; a conta do golpe sobe um pouco a cada parcela. */
  readonly play: (event: SoundEvent, pitch?: number) => void;
  readonly sfx: (id: Sfx, options?: SfxOptions) => void;
  /** Cala o que ainda não começou a tocar. */
  readonly hush: () => void;
  readonly setMuted: (muted: boolean) => void;
  readonly isMuted: () => boolean;
  /** De 0 a 1. */
  readonly setVolume: (volume: number) => void;
}

export interface SynthOptions {
  readonly createContext?: () => AudioContext | null;
  readonly initialMuted?: boolean;
  readonly initialVolume?: number;
}

const ATTACK_SEC = 0.004;
const HEADROOM = 0.85;

function createContextOrNull(factory: () => AudioContext | null): AudioContext | null {
  try {
    return factory();
  } catch {
    return null;
  }
}

function playRecipe(context: AudioContext, out: AudioNode, recipe: SoundRecipe, pitch: number): void {
  const now = context.currentTime;
  for (const tone of recipe.tones) {
    const startAt = now + tone.delaySec;
    const endAt = startAt + Math.max(0.02, tone.durationSec);
    const oscillator = context.createOscillator();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();

    oscillator.type = tone.type;
    oscillator.frequency.setValueAtTime(Math.max(1, tone.fromHz * pitch), startAt);
    if (tone.toHz !== tone.fromHz) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, tone.toHz * pitch), endAt);
    }

    filter.type = tone.filter.type;
    filter.frequency.value = tone.filter.frequency;
    filter.Q.value = tone.filter.Q;

    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, tone.gain), startAt + ATTACK_SEC);
    gain.gain.exponentialRampToValueAtTime(0.0001, endAt);

    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    oscillator.start(startAt);
    oscillator.stop(endAt + 0.02);
  }
}

/** Saída única: volume e um limitador, para a cena cheia não estourar a caixa. */
function mixerOf(context: AudioContext, volume: number): GainNode {
  const master = context.createGain();
  master.gain.value = volume * HEADROOM;
  if (typeof context.createDynamicsCompressor === 'function') {
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.ratio.value = 8;
    master.connect(limiter);
    limiter.connect(context.destination);
  } else master.connect(context.destination);
  return master;
}

export function createSynth(options: SynthOptions = {}): SynthController {
  const createContext = options.createContext ?? (() => globalAudioContext());
  let contextCache: AudioContext | null = null;
  let mixer: GainNode | null = null;
  let foley: Foley | null = null;
  let muted = options.initialMuted ?? false;
  let volume = options.initialVolume ?? 1;

  const resolveContext = (): AudioContext | null => {
    if (contextCache === null) contextCache = createContextOrNull(createContext);
    return contextCache;
  };
  const awake = (): { readonly context: AudioContext; readonly out: GainNode } | null => {
    const context = muted || volume === 0 ? null : resolveContext();
    if (context === null) return null;
    if (context.state === 'suspended') void context.resume();
    return { context, out: (mixer ??= mixerOf(context, volume)) };
  };

  const synth: SynthController = {
    play: (event, pitch = 1) => {
      const on = awake();
      if (on !== null) playRecipe(on.context, on.out, SOUND_RECIPES[event], pitch);
    },
    sfx: (id, how) => {
      const on = awake();
      // Aba dormindo não toca nada: o som sairia todo junto ao voltar.
      if (on === null || on.context.state !== 'running') return;
      (foley ??= new Foley(on.context, on.out)).play(id, how);
    },
    hush: () => foley?.hush(),
    resume: async () => {
      const context = resolveContext();
      if (context !== null) await context.resume();
    },
    setMuted: (nextMuted) => {
      muted = nextMuted;
      if (muted) foley?.hush();
    },
    isMuted: () => muted,
    setVolume: (next) => {
      volume = Math.max(0, Math.min(1, next));
      if (mixer !== null) mixer.gain.value = volume * HEADROOM;
    },
  };
  setSpeaker({ play: synth.sfx, hush: synth.hush });
  return synth;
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
