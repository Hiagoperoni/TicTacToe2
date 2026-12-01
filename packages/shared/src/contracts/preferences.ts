/**
 * Contrato de preferências e estatísticas locais (SPEC-005 §1.3, Zero-PII).
 */

import type { Difficulty } from '../ai/difficulty';

export type ThemeId = 'light' | 'dark';
export type MobileInputMode = 'direct' | 'zoom-two-step';

export interface UserPreferences {
  readonly theme: ThemeId;
  readonly soundEnabled: boolean;
  readonly hapticsEnabled: boolean;
  readonly mobileInputMode: MobileInputMode;
  readonly defaultDifficulty: Difficulty;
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
