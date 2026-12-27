/**
 * Adaptador Web de preferências e estatísticas locais (SPEC-005 A1, Zero-PII).
 */

import {
  DEFAULT_PREFERENCES,
  DEFAULT_STATS,
  isLanguageChoice,
  VOLUME_STEPS,
  isSkinId,
  parsePieceColors,
  type LocalStats,
  type PreferencesPort,
  type RuleSet,
  type ThemeId,
  type UserPreferences,
} from '@ttt/shared/contracts';

const PREFS_KEY = 'ttt2:prefs:v1';
/** Sobe quando as skins são refeitas: quem escolheu antes volta uma vez à Clássica (SPEC-025 §2.1). */
const SKIN_ERA = 2;
/** Com poderes a conta é outra (SPEC-032 T9): a sequência do clássico não muda. */
export const STATS_KEYS: Readonly<Record<RuleSet, string>> = { classic: 'ttt2:stats:v1', powers: 'ttt2:stats:powers:v1' };

function systemThemeFallback(): ThemeId {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

function safeReadJson<T>(key: string): Partial<T> | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? (parsed as Partial<T>) : null;
  } catch {
    return null;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Modo privado / cota cheia: mantém em memória sem falhar a partida.
  }
}

export function createWebPreferences(): PreferencesPort {
  return {
    loadPreferences: () => {
      const saved = safeReadJson<UserPreferences & { readonly skinEra: number }>(PREFS_KEY);
      const fallbackTheme = systemThemeFallback();
      if (saved === null) return { ...DEFAULT_PREFERENCES, theme: fallbackTheme };
      return {
        theme: saved.theme === 'dark' || saved.theme === 'light' || saved.theme === 'auto' ? saved.theme : fallbackTheme,
        soundEnabled: typeof saved.soundEnabled === 'boolean' ? saved.soundEnabled : DEFAULT_PREFERENCES.soundEnabled,
        hapticsEnabled: typeof saved.hapticsEnabled === 'boolean' ? saved.hapticsEnabled : DEFAULT_PREFERENCES.hapticsEnabled,
        mobileInputMode:
          saved.mobileInputMode === 'direct' || saved.mobileInputMode === 'zoom-two-step'
            ? saved.mobileInputMode
            : DEFAULT_PREFERENCES.mobileInputMode,
        defaultDifficulty:
          saved.defaultDifficulty === 'iniciante' ||
          saved.defaultDifficulty === 'casual' ||
          saved.defaultDifficulty === 'competitivo' ||
          saved.defaultDifficulty === 'mestre'
            ? saved.defaultDifficulty
            : DEFAULT_PREFERENCES.defaultDifficulty,
        skin: saved.skinEra === SKIN_ERA && isSkinId(saved.skin) ? saved.skin : DEFAULT_PREFERENCES.skin,
        pieceColors: parsePieceColors(saved.pieceColors),
        language: isLanguageChoice(saved.language) ? saved.language : DEFAULT_PREFERENCES.language,
        reducedMotion: saved.reducedMotion === 'on' || saved.reducedMotion === 'off' ? saved.reducedMotion : DEFAULT_PREFERENCES.reducedMotion,
        hitPace: saved.hitPace === 'slow' || saved.hitPace === 'fast' || saved.hitPace === 'fastest' ? saved.hitPace : DEFAULT_PREFERENCES.hitPace,
        volume: VOLUME_STEPS.find((v) => v === saved.volume) ?? DEFAULT_PREFERENCES.volume,
        textSize: saved.textSize === 'large' ? 'large' : DEFAULT_PREFERENCES.textSize,
      };
    },
    savePreferences: (prefs) => safeWriteJson(PREFS_KEY, { ...prefs, skinEra: SKIN_ERA }),
    loadStats: (rules = 'classic') => {
      const saved = safeReadJson<LocalStats>(STATS_KEYS[rules]);
      if (saved === null) return DEFAULT_STATS;
      return {
        wins: typeof saved.wins === 'number' ? saved.wins : 0,
        losses: typeof saved.losses === 'number' ? saved.losses : 0,
        draws: typeof saved.draws === 'number' ? saved.draws : 0,
        currentStreak: typeof saved.currentStreak === 'number' ? saved.currentStreak : 0,
        bestStreak: typeof saved.bestStreak === 'number' ? saved.bestStreak : 0,
      };
    },
    saveStats: (stats, rules = 'classic') => safeWriteJson(STATS_KEYS[rules], stats),
  };
}
