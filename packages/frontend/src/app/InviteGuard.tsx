/** Convite aberto no meio de uma partida (SPEC-036 §9): pergunta antes, e link estragado não custa nada. */

import { useEffect, useState } from 'react';
import { Dialog } from '../a11y/Dialog';
import { useT } from '../i18n/use-i18n';
import { LeaveDialog } from './LeaveDialog';
import { useLeave } from './use-leave';

export interface InviteGuard {
  readonly asking: boolean;
  readonly stay: () => void;
  /** `valid` falso: o link veio quebrado. */
  readonly open: (valid: boolean, enter: () => void) => void;
  readonly go: () => void;
  readonly broken: boolean;
}

/** `atStake`: há partida em andamento; `clear` fecha o que estiver por cima dela. */
export function useInviteGuard(atStake: boolean, clear: () => void): InviteGuard {
  const leave = useLeave(atStake);
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    if (!atStake) setBroken(false);
  }, [atStake]);
  return {
    asking: leave.asking || broken,
    broken,
    stay: () => (setBroken(false), leave.stay()),
    go: leave.go,
    open: (valid, enter) => {
      if (atStake) clear();
      if (atStake && !valid) return setBroken(true);
      setBroken(false);
      leave.ask(enter);
    },
  };
}

/** `counts`: sair desta partida vale derrota. */
export function InviteDialogs({ guard, counts }: { readonly guard: InviteGuard; readonly counts: boolean }) {
  const t = useT();
  if (!guard.asking) return null;
  if (!guard.broken) return <LeaveDialog note={t('leave.invite')} counts={counts} onStay={guard.stay} onLeave={guard.go} />;
  return (
    <Dialog labelledBy="broken-title" testId="invite-broken" onClose={guard.stay}>
      <div className="modal-card">
        <h2 id="broken-title" className="modal-card__title">{t('online.failed.BAD_INVITE')}</h2>
        <div className="modal-card__actions">
          <button type="button" className="primary-btn" autoFocus onClick={guard.stay}>{t('online.resignNo')}</button>
        </div>
      </div>
    </Dialog>
  );
}
