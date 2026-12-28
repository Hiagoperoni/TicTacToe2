/**
 * Porta trancada do menu (SPEC-022 §2.10): continua à vista, com cadeado, e responde "Em breve"
 * ao passar o mouse, ao receber foco e ao toque. Fica no caminho do teclado para ser descoberta.
 */

import { useEffect, useState } from 'react';
import { PixelSprite } from '../characters/PixelSprite';
import { announce } from '../a11y/announcer';
import type { ItemSprite } from '../items/item';
import { MENU_ART } from '../items/menu';
import { resolveOnlineTransport } from '../net/config';
import { useT } from '../i18n/use-i18n';

export type LockableMode = 'classic' | 'daily' | 'online' | 'puzzles';

/**
 * Compilação publicada sem servidor de salas: o Online (e a ranqueada, que mora nele) fica trancado
 * em vez de levar a um erro. Abre sozinho quando a compilação recebe `VITE_ROOM_SERVER_URL`.
 */
export const lockedModes = (env: Pick<ImportMetaEnv, 'PROD' | 'VITE_ROOM_SERVER_URL' | 'VITE_ONLINE_TRANSPORT'>): readonly LockableMode[] =>
  env.PROD && !env.VITE_ROOM_SERVER_URL?.trim() && resolveOnlineTransport(env.VITE_ONLINE_TRANSPORT) === 'ws' ? ['online'] : [];
export const LOCKED_MODES = lockedModes(import.meta.env);

/** Tempo do aviso depois do toque. */
const SHOWN_MS = 1800;

export interface LockedItemProps {
  readonly id: LockableMode;
  readonly name: string;
  readonly sprite: ItemSprite;
  readonly className: string;
}

export function LockedItem({ id, name, sprite, className }: LockedItemProps) {
  const t = useT();
  const [told, setTold] = useState(0);
  useEffect(() => {
    if (told === 0) return;
    const timer = setTimeout(() => setTold(0), SHOWN_MS);
    return () => clearTimeout(timer);
  }, [told]);
  const tell = () => {
    setTold((n) => n + 1);
    announce(`${name}: ${t('home.soon')}`);
  };
  return (
    <button type="button" className={`${className} menu-item--locked`} data-testid={`locked-${id}`} aria-disabled="true" data-told={told > 0} onClick={tell}>
      <PixelSprite sprite={sprite} pose="item" className="menu-item__art" />
      <span>{name}</span>
      <PixelSprite sprite={MENU_ART.lock} pose="item" className="menu-item__lock" />
      <span className="menu-item__soon"><span className="ttt-visually-hidden">, </span>{t('home.soon')}</span>
    </button>
  );
}
