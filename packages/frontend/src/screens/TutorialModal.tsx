/**
 * Modal "Como Jogar" em 3 passos diretos (SPEC-005 R5.5).
 */

import { useState } from 'react';
import { Dialog } from '../a11y/Dialog';
import { markTrained } from '../lessons/lesson-book';
import { TrainingCard } from '../lessons/TrainingCard';
import { useT } from '../i18n/use-i18n';

export function TutorialModal({ train = false, onClose }: { readonly train?: boolean; readonly onClose: () => void }) {
  const t = useT();
  const [training, setTraining] = useState(train);
  const done = (finished: boolean) => {
    if (finished) markTrained();
    onClose();
  };
  if (training) return <TrainingCard apart onDone={done} />;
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
          <p data-testid="tutorial-tiebreak">{t('result.tiebreak')} {t('result.tieAll')}</p>
        </div>
        <div className="modal-card__actions">
          <button type="button" className="primary-btn" data-testid="tutorial-train" onClick={() => setTraining(true)}>{t('tutorial.train')}</button>
          <button type="button" className="secondary-btn" onClick={onClose}>{t('tutorial.ok')}</button>
        </div>
      </div>
    </Dialog>
  );
}
