/** Saldo de ouro (SPEC-015 I10): o número salta quando muda. */

import { useT } from '../i18n/use-i18n';

export function Gold({ value, testId = 'gold' }: { readonly value: number; readonly testId?: string }) {
  const t = useT();
  return (
    <span className="gold" data-testid={testId} role="img" aria-label={t('battle.gold', { n: value })}>
      <b key={value}>{value}</b>
    </span>
  );
}
