/**
 * Contrato de preferências e estatísticas locais (SPEC-005 §1.3, Zero-PII).
 */

import type { Difficulty } from '../ai/difficulty';
import { DEFAULT_SKIN, type SkinId } from './skins';
import { DEFAULT_PIECE_COLORS, type PieceColors } from './piece-colors';

export type ThemeId = 'light' | 'dark';
export type MobileInputMode = 'direct' | 'zoom-two-step';

/** Emenda SPEC-016: um JSON de textos por língua, em `packages/frontend/src/locales/`. */
export const LANGUAGE_CODES = [
  'pt-BR', 'en', 'fr', 'es', 'zh-Hans', 'ko', 'ja', 'ru', 'sw', 'ha',
  'am', 'ar', 'fa', 'tr', 'he', 'de', 'it', 'hi', 'id', 'vi',
] as const;
export type LanguageCode = (typeof LANGUAGE_CODES)[number];
/** `auto`: a língua do aparelho. */
export type LanguageChoice = LanguageCode | 'auto';
/** `auto`: o que o sistema pede. */
export type ReducedMotionChoice = 'auto' | 'on' | 'off';
export type HitPace = 'normal' | 'slow';

export const isLanguageChoice = (v: unknown): v is LanguageChoice => v === 'auto' || LANGUAGE_CODES.includes(v as LanguageCode);

export interface UserPreferences {
  readonly theme: ThemeId;
  readonly soundEnabled: boolean;
  readonly hapticsEnabled: boolean;
  readonly mobileInputMode: MobileInputMode;
  readonly defaultDifficulty: Difficulty;
  /** Emenda SPEC-012: skin do tabuleiro. */
  readonly skin: SkinId;
  /** Emenda SPEC-013: cor comprada de cada símbolo, aplicada sobre qualquer skin. */
  readonly pieceColors: PieceColors;
  /** Emenda SPEC-016: língua, animações e ritmo da sequência do golpe. */
  readonly language: LanguageChoice;
  readonly reducedMotion: ReducedMotionChoice;
  readonly hitPace: HitPace;
}

export interface LocalStats {
  readonly wins: number;
  readonly losses: number;
  readonly draws: number;
  readonly currentStreak: number;
  readonly bestStreak: number;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'light',
  soundEnabled: true,
  hapticsEnabled: true,
  mobileInputMode: 'zoom-two-step',
  defaultDifficulty: 'casual',
  skin: DEFAULT_SKIN,
  pieceColors: DEFAULT_PIECE_COLORS,
  language: 'auto',
  reducedMotion: 'auto',
  hitPace: 'normal',
};

export const DEFAULT_STATS: LocalStats = {
  wins: 0,
  losses: 0,
  draws: 0,
  currentStreak: 0,
  bestStreak: 0,
};

export interface PreferencesPort {
  readonly loadPreferences: () => UserPreferences;
  readonly savePreferences: (prefs: UserPreferences) => void;
  readonly loadStats: () => LocalStats;
  readonly saveStats: (stats: LocalStats) => void;
}
