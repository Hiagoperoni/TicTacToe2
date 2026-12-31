/** Preferências que valem no documento inteiro: tema, tamanho do texto, movimento e som. */

import { useEffect } from 'react';
import type { ThemeId, UserPreferences } from '@ttt/shared/contracts';
import type { SynthController } from '../audio/synth';
import { slantOf, themeAt, tintAt, useClock, useSky } from '../pixel/sky';
import { applyMotion } from '../platform/motion';

/** Quatro degraus de volume; o ouvido percebe a razão, não a diferença. */
export const VOLUME = { 1: 0.18, 2: 0.4, 3: 0.7, 4: 1 } as const;

const sameHour = (now: Date): number => now.getHours();

export function useAppliedPrefs(prefs: UserPreferences, synth: SynthController, syncTheme: (theme: ThemeId) => void): ThemeId {
  const clock = useClock(sameHour, String);
  const theme = themeAt(prefs.theme, new Date(2000, 0, 1, clock));
  const sky = useSky();
  useEffect(() => {
    synth.setMuted(!prefs.soundEnabled);
    synth.setVolume(VOLUME[prefs.volume]);
  }, [prefs.soundEnabled, prefs.volume, synth]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    syncTheme(theme);
  }, [theme]);
  // As sombras do CSS caem para o mesmo lado que a luz da janela.
  useEffect(() => document.documentElement.style.setProperty('--cast', (slantOf(sky) * 2.6).toFixed(2)), [sky]);
  // …e têm a cor que a luz da hora deixa.
  useEffect(() => document.documentElement.style.setProperty('--sh', tintAt(sky, theme).join(' ')), [sky, theme]);
  useEffect(() => {
    document.documentElement.dataset.text = prefs.textSize;
  }, [prefs.textSize]);
  useEffect(() => applyMotion(prefs.reducedMotion), [prefs.reducedMotion]);
  return theme;
}
