/**
 * Motor da partida com poderes (SPEC-032 §2 · ADR-022): regra clássica, três ofertas de quatro
 * cartas e um uso por carta. Puro; ação ilegal lança `RangeError`, como `applyMove`.
 */

import { addSeal, reseal, tick } from '../battle/hazards';
import { applyTechnique } from '../battle/techniques';
import type { TechniqueUse } from '../contracts/battle';
import type { HeldPower, OfferRound, VersusAction, VersusEngine, VersusState } from '../contracts/versus';
import { applyMove, createInitialState, hasLine, legalMoveCount, type GameState, type Player } from '../domain';
import { VERSUS_CONFIG } from './config';
import { offerOf } from './offer';

/** Número do turno que este jogador está jogando (ou o próximo dele). */
export const turnOf = (s: Pick<VersusState, 'turns'>, player: Player): number => s.turns[player] + 1;

function offerFor(seed: number, game: GameState, turns: VersusState['turns']): VersusState['offer'] {
  if (game.status !== 'in_progress') return null;
  const round = (VERSUS_CONFIG.offerTurns as readonly number[]).indexOf(turns[game.player] + 1);
  return round === -1 ? null : { round: round as OfferRound, cards: offerOf(seed, round as OfferRound) };
}

const heldOf = (s: VersusState, id: TechniqueUse['id']): HeldPower | undefined =>
  s.hands[s.game.player].find((p) => p.id === id && p.readyAt <= turnOf(s, s.game.player));

function preview(s: VersusState, use: TechniqueUse): GameState | null {
  if (s.game.status !== 'in_progress' || s.offer !== null || s.usedThisTurn || heldOf(s, use.id) === undefined) return null;
  const game = applyTechnique(s.game, use);
  // Os dois em linha: o domínio daria a vitória ao X (R8).
  if (game === null || (hasLine(game.macroX) && hasLine(game.macroO))) return null;
  // Fechou o último quadrante livre com outro trancado: as trancas caem, ninguém fica sem lance.
  return game.status === 'in_progress' && legalMoveCount(game) === 0 ? reseal(game, 0) : game;
}

const calm = { blank: null, shine: false } as const;

function applyUse(s: VersusState, use: TechniqueUse): VersusState {
  const game = preview(s, use);
  if (game === null) throw new RangeError(`poder ilegal: ${JSON.stringify(use)}`);
  const me = s.game.player;
  const spent = heldOf(s, use.id);
  const settled = use.id === 'lock' ? addSeal({ ...calm, game, seals: s.seals }, use.board, VERSUS_CONFIG.lockPlies) : { game, seals: s.seals.filter(({ board }) => (((game.sealed ?? 0) >> board) & 1) === 1) };
  return { ...s, game: settled.game, seals: settled.seals, hands: { ...s.hands, [me]: s.hands[me].filter((p) => p !== spent) }, usedThisTurn: true };
}

export const versusEngine: VersusEngine = {
  start(seed) {
    return { seed, game: createInitialState(), turns: { 1: 0, 2: 0 }, hands: { 1: [], 2: [] }, offer: null, usedThisTurn: false, seals: [] };
  },

  apply(s, action) {
    if (s.game.status !== 'in_progress') throw new RangeError('ação ilegal: a partida já terminou');
    const me = s.game.player;
    if (action.kind === 'choose') {
      const id = s.offer?.cards[action.option];
      if (id === undefined) throw new RangeError('ação ilegal: não há essa carta para escolher');
      const card: HeldPower = { id, readyAt: turnOf(s, me) + VERSUS_CONFIG.wait };
      return { ...s, offer: null, hands: { ...s.hands, [me]: [...s.hands[me], card] } };
    }
    if (s.offer !== null) throw new RangeError('ação ilegal: escolha uma carta antes');
    if (action.kind === 'use') return applyUse(s, action.use);
    const { game, seals } = tick({ ...calm, game: applyMove(s.game, action.move), seals: s.seals });
    const turns = { ...s.turns, [me]: s.turns[me] + 1 };
    return { ...s, game, seals, turns, usedThisTurn: false, offer: offerFor(s.seed, game, turns) };
  },

  canUse: (s, use) => preview(s, use) !== null,
  preview,
  offerOf,
  replay: (seed, actions: readonly VersusAction[]) =>
    actions.reduce<VersusState[]>((all, action) => [...all, versusEngine.apply(all.at(-1)!, action)], [versusEngine.start(seed)]),
};
