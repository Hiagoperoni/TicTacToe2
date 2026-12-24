/**
 * Motor da luta (SPEC-014 §2): máquina de estados pura sobre as regras clássicas.
 * Ações ilegais lançam `RangeError`, como `applyMove`.
 */

import { RELIC_IDS, type BattleEngine, type BattleEvent, type BattleState, type HitKind, type ScoredHit, type TechniqueUse } from '../contracts/battle';
import { BOARD_COUNT, CELL_BITS, WIN_LINES, bitCount, applyMove, hasImmediateWin, hasLine, microStatus, occupiedMask, stateFromBoards, type GameState, type Move, type Player } from '../domain';
import { BATTLE_CONFIG, RELIC_LEVELS, slotsUsed } from './config';
import { openingState } from './opening';
import { scoreHit, tieHit, type HitContext } from './score';
import { applyStrike, emptiest, planStrike, trackClosed } from './strike';
import { applyTechnique, newlyClosed } from './techniques';
import { gainVelha } from './velha';

const FIRST_DIAGONAL = 6; // WIN_LINES: 3 linhas, 3 colunas e 2 diagonais

const emit = (b: BattleState, event: BattleEvent): BattleState => ({ ...b, events: [...b.events, event] });

function end(b: BattleState, result: 'won' | 'lost', lossReason: BattleState['lossReason'] = null): BattleState {
  return emit({ ...b, status: result, lossReason }, { type: 'ended', result });
}

type HitShape = Pick<HitContext, 'kind' | 'board' | 'hasDiagonal' | 'ambush' | 'neighbors' | 'empties'>;

/** Tira vida do chefe; encerra se ele cair. */
function damageBoss(b: BattleState, hit: ScoredHit): BattleState {
  const next = emit({ ...b, bossLife: Math.max(0, b.bossLife - hit.damage) }, { type: 'bossHit', hit });
  return next.bossLife === 0 ? end(next, 'won') : next;
}

/** Golpe com a corrente, as Velhas, a vida e o ouro do momento. */
function hitBoss(b: BattleState, shape: HitShape): BattleState {
  const { playerLife, purse, velha } = b;
  const ctx = { ...shape, links: Math.max(0, b.chain - 1), velha, lifeLost: b.config.playerLife - playerLife, lifeLeft: playerLife, purse, sharp: b.sharpened, repeated: shape.kind === b.lastKind, first: b.lastKind === null, closed: b.closed.length, spent: b.techniquesSpent };
  // A Execução não é um jeito de fechar: não corrige nem limpa.
  const lastKind = shape.kind === 'execution' ? b.lastKind : shape.kind;
  return damageBoss({ ...b, velha: 0, lastKind }, scoreHit(ctx, b.relics, b.config));
}

/** Depois de um lance de qualquer lado: guarda Velhas e, com a Borracha, fere no empate. */
function settleTie(b: BattleState, before: GameState, move: Move): BattleState {
  const next = gainVelha(b, before, move);
  const hit = microStatus(b.game, move.board) === 'tied' ? tieHit(move.board, b.relics) : null;
  return hit === null ? next : damageBoss(next, hit);
}

/** Tira vida do jogador, depois do que a Fita Adesiva ainda segura. */
function hitPlayer(from: BattleState, damage: number, cause: 'quadrant' | 'line'): BattleState {
  const held = Math.min(from.shield, damage);
  const amount = damage - held;
  const b = held === 0 ? from : emit({ ...from, shield: from.shield - held }, { type: 'blocked', amount: held });
  if (amount === 0) return b;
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

/** Corrente de um turno sem fechar: zera, menos o elo da Corrente firme, que espera o primeiro quadrante. */
const heldChain = (b: BattleState): number => (b.lastKind === null ? b.config.startChain : 0);

function nextBoard(b: BattleState): BattleState {
  const phase = b.config.phases[b.boardNumber];
  if (phase === undefined) return end(b, 'lost', 'boards');
  const boardNumber = b.boardNumber + 1;
  return emit(
    { ...b, boardNumber, game: openingState(b.seed, boardNumber, b.config.openingPieces, b.config.headStart), chain: heldChain(b), closed: [], envelope: null, rushing: false, strikeIn: phase.strikeEvery },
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
  if (hasLine(b.game.macroX)) next = hitBoss(next, { kind: 'execution', board: null, hasDiagonal: false, ambush: false, neighbors: 0, empties: 0 });
  if (next.status === 'fighting' && hasLine(b.game.macroO)) next = hitPlayer(next, b.config.lineDamage, 'line');
  return next.status === 'fighting' ? nextBoard(next) : next;
}

const besides = (a: number, b: number): boolean => Math.abs((a % 3) - (b % 3)) + Math.abs(Math.floor(a / 3) - Math.floor(b / 3)) === 1;

function closureOf(game: GameState, move: Pick<Move, 'board'>): HitShape {
  const mask = game.x[move.board]!;
  const lines = WIN_LINES.flatMap((cells, i) => (cells.every((c) => ((mask >> c) & 1) === 1) ? [i] : []));
  const hasDiagonal = lines.some((i) => i >= FIRST_DIAGONAL);
  const kind: HitKind = lines.length > 1 ? 'double' : hasDiagonal ? 'diagonal' : 'straight';
  const sentTo = game.activeBoard;
  const ambush = sentTo !== null && hasImmediateWin(game.x[sentTo]!, occupiedMask(game, sentTo));
  const neighbors = Array.from({ length: BOARD_COUNT }, (_, i) => i).filter((i) => ((game.macroX >> i) & 1) === 1 && besides(i, move.board)).length;
  const empties = CELL_BITS - bitCount(occupiedMask(game, move.board));
  return { kind, board: move.board, hasDiagonal, ambush, neighbors, empties };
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
    const valid = slotsUsed(relics) <= config.relicSlots && new Set(ids).size === ids.length && ids.every((r) => RELIC_IDS.includes(r));
    if (!valid) throw new RangeError(`leve até ${config.relicSlots} relíquias diferentes`);
    const phase = config.phases[0];
    if (phase === undefined) throw new RangeError('a luta precisa de ao menos um tabuleiro');
    return {
      config,
      seed,
      relics: [...relics],
      game: openingState(seed, 1, config.openingPieces, config.headStart),
      boardNumber: 1,
      playerLife: Math.min(config.playerLife, config.startLife),
      bossLife: config.bossLife,
      chain: config.startChain,
      velha: Math.min(config.velha.max, config.boons.velha),
      purse,
      lastTechnique: null,
      lastKind: null,
      closed: [],
      envelope: null,
      rushing: false,
      techniques,
      techniqueUsedThisTurn: false,
      techniquesSpent: 0,
      shield: relics.reduce((n, r) => n + (r.id === 'fita' ? RELIC_LEVELS.fita[r.level] : 0), 0),
      techniqueClosed: false,
      sharpened: false,
      strikeIn: phase.strikeEvery + config.boons.strikeDelay,
      status: 'fighting',
      lossReason: null,
      events: [],
    };
  },

  playMove(battle, move) {
    const b = begin(battle, 1);
    const game = applyMove(b.game, move);
    const closed = game.macroX !== b.game.macroX;
    let next: BattleState = { ...b, game, chain: closed ? b.chain + 1 : b.techniqueClosed ? b.chain : heldChain(b), techniqueClosed: false, closed: trackClosed(b.closed, game), techniqueUsedThisTurn: false };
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
    if (next.strikeIn > 1) {
      const strikeIn = next.strikeIn - 1;
      return { ...next, strikeIn, envelope: phase.strike === 'redirect' && strikeIn === 1 ? emptiest(game) : null };
    }
    if (phase.strike === 'rush') return emit({ ...next, game: bossAgain(game), rushing: true }, { type: 'strike', kind: 'rush', use: null });
    const use = planStrike(next, phase.strike);
    const struck = use === null ? game : applyStrike(game, use);
    return emit({ ...next, game: struck, closed: trackClosed(next.closed, struck, use), envelope: null, strikeIn: phase.strikeEvery }, { type: 'strike', kind: phase.strike, use });
  },

  useTechnique(battle, use) {
    const game = previewTechnique(battle, use);
    if (game === null) throw new RangeError(`técnica ilegal: ${JSON.stringify(use)}`);
    const owned = battle.techniques[use.id];
    const techniques = { ...battle.techniques, [use.id]: { ...owned, uses: owned.uses - 1 } };
    let next: BattleState = { ...battle, game, closed: trackClosed(battle.closed, game, use), techniques, techniqueUsedThisTurn: true, techniquesSpent: battle.techniquesSpent + 1, lastTechnique: use.id, sharpened: owned.sharp, events: [{ type: 'techniqueUsed', use }] };
    // Peça que anda pode completar trinca, dos dois lados: vale como fechar o quadrante.
    for (const board of newlyClosed(battle.game, game, 'macroX', use)) {
      if (next.status === 'fighting') next = hitBoss({ ...next, chain: next.chain + 1, techniqueClosed: true }, closureOf(game, { board }));
    }
    for (const _ of newlyClosed(battle.game, game, 'macroO', use)) if (next.status === 'fighting') next = loseQuadrant(next);
    return next.status === 'fighting' ? settleBoard(next) : next;
  },

  canUse: (battle, use) => previewTechnique(battle, use) !== null,
  previewTechnique,
  strikePlan: (battle) =>
    battle.status === 'fighting' ? planStrike(battle, battle.config.phases[battle.boardNumber - 1]!.strike) : null,
};
