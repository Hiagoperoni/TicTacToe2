/** Contar o resultado do Desafio do dia (SPEC-036 §6): só o dia, o resultado e a sequência; nada que entregue a solução. */

import type { Translate } from '../i18n/types';
import type { ShareEnv, ShareOutcome } from '../replay/share-replay';
import type { DailyResult } from './progress';

export function dailyText(t: Translate, day: string, result: DailyResult, streak: number): string {
  return [t('app.name'), t('puzzles.daily'), day, t(result === 'solved' ? 'puzzles.solved' : 'puzzles.failed'), ...(streak > 0 ? [t('puzzles.streak', { n: streak })] : [])].join(' · ');
}

export async function shareDaily(env: ShareEnv, text: string): Promise<ShareOutcome> {
  const url = env.href.split('#')[0]!;
  if (env.share !== undefined) {
    try {
      await env.share({ url, title: text, text });
      return 'shared';
    } catch {
      // cancelado ou bloqueado: cai no copiar
    }
  }
  try {
    if (env.copy === undefined) return 'failed';
    await env.copy(`${text}\n${url}`);
    return 'copied';
  } catch {
    return 'failed';
  }
}
