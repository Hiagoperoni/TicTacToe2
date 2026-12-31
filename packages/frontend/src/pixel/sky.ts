/**
 * O céu da janela na hora do aparelho (SPEC-030 §2.9): só o relógio, sem pedir localização.
 * O sol cruza a janela das 6 às 18 e a lua das 18 às 6; a luz e as sombras vão junto.
 */

import { useEffect, useState } from 'react';
import type { ThemeChoice, ThemeId } from '@ttt/shared/contracts';

export interface Sky {
  /** Caminho do astro na janela: 0 nasce, 0,5 está no alto, 1 se põe. */
  readonly at: number;
  /** Idade da lua: 0 nova, 0,5 cheia. */
  readonly moon: number;
}

/** Meio-dia de lua cheia: o cenário de referência, para desenhar sem relógio. */
export const NOON: Sky = { at: 0.5, moon: 0.5 };

const DAY = 86_400_000;
/** Uma lua nova conhecida (6 de janeiro de 2000, 18h14 UTC) e o mês lunar médio. */
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const LUNATION = 29.530588 * DAY;
/** O desenho anda de 5 em 5 minutos: menos que isso não muda um pixel. */
const STEPS = 144;

export function skyAt(date: Date): Sky {
  const hour = date.getHours() + date.getMinutes() / 60;
  const at = Math.floor((((hour + 6) % 12) / 12) * STEPS) / STEPS;
  const age = (((date.getTime() - NEW_MOON) % LUNATION) + LUNATION) % LUNATION;
  return { at, moon: Math.round((age / LUNATION) * 30) / 30 };
}

export const themeAt = (choice: ThemeChoice, date: Date): ThemeId =>
  choice !== 'auto' ? choice : date.getHours() >= 6 && date.getHours() < 18 ? 'light' : 'dark';

/** Quanto o feixe anda para o lado por linha: a pino de manhã, deitado no fim da tarde. */
export const slantOf = ({ at }: Sky): number => -0.15 - at;

/** Perto do horizonte a luz do dia fica alaranjada. */
export const lowSun = ({ at }: Sky): boolean => at < 0.12 || at > 0.88;

/**
 * Cor da sombra (SPEC-039 §6): o que falta na luz da hora, sem cair no cinza em cima da madeira.
 * Sol amarelo faz ameixa; sol baixo, laranja, faz índigo; lua fria faz vinho.
 */
export const tintAt = (sky: Sky, theme: ThemeId): readonly [number, number, number] => (theme === 'dark' ? [96, 20, 78] : lowSun(sky) ? [52, 28, 120] : [84, 20, 104]);

/** Relógio do aparelho, conferido a cada meio minuto; só redesenha quando algo muda. */
export function useClock<T>(read: (now: Date) => T, key: (value: T) => string): T {
  const [value, setValue] = useState(() => read(new Date()));
  useEffect(() => {
    const tick = () => setValue((old) => { const now = read(new Date()); return key(now) === key(old) ? old : now; });
    tick();
    const timer = setInterval(tick, 30_000);
    return () => clearInterval(timer);
  }, [read, key]);
  return value;
}

const skyKey = (sky: Sky): string => `${sky.at} ${sky.moon}`;
export const useSky = (): Sky => useClock(skyAt, skyKey);
