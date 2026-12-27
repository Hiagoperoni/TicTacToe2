/** Sair ou reiniciar com a partida em andamento pede confirmação (SPEC-036 Q10). */

import { Dialog } from '../a11y/Dialog';
import { useT } from '../i18n/use-i18n';

export function LeaveDialog({ onStay, onLeave }: { readonly onStay: () => void; readonly onLeave: () => void }) {
  const t = useT();
  return (
    <Dialog labelledBy="leave-title" testId="leave-dialog" onClose={onStay}>
      <div className="modal-card">
        <h2 id="leave-title" className="modal-card__title">{t('leave.title')}</h2>
        <p>{t('leave.text')}</p>
        <div className="modal-card__actions">
          <button type="button" className="secondary-btn" data-testid="leave-yes" onClick={onLeave}>{t('leave.yes')}</button>
          <button type="button" className="primary-btn" data-testid="leave-no" autoFocus onClick={onStay}>{t('online.resignNo')}</button>
        </div>
      </div>
    </Dialog>
  );
}
