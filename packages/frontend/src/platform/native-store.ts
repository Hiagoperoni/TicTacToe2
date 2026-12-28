/** Armazenamento nativo do aplicativo (SPEC-037): SharedPreferences no Android, UserDefaults no iOS. */

import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import type { NativeStore } from './device-storage';

const store: NativeStore = {
  all: async () => {
    const { keys } = await Preferences.keys();
    const pairs = await Promise.all(keys.map(async (key) => [key, (await Preferences.get({ key })).value] as const));
    return new Map(pairs.filter((pair): pair is readonly [string, string] => pair[1] !== null));
  },
  set: (key, value) => Preferences.set({ key, value }),
  remove: (key) => Preferences.remove({ key }),
};

export const isNativeApp = (): boolean => Capacitor.isNativePlatform();
export const nativeStore = (): NativeStore | null => (isNativeApp() ? store : null);
