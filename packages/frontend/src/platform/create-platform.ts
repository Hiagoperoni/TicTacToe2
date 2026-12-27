/**
 * Ponte única de plataforma (SPEC-006 §1): desacopla a UI das APIs Web e
 * Capacitor (Android/iOS) usando as portas `PreferencesPort` e `HapticsPort`.
 */

import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Preferences } from '@capacitor/preferences';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import type { HapticsPort, PreferencesPort, ThemeId } from '@ttt/shared/contracts';
import { createWebHaptics } from './web-haptics';
import { STATS_KEYS, createWebPreferences } from './web-preferences';

export interface PlatformBridge {
  readonly isNative: boolean;
  readonly preferences: PreferencesPort;
  readonly haptics: HapticsPort;
  readonly syncSystemTheme: (theme: ThemeId) => void;
  readonly onHardwareBack: (handler: () => boolean) => () => void;
}

const PREFS_KEY = 'ttt2:prefs:v1';

function createNativePreferences(fallback: PreferencesPort): PreferencesPort {
  return {
    loadPreferences: () => fallback.loadPreferences(),
    savePreferences: (prefs) => {
      fallback.savePreferences(prefs);
      void Preferences.set({ key: PREFS_KEY, value: JSON.stringify(prefs) }).catch(() => {});
    },
    loadStats: (rules) => fallback.loadStats(rules),
    saveStats: (stats, rules = 'classic') => {
      fallback.saveStats(stats, rules);
      void Preferences.set({ key: STATS_KEYS[rules], value: JSON.stringify(stats) }).catch(() => {});
    },
  };
}

function createNativeHaptics(isEnabled: () => boolean): HapticsPort {
  return {
    trigger: (event) => {
      if (!isEnabled()) return;
      if (event === 'tap') {
        void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
      } else if (event === 'confirm') {
        void Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {});
      } else if (event === 'quadrantWin' || event === 'victory') {
        void Haptics.notification({ type: NotificationType.Success }).catch(() => {});
      } else {
        void Haptics.notification({ type: NotificationType.Error }).catch(() => {});
      }
    },
  };
}

export function createPlatform(isHapticsEnabled: () => boolean): PlatformBridge {
  const isNative = Capacitor.isNativePlatform();
  const webPrefs = createWebPreferences();

  if (isNative) {
    void SplashScreen.hide().catch(() => {});
  }

  return {
    isNative,
    preferences: isNative ? createNativePreferences(webPrefs) : webPrefs,
    haptics: isNative ? createNativeHaptics(isHapticsEnabled) : createWebHaptics(isHapticsEnabled),
    syncSystemTheme: (theme) => {
      const color = theme === 'dark' ? '#0D1117' : '#F6F7FA';
      if (typeof document !== 'undefined') {
        const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
        if (meta !== null) meta.content = color;
      }
      if (isNative) {
        void StatusBar.setStyle({ style: theme === 'dark' ? Style.Dark : Style.Light }).catch(() => {});
        void StatusBar.setBackgroundColor({ color }).catch(() => {});
      }
    },
    onHardwareBack: (handler) => {
      if (!isNative) return () => {};
      const listener = CapApp.addListener('backButton', () => {
        if (!handler()) void CapApp.minimizeApp();
      });
      return () => {
        void listener.then((handle) => handle.remove());
      };
    },
  };
}
