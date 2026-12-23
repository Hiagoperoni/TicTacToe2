/**
 * Modal "Como Jogar" em 3 passos diretos (SPEC-005 R5.5).
 */

import { Dialog } from '../a11y/Dialog';
import { useT } from '../i18n/use-i18n';

export function TutorialModal({ onClose }: { readonly onClose: () => void }) {
  const t = useT();
  return (
    <Dialog labelledBy="tutorial-title" testId="tutorial-modal" onClose={onClose}>
      <div className="modal-card">
        <div className="modal-card__header">
          <h2 id="tutorial-title" className="modal-card__title">{t('home.tutorial')}</h2>
          <button type="button" className="icon-btn" data-testid="close-tutorial" onClick={onClose}>
            {t('common.close')}
          </button>
        </div>
        <div className="tutorial-step">
          <strong>{t('tutorial.step1.title')}</strong>
          <p>{t('tutorial.step1.text')}</p>
        </div>
        <div className="tutorial-step">
          <strong>{t('tutorial.step2.title')}</strong>
          <p>{t('tutorial.step2.text')}</p>
        </div>
        <div className="tutorial-step">
          <strong>{t('tutorial.step3.title')}</strong>
          <p>{t('tutorial.step3.text')}</p>
        </div>
        <button type="button" className="primary-btn" onClick={onClose}>
          {t('tutorial.ok')}
        </button>
      </div>
    </Dialog>
  );
}
