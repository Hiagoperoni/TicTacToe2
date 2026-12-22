/** Saldo de ouro (SPEC-015 I10): o número salta quando muda. */

import { BATTLE_COPY as B } from '../copy/battle';

export function Gold({ value, testId = 'gold' }: { readonly value: number; readonly testId?: string }) {
  return (
    <span className="gold" data-testid={testId} role="img" aria-label={B.gold(value)}>
      <b key={value}>{value}</b>
    </span>
  );
}
