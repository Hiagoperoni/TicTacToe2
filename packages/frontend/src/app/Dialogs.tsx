/** Ajustes e Skins/Temas (SPEC-025 §2.3): abrem por cima de qualquer tela, até no meio de uma luta. */

import type { UserPreferences } from '@ttt/shared/contracts';
import { SettingsModal } from '../screens/SettingsModal';
import { SkinsModal } from '../screens/SkinsModal';

export type OpenDialog = false | 'settings' | 'skins';

export interface DialogsProps {
  readonly open: OpenDialog;
  readonly prefs: UserPreferences;
  readonly onUpdate: (patch: Partial<UserPreferences>) => void;
  readonly onOpen: (next: OpenDialog) => void;
}

export function Dialogs({ open, prefs, onUpdate, onOpen }: DialogsProps) {
  if (open === false) return null;
  const close = () => onOpen(false);
  // Só existe enquanto há janela aberta: uma camada tornaria `inert` o que já estivesse aqui.
  return (
    <div className="app-dialogs">
      {open === 'settings' ? <SettingsModal prefs={prefs} onUpdate={onUpdate} onClose={close} onOpenSkins={() => onOpen('skins')} /> : <SkinsModal prefs={prefs} onUpdate={onUpdate} onClose={close} />}
    </div>
  );
}
