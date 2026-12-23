/** Botão de Ajustes das telas da História (SPEC-025 §2.3). Sem quem abra a janela, não aparece. */

import { createContext, useContext } from 'react';
import { useT } from '../i18n/use-i18n';
import { Icon } from '../ui/icons';

export const OpenSettings = createContext<(() => void) | null>(null);

export function SettingsButton() {
  const t = useT();
  const open = useContext(OpenSettings);
  if (open === null) return null;
  return (
    <button type="button" className="icon-btn icon-btn--square settings-btn" aria-label={t('hud.settings')} data-testid="story-settings" onClick={open}>
      <Icon id="settings" />
    </button>
  );
}
