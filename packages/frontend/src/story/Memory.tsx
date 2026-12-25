/** Um pedaço do caderno do Bento, entregue pelo chefe que o guardava (SPEC-030 §2.8). */

import type { EnemyId } from '@ttt/shared/contracts';
import { useT } from '../i18n/use-i18n';

export function Memory({ enemy, fresh = false }: { readonly enemy: EnemyId; readonly fresh?: boolean }) {
  const t = useT();
  return (
    <figure className="memory" data-testid="memory" data-fresh={fresh ? 'true' : undefined}>
      <figcaption>{t('memory.title')}{fresh ? <b>{t('memory.new')}</b> : null}</figcaption>
      <blockquote>{t(`talk.${enemy}.memory`)}</blockquote>
    </figure>
  );
}
