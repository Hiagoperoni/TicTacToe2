/** Páginas lidas (SPEC-018 I7): o que se ganhou, o que abriu e quanto falta para o próximo. */

import type { Progress } from '@ttt/shared/contracts';
import { progressEngine } from '@ttt/shared/progress';
import { ENEMY_SPRITES } from '../characters/enemies';
import { PixelSprite } from '../characters/PixelSprite';
import { ItemIcon } from '../items/ItemIcon';
import { inkName, relicText, unlockName } from '../i18n/names';
import { useT } from '../i18n/use-i18n';
import type { Gains } from './gains';

export function PagesRead({ progress, gains }: { readonly progress: Progress; readonly gains?: Gains }) {
  const t = useT();
  const next = progressEngine.pending(progress)[0];
  const opened = gains?.opened ?? [];
  const ink = gains?.ink ?? null;
  const share = next === undefined ? 1 : progress.pagesRead / (progress.pagesRead + next.missing);
  return (
    <section className="pages" data-testid="pages-read">
      <p className="pages__top">
        <strong>{t('progress.title')}</strong>
        {gains !== undefined && gains.pages > 0 ? <b className="pages__gain" dir="ltr">+{gains.pages}</b> : null}
        <span>{t('progress.total', { n: progress.pagesRead })}</span>
      </p>
      <span className="pages__bar" aria-hidden="true"><i style={{ transform: `scaleX(${share})` }} /></span>
      {opened.map((u) => (
        <p key={u.id} className="pages__news">
          {u.kind === 'relic' ? <ItemIcon id={u.id} /> : u.kind === 'enemy' ? <PixelSprite sprite={ENEMY_SPRITES[u.id]} pose="idle" /> : null}
          <span>{t('progress.opened', { name: unlockName(t, u) })}{u.kind === 'relic' ? <small>{relicText(t, { id: u.id, level: 1 })}</small> : null}</span>
        </p>
      ))}
      {ink === null ? null : <p className="pages__news">{t('progress.openedInk', { ink: inkName(t, ink) })}</p>}
      {opened.length > 0 ? <small>{t('progress.when')}</small> : null}
      {next !== undefined ? <p>{t('progress.next', { n: next.missing, name: unlockName(t, next.unlock) })}</p> : null}
      {next === undefined && opened.length === 0 && ink === null ? <p>{t('progress.all')}</p> : null}
    </section>
  );
}
