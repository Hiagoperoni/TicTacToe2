import { describe, expect, it } from 'vitest';
import { FINISH_IDS, RELIC_IDS, SHEET_IDS, SUPPLY_IDS, TECHNIQUE_IDS, type ShopCard } from '@ttt/shared/contracts';
import { simpleLoadout } from '@ttt/shared/battle';
import { runEngine } from '@ttt/shared/run';
import { demoOf } from '../../../src/run/preview/demos';
import { filmOf, outcomeOf } from '../../../src/run/preview/film';

const CARDS: readonly ShopCard[] = [
  ...RELIC_IDS.flatMap((id): ShopCard[] => [{ kind: 'relic', id }, ...(id === 'carbono' ? [] : [{ kind: 'upgrade', id, to: 2 }, { kind: 'upgrade', id, to: 3 }] as const)]),
  ...FINISH_IDS.flatMap((id) => RELIC_IDS.map((relic): ShopCard => ({ kind: 'finish', id, relic }))),
  ...TECHNIQUE_IDS.flatMap((id): ShopCard[] => [{ kind: 'technique', id }, { kind: 'sharpen', id }]),
  ...SHEET_IDS.flatMap((id) => (id === 'chainStart' ? [1] : [1, 2, 3]).map((to): ShopCard => ({ kind: 'sheet', id, to: to as 1 }))),
  ...SUPPLY_IDS.map((id): ShopCard => ({ kind: 'supply', id })),
  { kind: 'heal' },
];
const nameOf = (card: ShopCard) => JSON.stringify(card);

describe('SPEC-030 §2.2: prévia dos itens', () => {
  it.each(CARDS.map((c) => [nameOf(c), c] as const))('%s tem filme e faz diferença', (_, card) => {
    const film = filmOf(card);
    expect(film.length).toBeGreaterThan(1);
    const outcome = outcomeOf(card);
    if (outcome === null) expect(film[0]!.game).not.toEqual(film.at(-1)!.game);
    else if (outcome.measure === 'slots') expect(outcome).toMatchObject({ without: 1, with: 0 });
    else if (outcome.measure === 'foeLife') expect(outcome.with).toBeLessThan(outcome.without);
    else expect(outcome.with).toBeGreaterThan(outcome.without);
  });

  it('o filme termina no mesmo número da comparação', () => {
    for (const card of CARDS) {
      const [outcome, last] = [outcomeOf(card), filmOf(card).at(-1)!];
      if (outcome?.measure === 'damage') expect(last.dealt, nameOf(card)).toBe(outcome.with);
      if (outcome?.measure === 'gold') expect(last.gold, nameOf(card)).toBe(outcome.with);
    }
  });

  it('SPEC-040: joga sem e depois com, e cada relíquia tem o seu tabuleiro', () => {
    for (const card of CARDS) {
      const passes = filmOf(card).map((shot) => shot.on);
      expect(passes[0], nameOf(card)).toBe(false);
      expect(passes.at(-1), nameOf(card)).toBe(true);
      expect(passes.lastIndexOf(false), nameOf(card)).toBeLessThan(passes.indexOf(true));
      const [without, outcome] = [filmOf(card).filter((shot) => !shot.on).at(-1)!, outcomeOf(card)];
      if (outcome?.measure === 'damage') expect(without.dealt, nameOf(card)).toBe(outcome.without);
    }
    const boards = RELIC_IDS.map((id) => JSON.stringify([demoOf({ kind: 'relic', id }).boards, demoOf({ kind: 'relic', id }).active]));
    expect(new Set(boards).size).toBe(RELIC_IDS.length);
  });

  it('com os poderes do jogador, o ganho cresce', () => {
    const own = { ...runEngine.start(1), loadout: simpleLoadout(['cantoneira'], 0) };
    const card: ShopCard = { kind: 'relic', id: 'regua' };
    expect(outcomeOf(card)).toEqual({ measure: 'damage', without: 30, with: 50 });
    expect(outcomeOf(card, own)).toEqual({ measure: 'damage', without: 60, with: 100 });
    expect(demoOf(card).acts).toHaveLength(1);
  });
});
