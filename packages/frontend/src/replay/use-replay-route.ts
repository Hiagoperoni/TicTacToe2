/**
 * Rota do replay no App (SPEC-009 A2/A3): abre por "Rever partida" ou por link
 * `#replay=` (no carregamento e no `hashchange`), avisa link inválido e mantém o
 * App abaixo do limite de linhas.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { MatchRecord } from '@ttt/shared/contracts';
import { translate as t } from '../i18n/store';
import { pageHref } from '../platform/page-url';
import { clearHash, readReplayLink } from './replay-route';
import { browserShareEnv, copyPgn, shareReplay, type ShareEnv } from './share-replay';

/** Tempo do aviso de link inválido na tela. */
export const REPLAY_NOTICE_MS = 4_000;

export interface ReplayRoute {
  readonly record: MatchRecord | null;
  /** Muda a cada abertura: a tela remonta e o cursor volta ao fim da partida nova. */
  readonly openCount: number;
  readonly notice: string | null;
  readonly shareEnv: ShareEnv;
  /** Abre no fim da partida; a solução de um puzzle e o link recebido abrem no começo, sem entregar o final. */
  readonly open: (record: MatchRecord, fromStart?: boolean) => void;
  readonly fromStart: boolean;
  readonly close: () => void;
  readonly share: (record: MatchRecord) => ReturnType<typeof shareReplay>;
  readonly copyPgn: (record: MatchRecord) => ReturnType<typeof copyPgn>;
}

export function useReplayRoute(): ReplayRoute {
  const [opened, setOpened] = useState<{ readonly record: MatchRecord | null; readonly count: number; readonly fromStart: boolean }>({ record: null, count: 0, fromStart: false });
  const [notice, setNotice] = useState<string | null>(null);
  const shareEnv = useMemo(() => browserShareEnv(), []);

  useEffect(() => {
    const fromHash = () => {
      const link = readReplayLink(window.location.hash);
      if (link.kind === 'none') return;
      clearHash(window);
      if (link.kind === 'ok') setOpened((o) => ({ record: link.record, count: o.count + 1, fromStart: true }));
      else setNotice(t('replay.invalidLink'));
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, []);

  useEffect(() => {
    if (notice === null) return undefined;
    const id = setTimeout(() => setNotice(null), REPLAY_NOTICE_MS);
    return () => clearTimeout(id);
  }, [notice]);

  const share = useCallback((r: MatchRecord) => shareReplay(r, { ...shareEnv, href: pageHref() }, t('replay.title')), [shareEnv]);
  const copy = useCallback((r: MatchRecord) => copyPgn(r, shareEnv), [shareEnv]);

  const open = useCallback((r: MatchRecord, fromStart = false) => setOpened((o) => ({ record: r, count: o.count + 1, fromStart })), []);
  const close = useCallback(() => setOpened((o) => ({ ...o, record: null })), []);
  return { record: opened.record, openCount: opened.count, fromStart: opened.fromStart, notice, shareEnv, open, close, share, copyPgn: copy };
}
