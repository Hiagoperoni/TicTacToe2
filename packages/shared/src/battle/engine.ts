/**
 * Motor da luta (SPEC-014 §2): máquina de estados pura sobre as regras clássicas.
 * Ações ilegais lançam `RangeError`, como `applyMove`.
 */

import { RELIC_IDS, type BattleEngine, type BattleEvent, type BattleState, type HitKind, type ScoredHit, type TechniqueUse } from '../contracts/battle';
import { BOARD_COUNT, WIN_LINES, applyMove, hasImmediateWin, hasLine, microStatus, occupiedMask, stateFromBoards, type GameState, type Move, type Player } from '../domain';
import { BATTLE_CONFIG } from './config';
import { openingState } from './opening';
import { scoreHit, tieHit, type HitContext } from './score';
import { planStrike } from './strike';
import { applyTechnique } from './techniques';
import { gainVelha } from './velha';

const FIRST_DIAGONAL = 6; // WIN_LINES: 3 linhas, 3 colunas e 2 diagonais

const emit = (b: BattleState, event: BattleEvent): BattleState => ({ ...b, events: [...b.events, event] });

function end(b: BattleState, result: 'won' | 'lost', lossReason: BattleState['lossReason'] = null): BattleState {
  return emit({ ...b, status: result, lossReason }, { type: 'ended', result });
}

type HitShape = Pick<HitContext, 'kind' | 'board' | 'hasDiagonal' | 'ambush' | 'neighbors'>;

/** Tira vida do chefe; encerra se ele cair. */
function damageBoss(b: BattleState, hit: ScoredHit): BattleState {
  const next = emit({ ...b, bossLife: Math.max(0, b.bossLife - hit.damage) }, { type: 'bossHit', hit });
  return next.bossLife === 0 ? end(next, 'won') : next;
}

/** Golpe com a corrente, as Velhas, a vida e o ouro do momento. */
function hitBoss(b: BattleState, shape: HitShape): BattleState {
  const { playerLife, purse, velha } = b;
  const ctx = { ...shape, links: Math.max(0, b.chain - 1), velha, lifeLost: b.config.playerLife - playerLife, lifeLeft: playerLife, purse, sharp: b.sharpened };
  return damageBoss({ ...b, velha: 0 }, scoreHit(ctx, b.relics, b.config));
}

/** Depois de um lance de qualquer lado: guarda Velhas e, com a Borracha, fere no empate. */
function settleTie(b: BattleState, before: GameState, move: Move): BattleState {
  const next = gainVelha(b, before, move);
  const hit = microStatus(b.game, move.board) === 'tied' ? tieHit(move.board, b.relics) : null;
  return hit === null ? next : damageBoss(next, hit);
}

function hitPlayer(b: BattleState, amount: number, cause: 'quadrant' | 'line'): BattleState {
  const next = emit({ ...b, playerLife: Math.max(0, b.playerLife - amount) }, { type: 'playerHit', amount, cause });
  return next.playerLife === 0 ? end(next, 'lost', 'life') : next;
}

/** Quadrante fechado pelo chefe: custa vida e, contra o Agiota, ouro. */
function loseQuadrant(b: BattleState): BattleState {
  const { greed, quadrantDamage } = b.config;
  if (greed === null) return hitPlayer(b, quadrantDamage, 'quadrant');
  const amount = Math.min(b.purse, greed.steal);
  const paid = amount === 0 ? b : emit({ ...b, purse: b.purse - amount }, { type: 'goldStolen', amount });
  return hitPlayer(paid, quadrantDamage + (amount < greed.steal ? greed.brokeDamage : 0), 'quadrant');
}

/** Devolve a vez ao chefe, para o segundo lance seguido. */
const bossAgain = ({ x, o, activeBoard, moveCount }: GameState): GameState => stateFromBoards({ x: Array.from(x), o: Array.from(o), activeBoard, moveCount, player: 2 });

function nextBoard(b: BattleState): BattleState {
  const phase = b.config.phases[b.boardNumber];
  if (phase === undefined) return end(b, 'lost', 'boards');
  const boardNumber = b.boardNumber + 1;
  return emit(
    { ...b, boardNumber, game: openingState(b.seed, boardNumber, b.config.openingPieces), chain: 0, rushing: false, strikeIn: phase.strikeEvery },
    { type: 'nextBoard', boardNumber },
  );
}

/**
 * Resolve linha no macro e fim do tabuleiro. Usa as máscaras, nunca `winner`: o
 * domínio também declara vencedor no desempate por travamento, que aqui não vale.
 */
function settleBoard(b: BattleState): BattleState {
  if (b.game.status === 'in_progress') return b;
  let next = b;
  if (hasLine(b.game.macroX)) next = hitBoss(next, { kind: 'execution', board: null, hasDiagonal: false, ambush: false, neighbors: 0 });
  if (next.status === 'fighting' && hasLine(b.game.macroO)) next = hitPlayer(next, b.config.lineDamage, 'line');
  return next.status === 'fighting' ? nextBoard(next) : next;
}

const besides = (a: number, b: number): boolean => Math.abs((a % 3) - (b % 3)) + Math.abs(Math.floor(a / 3) - Math.floor(b / 3)) === 1;

function closureOf(game: GameState, move: Move): HitShape {
  const mask = game.x[move.board]!;
  const lines = WIN_LINES.flatMap((cells, i) => (cells.every((c) => ((mask >> c) & 1) === 1) ? [i] : []));
  const hasDiagonal = lines.some((i) => i >= FIRST_DIAGONAL);
  const kind: HitKind = lines.length > 1 ? 'double' : hasDiagonal ? 'diagonal' : 'straight';
  const sentTo = game.activeBoard;
  const ambush = sentTo !== null && hasImmediateWin(game.x[sentTo]!, occupiedMask(game, sentTo));
  const neighbors = Array.from({ length: BOARD_COUNT }, (_, i) => i).filter((i) => ((game.macroX >> i) & 1) === 1 && besides(i, move.board)).length;
  return { kind, board: move.board, hasDiagonal, ambush, neighbors };
}

/** Começa uma ação: confere luta em curso e vez, e limpa os eventos anteriores. */
function begin(b: BattleState, player: Player): BattleState {
  if (b.status !== 'fighting') throw new RangeError('ação ilegal: a luta já terminou');
  if (b.game.player !== player) throw new RangeError(`ação ilegal: a vez é do jogador ${b.game.player}`);
  return { ...b, events: [] };
}

function previewTechnique(b: BattleState, use: TechniqueUse): GameState | null {
  if (b.status !== 'fighting' || b.game.player !== 1) return null;
  if (b.techniqueUsedThisTurn || b.techniques[use.id].uses <= 0) return null;
  return applyTechnique(b.game, use);
}

export const battleEngine: BattleEngine = {
  start({ relics, techniques }, seed, config = BATTLE_CONFIG, purse = 0) {
    const ids = relics.map((r) => r.id);
    const valid = ids.length <= config.relicSlots && new Set(ids).size === ids.length && ids.every((r) => RELIC_IDS.includes(r));
    if (!valid) throw new RangeError(`leve até ${config.relicSlots} relíquias diferentes`);
    const phase = config.phases[0];
    if (phase === undefined) throw new RangeError('a luta precisa de ao menos um tabuleiro');
    return {
      config,
      seed,
      relics: [...relics],
      game: openingState(seed, 1, config.openingPieces),
      boardNumber: 1,
      playerLife: config.playerLife,
      bossLife: config.bossLife,
      chain: 0,
      velha: 0,
      purse,
      lastTechnique: null,
      rushing: false,
      techniques,
      techniqueUsedThisTurn: false,
      sharpened: false,
      strikeIn: phase.strikeEvery,
      status: 'fighting',
      lossReason: null,
      events: [],
    };
  },

  playMove(battle, move) {
    const b = begin(battle, 1);
    const game = applyMove(b.game, move);
    const closed = game.macroX !== b.game.macroX;
    let next: BattleState = { ...b, game, chain: closed ? b.chain + 1 : 0, techniqueUsedThisTurn: false };
    next = settleTie(next, b.game, move);
    if (closed) next = hitBoss(next, closureOf(game, move));
    next = { ...next, sharpened: false };
    return next.status === 'fighting' ? settleBoard(next) : next;
  },

  bossMove(battle, move) {
    const b = begin(battle, 2);
    const game = applyMove(b.game, move);
    let next = settleTie({ ...b, game, rushing: false }, b.game, move);
    if (next.status !== 'fighting') return next;
    if (game.macroO !== b.game.macroO) next = loseQuadrant(next);
    if (next.status !== 'fighting') return next;
    if (game.status !== 'in_progress') return settleBoard(next);

    const phase = b.config.phases[b.boardNumber - 1]!;
    if (phase.strike === 'none') return next;
    if (b.rushing) return { ...next, strikeIn: phase.strikeEvery };
    if (next.strikeIn > 1) return { ...next, strikeIn: next.strikeIn - 1 };
    if (phase.strike === 'rush') return emit({ ...next, game: bossAgain(game), rushing: true }, { type: 'strike', kind: 'rush', use: null });
    const use = planStrike(game, phase.strike, b.lastTechnique);
    const struck = use === null ? game : applyTechnique(game, use)!;
    return emit({ ...next, game: struck, strikeIn: phase.strikeEvery }, { type: 'strike', kind: phase.strike, use });
  },

  useTechnique(battle, use) {
    const game = previewTechnique(battle, use);
    if (game === null) throw new RangeError(`técnica ilegal: ${JSON.stringify(use)}`);
    const owned = battle.techniques[use.id];
    const techniques = { ...battle.techniques, [use.id]: { ...owned, uses: owned.uses - 1 } };
    const next: BattleState = { ...battle, game, techniques, techniqueUsedThisTurn: true, lastTechnique: use.id, sharpened: owned.sharp, events: [{ type: 'techniqueUsed', use }] };
    return settleBoard(next);
  },

  canUse: (battle, use) => previewTechnique(battle, use) !== null,
  previewTechnique,
  strikePlan: (battle) =>
    battle.status === 'fighting' ? planStrike(battle.game, battle.config.phases[battle.boardNumber - 1]!.strike, battle.lastTechnique) : null,
};
