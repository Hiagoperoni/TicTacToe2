/**
 * Modal de preferências (SPEC-005 R5.6): tema, som, háptico e toque mobile.
 */

import { SKIN_IDS, type MobileInputMode, type ThemeId, type UserPreferences } from '@ttt/shared/contracts';
import { SKIN_LABELS } from '../skins/skin-catalog';
import { SkinScope } from '../skins/skin-context';
import { Mark } from '../ui/marks';

export interface SettingsModalProps {
  readonly prefs: UserPreferences;
  readonly onUpdate: (patch: Partial<UserPreferences>) => void;
  readonly onClose: () => void;
}

export function SettingsModal({ prefs, onUpdate, onClose }: SettingsModalProps) {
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

        <div>
          <div className="home__field-label">Skin do tabuleiro</div>
          <div className="skin-picker" role="radiogroup" aria-label="Skin do tabuleiro">
            {SKIN_IDS.map((skin) => (
              <button
                key={skin}
                type="button"
                role="radio"
                aria-checked={prefs.skin === skin}
                className="skin-card"
                data-testid={`skin-${skin}`}
                onClick={() => onUpdate({ skin })}
              >
                <span className="skin-preview" data-skin={skin} aria-hidden="true">
                  <SkinScope skin={skin}>
                    <span className="skin-preview__piece skin-preview__piece--x"><Mark id="X" seed={1} /></span>
                    <span className="skin-preview__piece skin-preview__piece--o"><Mark id="O" seed={2} /></span>
                  </SkinScope>
                </span>
                <span className="skin-card__name">{SKIN_LABELS[skin].name}</span>
                <span className="skin-card__blurb">{SKIN_LABELS[skin].blurb}</span>
              </button>
            ))}
          </div>
        </div>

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
