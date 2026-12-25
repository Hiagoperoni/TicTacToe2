/**
 * Toca os ruídos de cena (SPEC-030 §2.7). Cada batida sai um pouco diferente da anterior — tom e
 * volume variam — e sons iguais colados viram um só: cena cheia não vira barulheira.
 */

import { FOLEY, type Layer, type Sfx } from './foley-recipes';

export interface SfxOptions {
  /** De 0 a 1. */
  readonly gain?: number;
  /** 1 = tom de fábrica. */
  readonly pitch?: number;
  /** De -1 (esquerda) a 1 (direita). */
  readonly pan?: number;
  readonly waitMs?: number;
}

/** O mesmo som não repete antes disto, e nunca há mais vozes do que isto. */
const GAP_SEC = 0.055;
const VOICES = 12;
const QUIET = 0.0001;

interface Voice {
  readonly out: GainNode;
  readonly startsAt: number;
  readonly endsAt: number;
}

export class Foley {
  private readonly heard = new Map<Sfx, number>();
  private voices: Voice[] = [];
  private noise: AudioBuffer | null = null;

  constructor(
    private readonly context: AudioContext,
    private readonly out: AudioNode,
    private readonly chance: () => number = Math.random,
  ) {}

  play(id: Sfx, { gain = 1, pitch = 1, pan = 0, waitMs = 0 }: SfxOptions = {}): void {
    const { context } = this;
    const at = context.currentTime + waitMs / 1_000;
    this.voices = this.voices.filter((v) => v.endsAt > context.currentTime);
    const last = this.heard.get(id);
    if ((last !== undefined && Math.abs(at - last) < GAP_SEC) || this.voices.length >= VOICES) return;
    this.heard.set(id, at);
    const layers: readonly Layer[] = FOLEY[id];
    const tune = pitch * (0.94 + this.chance() * 0.12);
    const master = context.createGain();
    master.gain.value = Math.min(1, gain) * (0.85 + this.chance() * 0.15);
    if (typeof context.createStereoPanner === 'function') {
      const side = context.createStereoPanner();
      side.pan.value = Math.max(-0.7, Math.min(0.7, pan));
      master.connect(side);
      side.connect(this.out);
    } else master.connect(this.out);
    layers.forEach((layer) => this.layer(layer, at, tune, master));
    this.voices.push({ out: master, startsAt: at, endsAt: at + Math.max(...layers.map((l) => (l.at ?? 0) + l.ms)) / 1_000 });
  }

  /** A cena foi pulada: o que ainda não começou não toca mais. */
  hush(): void {
    const now = this.context.currentTime;
    this.voices = this.voices.filter((v) => {
      if (v.startsAt <= now + 0.02) return true;
      v.out.disconnect();
      return false;
    });
  }

  private layer(layer: Layer, base: number, tune: number, to: AudioNode): void {
    const { context } = this;
    const start = base + (layer.at ?? 0) / 1_000;
    const end = start + layer.ms / 1_000;
    const gain = context.createGain();
    gain.gain.setValueAtTime(QUIET, start);
    gain.gain.exponentialRampToValueAtTime(layer.gain, start + Math.max(0.003, (layer.swell ?? 0) / 1_000));
    gain.gain.exponentialRampToValueAtTime(QUIET, end);
    gain.connect(to);
    if ('wave' in layer) {
      const osc = context.createOscillator();
      osc.type = layer.wave;
      osc.frequency.setValueAtTime(layer.from * tune, start);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, layer.to * tune), end);
      osc.connect(gain);
      osc.start(start);
      osc.stop(end + 0.02);
      return;
    }
    const source = context.createBufferSource();
    source.buffer = this.hiss();
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = layer.noise;
    filter.Q.value = layer.q ?? 0.8;
    filter.frequency.setValueAtTime(layer.from * tune, start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(20, layer.to * tune), end);
    source.connect(filter);
    filter.connect(gain);
    source.start(start, this.chance());
    source.stop(end + 0.02);
  }

  private hiss(): AudioBuffer {
    if (this.noise !== null) return this.noise;
    const buffer = this.context.createBuffer(1, this.context.sampleRate * 2, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return (this.noise = buffer);
  }
}

/** Quem está em cena não conhece o sintetizador: fala com este recado, e quem ouve decide. */
type Speaker = { readonly play: (id: Sfx, options?: SfxOptions) => void; readonly hush: () => void };
let speaker: Speaker | null = null;
export const setSpeaker = (next: Speaker | null): void => void (speaker = next);
export const sfx = (id: Sfx, options?: SfxOptions): void => speaker?.play(id, options);
export const hushSfx = (): void => speaker?.hush();
