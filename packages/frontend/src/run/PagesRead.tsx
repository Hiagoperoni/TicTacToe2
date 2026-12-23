/** Páginas lidas (SPEC-018 I7): o que se ganhou, o que abriu e quanto falta para o próximo. */

import type { Progress } from '@ttt/shared/contracts';
import { progressEngine } from '@ttt/shared/progress';
import { inkName, unlockName } from '../i18n/names';
import { useT } from '../i18n/use-i18n';
import type { Gains } from './gains';

export function PagesRead({ progress, gains }: { readonly progress: Progress; readonly gains?: Gains }) {
  const t = useT();
  const next = progressEngine.pending(progress)[0];
  const news = gains === undefined ? [] : [...gains.opened.map((u) => t('progress.opened', { name: unlockName(t, u) })), ...(gains.ink === null ? [] : [t('progress.openedInk', { ink: inkName(t, gains.ink) })])];
  const share = next === undefined ? 1 : progress.pagesRead / (progress.pagesRead + next.missing);
  return (
    <section className="pages" data-testid="pages-read">
      <p className="pages__top">
        <strong>{t('progress.title')}</strong>
        {gains !== undefined && gains.pages > 0 ? <b className="pages__gain" dir="ltr">+{gains.pages}</b> : null}
        <span>{t('progress.total', { n: progress.pagesRead })}</span>
      </p>
      <span className="pages__bar" aria-hidden="true"><i style={{ transform: `scaleX(${share})` }} /></span>
      {news.map((text) => (
        <p key={text} className="pages__news">{text}</p>
      ))}
      {gains !== undefined && gains.opened.length > 0 ? <small>{t('progress.when')}</small> : null}
      {next !== undefined ? <p>{t('progress.next', { n: next.missing, name: unlockName(t, next.unlock) })}</p> : null}
      {next === undefined && news.length === 0 ? <p>{t('progress.all')}</p> : null}
    </section>
  );
}
