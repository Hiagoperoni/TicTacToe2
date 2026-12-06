/**
 * Modal de preferências (SPEC-005 R5.6): tema, som, háptico e toque mobile.
 */

import type { MobileInputMode, ThemeId, UserPreferences } from '@ttt/shared/contracts';

export interface SettingsModalProps {
  readonly prefs: UserPreferences;
  readonly onUpdate: (patch: Partial<UserPreferences>) => void;
  readonly onClose: () => void;
  /** SPEC-013: atalho para o modal "Skins/Temas". */
  readonly onOpenSkins?: () => void;
}

export function SettingsModal({ prefs, onUpdate, onClose, onOpenSkins }: SettingsModalProps) {
  const setTheme = (theme: ThemeId) => onUpdate({ theme });
  const setMobileMode = (mobileInputMode: MobileInputMode) => onUpdate({ mobileInputMode });

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="settings-title" data-testid="settings-modal">
      <div className="modal-card">
        <div className="modal-card__header">
          <h2 id="settings-title" className="modal-card__title">Ajustes</h2>
          <button type="button" className="icon-btn" data-testid="close-settings" onClick={onClose}>
            Fechar
          </button>
        </div>

        <div>
          <div className="home__field-label">Aparência</div>
          <div className="segmented">
            <button
              type="button"
              className="segmented__item"
              aria-pressed={prefs.theme === 'light'}
              onClick={() => setTheme('light')}
            >
              Claro
            </button>
            <button
              type="button"
              className="segmented__item"
              aria-pressed={prefs.theme === 'dark'}
              onClick={() => setTheme('dark')}
            >
              Escuro
            </button>
          </div>
        </div>

        {onOpenSkins !== undefined ? (
          <div className="setting-row">
            <span>Skins e cores das peças</span>
            <button type="button" className="icon-btn" data-testid="settings-open-skins" onClick={onOpenSkins}>
              Skins/Temas
            </button>
          </div>
        ) : null}

        <div>
          <div className="home__field-label">Toque no celular</div>
          <div className="segmented">
            <button
              type="button"
              className="segmented__item"
              aria-pressed={prefs.mobileInputMode === 'zoom-two-step'}
              onClick={() => setMobileMode('zoom-two-step')}
            >
              Zoom + 2 toques
            </button>
            <button
              type="button"
              className="segmented__item"
              aria-pressed={prefs.mobileInputMode === 'direct'}
              onClick={() => setMobileMode('direct')}
            >
              Toque direto
            </button>
          </div>
        </div>

        <div className="setting-row">
          <span>Efeitos sonoros</span>
          <button
            type="button"
            className="icon-btn"
            aria-pressed={prefs.soundEnabled}
            onClick={() => onUpdate({ soundEnabled: !prefs.soundEnabled })}
          >
            {prefs.soundEnabled ? 'Ligado' : 'Desligado'}
          </button>
        </div>

        <div className="setting-row">
          <span>Vibração (celular)</span>
          <button
            type="button"
            className="icon-btn"
            aria-pressed={prefs.hapticsEnabled}
            onClick={() => onUpdate({ hapticsEnabled: !prefs.hapticsEnabled })}
          >
            {prefs.hapticsEnabled ? 'Ligada' : 'Desligada'}
          </button>
        </div>
      </div>
    </div>
  );
}
