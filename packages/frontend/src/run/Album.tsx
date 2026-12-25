/** Álbum (SPEC-030 §2.8): as memórias do Bento, as relíquias e as técnicas, com o que falta e como abrir. */

import { useState } from 'react';
import { ENEMY_IDS, RELIC_IDS, TECHNIQUE_IDS, type Progress } from '@ttt/shared/contracts';
import { progressEngine } from '@ttt/shared/progress';
import { Dialog } from '../a11y/Dialog';
import { radioKeys } from '../a11y/radio-keys';
import { ENEMY_SPRITES } from '../characters/enemies';
import { PixelSprite } from '../characters/PixelSprite';
import { relicText } from '../i18n/names';
import { useT } from '../i18n/use-i18n';
import { ItemIcon } from '../items/ItemIcon';
import { Numbers } from './Numbers';

const TABS = ['memories', 'relics', 'techniques'] as const;
type Tab = (typeof TABS)[number];

function Memories({ progress }: { readonly progress: Progress }) {
  const t = useT();
  const open = progressEngine.enemies(progress);
  return ENEMY_IDS.map((id) => {
    const read = progress.beaten.includes(id);
    const known = read || open.includes(id);
    return (
      <li key={id} className="album__item album__item--memory" data-locked={read ? undefined : 'true'} data-testid={`memory-${id}`}>
        <PixelSprite sprite={ENEMY_SPRITES[id]} pose="idle" className={known ? undefined : 'album__shadow'} />
        <p>
          <strong>{known ? t(`enemy.${id}.name`) : '???'}</strong>
          {read ? t(`talk.${id}.memory`) : known ? t('memory.locked', { enemy: t(`enemy.${id}.name`) }) : t('memory.hidden')}
        </p>
      </li>
    );
  });
}

function Relics({ progress }: { readonly progress: Progress }) {
  const t = useT();
  const open = progressEngine.relicPool(progress);
  const pending = progressEngine.pending(progress);
  return RELIC_IDS.map((id) => {
    const missing = open.includes(id) ? 0 : (pending.find(({ unlock }) => unlock.kind === 'relic' && unlock.id === id)?.missing ?? 0);
    return (
      <li key={id} className="album__item" data-locked={missing > 0 ? 'true' : undefined}>
        <ItemIcon id={id} />
        <p>
          <strong>{t(`relic.${id}.name`)}</strong>
          {missing > 0 ? t('album.locked', { n: missing }) : <Numbers text={relicText(t, { id, level: 1 })} />}
        </p>
      </li>
    );
  });
}

export function Album({ progress, onClose }: { readonly progress: Progress; readonly onClose: () => void }) {
  const t = useT();
  const [tab, setTab] = useState<Tab>('memories');
  const relics = progressEngine.relicPool(progress).length;
  const count: Readonly<Record<Tab, readonly [number, number]>> = {
    memories: [progress.beaten.length, ENEMY_IDS.length],
    relics: [relics, RELIC_IDS.length],
    techniques: [TECHNIQUE_IDS.length, TECHNIQUE_IDS.length],
  };
  const [n, total] = count[tab];
  return (
    <Dialog labelledBy="album-title" testId="album" className="training-layer" onClose={onClose}>
      <div className="lesson training album">
        <header className="lesson__top">
          <h2 id="album-title">{t('album.title')}</h2>
          <button type="button" className="secondary-btn" data-testid="album-close" autoFocus onClick={onClose}>{t('common.close')}</button>
        </header>
        <div className="album__tabs" role="radiogroup" aria-label={t('album.title')} onKeyDown={radioKeys}>
          {TABS.map((id) => (
            <button key={id} type="button" role="radio" aria-checked={id === tab} tabIndex={id === tab ? 0 : -1} data-testid={`album-${id}`} onClick={() => setTab(id)}>{t(`album.${id}`)}</button>
          ))}
        </div>
        <p className="album__count" role="status">{t('album.count', { n, total })}</p>
        <ul key={tab} className="album__list" data-tab={tab} tabIndex={0} aria-label={t(`album.${tab}`)}>
          {tab === 'memories' ? <Memories progress={progress} /> : tab === 'relics' ? <Relics progress={progress} /> : TECHNIQUE_IDS.map((id) => (
            <li key={id} className="album__item">
              <ItemIcon id={id} />
              <p><strong>{t(`technique.${id}.name`)}</strong><span className="album__text">{t(`technique.${id}.text`)}</span></p>
            </li>
          ))}
        </ul>
      </div>
    </Dialog>
  );
}
