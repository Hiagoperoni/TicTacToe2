/** Partitura de cena: cada nota tem momento (0 a 1), som, volume e altura. */

import type { Sfx } from '../../audio/foley-recipes';

export type Note = readonly [at: number, id: Sfx, gain?: number, pitch?: number];
export type Score = readonly Note[];
export const every = (from: number, to: number, n: number, id: Sfx, gain = 0.6, pitch = 1, climb = 0): Note[] => Array.from({ length: n }, (_, i): Note => [from + ((to - from) * i) / Math.max(1, n - 1), id, gain, pitch + climb * i]);
