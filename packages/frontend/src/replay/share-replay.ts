/**
 * Compartilhar replay (SPEC-009 R9.6): link `#replay=` via Web Share quando houver,
 * senão copiar; PGN sempre por cópia. Portas injetáveis para teste.
 */

import type { MatchRecord } from '@ttt/shared/contracts';
import { toPgn } from '@ttt/shared/notation';
import { toMatchHash } from '@ttt/shared/versus';
import { pageHref } from '../platform/page-url';

export interface ShareEnv {
  /** `navigator.share` quando existir. */
  readonly share?: (data: { readonly url: string; readonly title: string; readonly text?: string }) => Promise<void>;
  readonly copy?: (text: string) => Promise<void>;
  /** Endereço da página (o hash atual é descartado). */
  readonly href: string;
}

export type ShareOutcome = 'shared' | 'copied' | 'failed';

/** URL do replay; `null` se a partida não parte da posição inicial. */
export function replayUrl(record: MatchRecord, href: string): string | null {
  const hash = toMatchHash(record);
  return hash === null ? null : `${href.split('#')[0]}#${hash}`;
}

async function copyText(env: ShareEnv, text: string): Promise<ShareOutcome> {
  if (env.copy === undefined) return 'failed';
  try {
    await env.copy(text);
    return 'copied';
  } catch {
    return 'failed';
  }
}

export async function shareReplay(record: MatchRecord, env: ShareEnv, title: string): Promise<ShareOutcome> {
  const url = replayUrl(record, env.href);
  if (url === null) return 'failed';
  if (env.share !== undefined) {
    try {
      await env.share({ url, title });
      return 'shared';
    } catch {
      // cancelado ou bloqueado: cai no copiar
    }
  }
  return copyText(env, url);
}

export const copyPgn = (record: MatchRecord, env: ShareEnv): Promise<ShareOutcome> => copyText(env, toPgn(record));

/** Portas reais do navegador. */
export function browserShareEnv(): ShareEnv {
  const nav = typeof navigator === 'undefined' ? undefined : navigator;
  return {
    share: typeof nav?.share === 'function' ? (data) => nav.share(data) : undefined,
    copy: nav?.clipboard !== undefined ? (text) => nav.clipboard.writeText(text) : undefined,
    href: pageHref(),
  };
}
