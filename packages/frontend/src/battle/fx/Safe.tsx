/** Cena que falha some, e a luta continua: o tabuleiro nunca depende de um efeito (SPEC-030 §2.6). */

import { Component, type ReactNode } from 'react';

interface Props {
  /** Na jogada seguinte, tenta de novo. */
  readonly step: number;
  readonly children: ReactNode;
}

export class Safe extends Component<Props, { readonly broken: number | null }> {
  override state = { broken: null as number | null };

  static getDerivedStateFromProps({ step }: Props, { broken }: { broken: number | null }) {
    return broken !== null && broken !== step && broken >= 0 ? { broken: null } : null;
  }

  override componentDidCatch(): void {
    this.setState({ broken: this.props.step });
  }

  static getDerivedStateFromError() {
    return { broken: -1 };
  }

  override render(): ReactNode {
    return this.state.broken === null ? this.props.children : null;
  }
}
