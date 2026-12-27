/**
 * Ajustes (SPEC-005 R5.6 · SPEC-016 A2): língua, tema, movimento, ritmo do golpe, toque,
 * som e vibração. A língua vem primeiro: é o que procura quem não entende o resto.
 */

import { useState } from 'react';
import { LANGUAGE_CODES, VOLUME_STEPS, type LanguageChoice, type UserPreferences } from '@ttt/shared/contracts';
import { Dialog } from '../a11y/Dialog';
import { sfx } from '../audio/foley';
import { languageInfo } from '../i18n/languages';
import { useI18n } from '../i18n/use-i18n';

export interface SettingsModalProps {
  readonly prefs: UserPreferences;
  readonly onUpdate: (patch: Partial<UserPreferences>) => void;
  readonly onClose: () => void;
  /** SPEC-013: atalho para o modal "Skins/Temas". */
  readonly onOpenSkins?: () => void;
}

interface SegmentedProps<T extends string> {
  readonly label: string;
  readonly testId: string;
  readonly value: T;
  readonly options: readonly (readonly [T, string])[];
  readonly onPick: (value: T) => void;
}

function Segmented<T extends string>({ label, testId, value, options, onPick }: SegmentedProps<T>) {
  return (
    <div role="group" aria-label={label}>
      <div className="home__field-label" aria-hidden="true">{label}</div>
      <div className="segmented">
        {options.map(([id, text]) => (
          <button key={id} type="button" className="segmented__item" data-testid={`${testId}-${id}`} aria-pressed={value === id} onClick={() => onPick(id)}>
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

function LanguageRow({ choice, onSaved }: { readonly choice: LanguageChoice; readonly onSaved: (choice: LanguageChoice) => void }) {
  const { t, language, setLanguage } = useI18n();
  const [failed, setFailed] = useState(false);
  const pick = async (next: LanguageChoice) => {
    const result = await setLanguage(next);
    setFailed(result === 'failed');
    if (result === 'ok') onSaved(next);
  };
  return (
    <div className="language">
      <label className="home__field-label" htmlFor="language-select">🌐 {t('settings.language')}</label>
      <select id="language-select" className="language__select" data-testid="language-select" value={choice} onChange={(e) => void pick(e.target.value as LanguageChoice)}>
        <option value="auto">{t('settings.languageAuto')}</option>
        {LANGUAGE_CODES.map((code) => (
          <option key={code} value={code} lang={code}>{languageInfo(code).nativeName}</option>
        ))}
      </select>
      {failed ? <p className="language__failed" role="alert" data-testid="language-failed">{t('settings.languageFailed')}</p> : null}
      {languageInfo(language).review === 'pending' ? <p className="skins-note" data-testid="language-review">{t('settings.review')}</p> : null}
    </div>
  );
}

export function SettingsModal({ prefs, onUpdate, onClose, onOpenSkins }: SettingsModalProps) {
  const { t } = useI18n();
  return (
    <Dialog labelledBy="settings-title" testId="settings-modal" onClose={onClose}>
      <div className="modal-card">
        <div className="modal-card__header">
          <h2 id="settings-title" className="modal-card__title">{t('hud.settings')}</h2>
          <button type="button" className="icon-btn" data-testid="close-settings" onClick={onClose}>
            {t('common.close')}
          </button>
        </div>

        <LanguageRow choice={prefs.language} onSaved={(language) => onUpdate({ language })} />

        <Segmented label={t('settings.appearance')} testId="theme" value={prefs.theme} onPick={(theme) => onUpdate({ theme })} options={[['light', t('home.light')], ['dark', t('home.dark')], ['auto', t('settings.byClock')]]} />
        <Segmented label={t('settings.text')} testId="text" value={prefs.textSize} onPick={(textSize) => onUpdate({ textSize })} options={[['normal', t('settings.textNormal')], ['large', t('settings.textLarge')]]} />

        {onOpenSkins !== undefined ? (
          <div className="setting-row">
            <span>{t('settings.skinsRow')}</span>
            <button type="button" className="icon-btn" data-testid="settings-open-skins" onClick={onOpenSkins}>
              {t('home.skins')}
            </button>
          </div>
        ) : null}

        <Segmented
          label={t('settings.motion')}
          testId="motion"
          value={prefs.reducedMotion}
          onPick={(reducedMotion) => onUpdate({ reducedMotion })}
          options={[['auto', t('settings.auto')], ['on', t('settings.yes')], ['off', t('settings.no')]]}
        />
        <Segmented label={t('settings.pace')} testId="pace" value={prefs.hitPace} onPick={(hitPace) => onUpdate({ hitPace })} options={[['slow', t('settings.paceSlow')], ['normal', t('settings.paceNormal')], ['fast', t('settings.paceFast')], ['fastest', t('settings.paceFastest')]]} />
        <Segmented
          label={t('settings.touch')}
          testId="touch"
          value={prefs.mobileInputMode}
          onPick={(mobileInputMode) => onUpdate({ mobileInputMode })}
          options={[['zoom-two-step', t('settings.zoom')], ['direct', t('settings.direct')]]}
        />

        <div className="setting-row">
          <span id="setting-sound">{t('settings.sound')}</span>
          <button type="button" className="icon-btn" data-testid="setting-sound" aria-describedby="setting-sound" aria-pressed={prefs.soundEnabled} onClick={() => onUpdate({ soundEnabled: !prefs.soundEnabled })}>
            {prefs.soundEnabled ? t('settings.soundOn') : t('settings.soundOff')}
          </button>
        </div>
        {prefs.soundEnabled ? (
          <Segmented
            label={t('settings.volume')}
            testId="volume"
            value={`${prefs.volume}`}
            onPick={(step) => {
              const volume = VOLUME_STEPS.find((v) => `${v}` === step)!;
              onUpdate({ volume });
              // Já no volume novo: é o que se está escolhendo.
              setTimeout(() => sfx('coin'), 60);
            }}
            options={VOLUME_STEPS.map((v) => [`${v}`, `${v}`] as const)}
          />
        ) : null}
        <div className="setting-row">
          <span id="setting-haptics">{t('settings.haptics')}</span>
          <button type="button" className="icon-btn" data-testid="setting-haptics" aria-describedby="setting-haptics" aria-pressed={prefs.hapticsEnabled} onClick={() => onUpdate({ hapticsEnabled: !prefs.hapticsEnabled })}>
            {prefs.hapticsEnabled ? t('settings.hapticsOn') : t('settings.hapticsOff')}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
