/** Uma opção do mapa (SPEC-023 §2.2): diz o que oferece antes do toque. */

import type { KeyboardEvent } from 'react';
import type { MapChoice } from '@ttt/shared/contracts';
import { FOES, RISK } from '@ttt/shared/run';
import { FOE_SPRITES } from '../characters/blots';
import { ENEMY_SPRITES } from '../characters/enemies';
import { PixelSprite } from '../characters/PixelSprite';
import { foeName } from '../i18n/names';
import type { Translate } from '../i18n/types';
import { useT } from '../i18n/use-i18n';
import { ItemIcon } from '../items/ItemIcon';
import { StallArt } from './Stall';

export interface MapChoiceProps {
  readonly choice: MapChoice;
  readonly index: number;
  readonly total: number;
  readonly chosen: boolean;
  /** Recebe o Tab: a escolhida, ou a primeira quando não há nenhuma. */
  readonly tabbable: boolean;
  readonly onChoose: () => void;
  readonly onKeyDown: (event: KeyboardEvent) => void;
}

function lines(t: Translate, choice: MapChoice): readonly string[] {
  if (choice.kind === 'shop') return choice.stalls.map((id) => `${t(`stall.${id}.name`)}: ${t(`stall.${id}.text`)}`);
  if (choice.kind === 'island') return [t(`map.${choice.risk}`), t('run.life', { n: choice.life }), ...(RISK[choice.risk].prize > 0 ? [t(choice.payer === 'boss' ? 'map.extraGoldBoss' : 'map.extraGold', { n: RISK[choice.risk].prize })] : [])];
  return [t('run.life', { n: choice.life }), t('map.prize', { n: choice.prize }), ...(choice.loot === null ? [] : [t('map.loot', { item: t(`supply.${choice.loot}.name`) }), t('map.heals', { n: FOES.minion.heal })]), ...(choice.quirk === null ? [] : [t(`quirk.${choice.quirk}.name`)])];
}

export const choiceName = (t: Translate, choice: MapChoice): string =>
  choice.kind === 'shop' ? t('shop.title') : choice.kind === 'island' ? t(`enemy.${choice.boss}.name`) : foeName(t, choice.enemy, choice.rank);

export function MapChoiceCard({ choice, index, total, chosen, tabbable, onChoose, onKeyDown }: MapChoiceProps) {
  const t = useT();
  const loot = choice.kind === 'fight' ? choice.loot : null;
  const kind = choice.kind === 'fight' ? choice.rank : choice.kind;
  return (
    <button
      type="button"
      role="radio"
      aria-checked={chosen}
      aria-label={`${t('map.option', { n: index + 1, total })}. ${[choiceName(t, choice), ...lines(t, choice)].join('. ')}`}
      tabIndex={tabbable ? 0 : -1}
      className={`map-choice map-choice--${kind}`}
      data-risk={choice.kind === 'island' ? choice.risk : undefined}
      data-testid={`choice-${index}`}
      onClick={onChoose}
      onKeyDown={onKeyDown}
    >
      <span className="map-choice__art">
        {choice.kind === 'shop' ? <StallArt /> : <PixelSprite sprite={choice.kind === 'island' ? ENEMY_SPRITES[choice.boss] : FOE_SPRITES[choice.rank][choice.enemy]} pose="idle" />}
      </span>
      <strong>{choiceName(t, choice)}</strong>
      <span className="map-choice__lines">
        {lines(t, choice).map((line, i) => <span key={line}>{i === 2 && loot !== null ? <ItemIcon id={loot} /> : null}{line}</span>)}
      </span>
    </button>
  );
}
