/** Se a tela quebrar, o jogador vê uma saída em vez do escuro (SPEC-030 §2.9). A luta está salva. */

import { Component, type ReactNode } from 'react';
import { useT } from '../i18n/use-i18n';

function Torn() {
  const t = useT();
  return (
    <div className="modal-backdrop px-ui" role="alert" data-testid="rescue">
      <div className="modal-card">
        <h2 className="modal-card__title">{t('rescue.title')}</h2>
        <p>{t('rescue.text')}</p>
        <button type="button" className="primary-btn" autoFocus onClick={() => location.reload()}>{t('rescue.go')}</button>
      </div>
    </div>
  );
}

export class Rescue extends Component<{ readonly children: ReactNode }, { readonly torn: boolean }> {
  override state = { torn: false };
  static getDerivedStateFromError() {
    return { torn: true };
  }
  override render(): ReactNode {
    return this.state.torn ? <Torn /> : this.props.children;
  }
}
