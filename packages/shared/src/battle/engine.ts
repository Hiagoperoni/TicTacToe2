/**
 * Motor da luta (SPEC-014 §2): máquina de estados pura sobre as regras clássicas.
 * Ações ilegais lançam `RangeError`, como `applyMove`.
 */

import { RELIC_IDS, type BattleEngine, type BattleEvent, type BattleState, type HitKind, type ScoredHit, type TechniqueUse } from '../contracts/battle';
import { BOARD_COUNT, CELL_BITS, WIN_LINES, bitCount, applyMove, hasImmediateWin, hasLine, isShut, microStatus, occupiedMask, stateFromBoards, type GameState, type Move, type Player } from '../domain';
import { BATTLE_CONFIG, TURNS, relicPower, slotsUsed } from './config';
import { addSeal, leave, openHazards, piecesIn, settleHazards, tick } from './hazards';
import { openingState } from './opening';
import { blastHit, dulled, scoreHit, tieHit, type HitContext } from './score';
import { MARKS, applyStrike, markOf, planStrike, trackClosed } from './strike';
import { applyTechnique, newlyClosed } from './techniques';
import { gainVelha } from './velha';

const FIRST_DIAGONAL = 6; // WIN_LINES: 3 linhas, 3 colunas e 2 diagonais

const emit = (b: BattleState, event: BattleEvent): BattleState => ({ ...b, events: [...b.events, event] });

function end(b: BattleState, result: 'won' | 'lost', lossReason: BattleState['lossReason'] = null): BattleState {
  return emit({ ...b, status: result, lossReason }, { type: 'ended', result });
}

type HitShape = Pick<HitContext, 'kind' | 'board' | 'hasDiagonal' | 'ambush' | 'neighbors' | 'empties' | 'row' | 'carry'>;

const power = (b: Pick<BattleState, 'relics'>, id: 'fita' | 'tesoura' | 'caneta' | 'rabisco'): number => relicPower(b.relics, id);

/** Quantas vezes a vida toda um golpe precisa ter para não haver segunda página. */
const TEAR = 1.5;

/**
 * Tira vida do chefe; encerra se ele cair. Quem passa da metade vira a segunda página: um golpe só
 * não o leva a menos de um quarto, e cada décimo da vida que sobraria vira uma Velha. Um golpe de
 * uma vez e meia a vida toda rasga as duas páginas (SPEC-030 §2.6).
 */
function damageBoss(b: BattleState, scored: ScoredHit): BattleState {
  const hit = b.shine ? dulled(scored, b.config.quirk === 'shell' ? 'shell' : 'shine') : scored;
  const full = b.config.bossLife;
  const after = Math.max(0, b.bossLife - hit.damage);
  const turns = b.config.secondPage && !b.turned && after < full / 2 && hit.damage < full * TEAR;
  const floor = turns ? Math.min(b.bossLife, Math.ceil(full / 4)) : 0;
  const bossLife = Math.max(floor, after);
  // O Bicho Ruim recupera metade da vida que saiu de fato: a sobra virou Velhas, não ferida.
  const next = emit({ ...b, shine: false, lastDamage: b.bossLife - bossLife, bossLife }, { type: 'bossHit', hit, left: bossLife, taken: b.bossLife - bossLife });
  if (next.bossLife === 0) return end(next, 'won');
  if (!turns) return next;
  const spare = Math.ceil((10 * (floor - (b.bossLife - hit.damage))) / full);
  const velha = Math.max(next.velha, Math.min(b.config.velha.max, next.velha + Math.max(0, spare)));
  const turned = emit({ ...next, turned: true, velha }, { type: 'secondPage', gained: velha - next.velha });
  const { strike } = b.config.phases[b.boardNumber - 1]!;
  // O chefe responde na hora, e mira de novo: o alvo antigo pode ser justamente o que acabou de fechar.
  return strike === 'none' ? turned : { ...turned, strikeIn: 1, envelope: MARKS[strike] === undefined ? null : markOf(turned, strike) };
}

/** Golpe com a corrente, as Velhas, a vida e o ouro do momento. */
function hitBoss(b: BattleState, shape: HitShape): BattleState {
  const { playerLife, purse, velha } = b;
  const ctx = { ...shape, links: Math.max(0, b.chain - 1), velha, lifeLost: b.config.playerLife - playerLife, lifeLeft: playerLife, purse, sharp: b.sharpened, repeated: shape.kind === b.lastKind, first: b.lastKind === null, closed: b.closed.length, low: b.bossLife * 2 <= b.config.bossLife, spent: b.techniquesSpent, defused: shape.board !== null && shape.board === b.envelope && b.config.phases[b.boardNumber - 1]!.strike === 'bomb' };
  // A Execução não é um jeito de fechar: não corrige nem limpa.
  const lastKind = shape.kind === 'execution' ? b.lastKind : shape.kind;
  return damageBoss({ ...b, velha: Math.min(power(b, 'rabisco'), velha), lastKind }, scoreHit(ctx, b.relics, b.config));
}

/** Depois de um lance de qualquer lado: guarda Velhas e, com a Borracha, fere no empate. */
function settleTie(b: BattleState, before: GameState, move: Move): BattleState {
  const next = settleHazards(gainVelha(b, before, move));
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
const bossAgain = ({ x, o, activeBoard, moveCount, sealed }: GameState): GameState => stateFromBoards({ x: Array.from(x), o: Array.from(o), activeBoard, moveCount, player: 2, sealed });

/** Corrente de um turno sem fechar: zera, menos o elo da Corrente firme, que espera o primeiro quadrante. */
const heldChain = (b: BattleState): number => (b.lastKind === null ? b.config.startChain : 0);

/** `executed`: foi o jogador que riscou a linha, e a Caneta Vermelha escreve o próximo começo. */
function nextBoard(b: BattleState, executed: boolean): BattleState {
  const phase = b.config.phases[b.boardNumber];
  if (phase === undefined) return end(b, 'lost', 'boards');
  const boardNumber = b.boardNumber + 1;
  const pen = executed ? power(b, 'caneta') : 0;
  const game = openingState(b.seed, boardNumber, b.config.openingPieces, Math.min(BOARD_COUNT, b.config.headStart + pen));
  return emit(
    { ...openHazards({ ...b, game }, b.config.quirk, b.seed + boardNumber, false), boardNumber, chain: pen > 0 ? b.chain : heldChain(b), closed: [], envelope: null, rushing: false, strikeIn: phase.strikeEvery },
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
  if (hasLine(b.game.macroX)) next = hitBoss(next, { kind: 'execution', board: null, hasDiagonal: false, ambush: false, neighbors: 0, empties: 0, carry: lastMult(b.events) });
  if (next.status === 'fighting' && hasLine(b.game.macroO)) next = hitPlayer(next, b.config.lineDamage, 'line');
  return next.status === 'fighting' ? nextBoard(next, hasLine(b.game.macroX)) : next;
}

/** Mult do último quadrante fechado nesta ação: a Execução não perde o que ele juntou. */
const lastMult = (events: readonly BattleEvent[]): number => events.reduce((mult, e) => (e.type === 'bossHit' && e.hit.board !== null && e.hit.kind !== 'tie' && e.hit.kind !== 'blast' ? e.hit.steps[e.hit.steps.length - 1]!.mult : mult), 0);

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
  const others = WIN_LINES.filter((cells) => cells.includes(move.board)).map((cells) => cells.filter((i) => i !== move.board) as [number, number]);
  const mine = (i: number): boolean => ((game.macroX >> i) & 1) === 1;
  const row = others.some(([a, c]) => (mine(a) && !isShut(game, c)) || (mine(c) && !isShut(game, a)));
  return { kind, board: move.board, hasDiagonal, ambush, neighbors, empties, row };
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

/** A Tesoura devolve o uso da técnica que fechou um quadrante, algumas vezes por luta. */
function snip(b: BattleState): BattleState {
  const id = b.lastTechnique;
  if (b.snips === 0 || id === null || b.status !== 'fighting') return b;
  return emit({ ...b, snips: b.snips - 1, techniques: { ...b.techniques, [id]: { ...b.techniques[id], uses: b.techniques[id].uses + 1 } } }, { type: 'techniqueBack', id });
}

/** Depois do lance do chefe: conta os turnos, marca o alvo ou solta o poder. */
function strikeBack(b: BattleState, rushed: boolean): BattleState {
  const { strike, strikeEvery } = b.config.phases[b.boardNumber - 1]!;
  if (strike === 'none') return b;
  if (rushed) return { ...b, strikeIn: strikeEvery };
  if (b.strikeIn > 1) {
    const strikeIn = b.strikeIn - 1;
    const turns = MARKS[strike];
    // Se foi ele que fechou o marcado, marca outro já: o alvo que se lê na próxima vez é o que vale.
    const held = b.envelope !== null && ((b.game.macroO >> b.envelope) & 1) === 1 ? null : b.envelope;
    return { ...b, strikeIn, envelope: turns === undefined || strikeIn > turns ? null : (held ?? markOf(b, strike)) };
  }
  if (strike === 'rush') return emit({ ...b, game: bossAgain(b.game), rushing: true }, { type: 'strike', kind: 'rush', use: null });
  const use = planStrike(b, strike);
  const spared = use === null && b.envelope !== null && !isShut(b.game, b.envelope);
  const game = use === null ? b.game : applyStrike(b.game, use);
  const bossLife = use?.id === 'redo' ? Math.min(b.config.bossLife, b.bossLife + use.amount) : b.bossLife;
  const flat = use?.id === 'press' ? { velha: 0, chain: 0 } : {};
  const next = emit({ ...b, ...flat, game, bossLife, lastDamage: 0, closed: trackClosed(b.closed, game, use), envelope: null, strikeIn: strikeEvery }, { type: 'strike', kind: strike, use, ...(spared ? { open: true } : {}) });
  return settleHazards(use === null ? next : leave(next, use));
}

export const battleEngine: BattleEngine = {
  start({ relics, techniques }, seed, config = BATTLE_CONFIG, purse = 0) {
    const ids = relics.map((r) => r.id);
    const valid = slotsUsed(relics) <= config.relicSlots && new Set(ids).size === ids.length && ids.every((r) => RELIC_IDS.includes(r));
    if (!valid) throw new RangeError(`leve até ${config.relicSlots} relíquias diferentes`);
    const phase = config.phases[0];
    if (phase === undefined) throw new RangeError('a luta precisa de ao menos um tabuleiro');
    const fresh: BattleState = {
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
      seals: [],
      blank: null,
      shine: false,
      lastDamage: 0,
      turned: false,
      snips: 0,
      rushing: false,
      techniques,
      techniqueUsedThisTurn: false,
      techniquesSpent: 0,
      shield: power({ relics }, 'fita'),
      techniqueClosed: false,
      sharpened: false,
      strikeIn: phase.strikeEvery + config.boons.strikeDelay,
      status: 'fighting',
      lossReason: null,
      events: [],
    };
    return { ...openHazards(fresh, config.quirk, seed, true), snips: power(fresh, 'tesoura') };
  },

  playMove(battle, move) {
    const b = begin(battle, 1);
    const game = applyMove(b.game, move);
    const closed = game.macroX !== b.game.macroX;
    let next: BattleState = { ...b, game, chain: closed ? b.chain + 1 : b.techniqueClosed ? b.chain : heldChain(b), techniqueClosed: false, closed: trackClosed(b.closed, game), techniqueUsedThisTurn: false };
    if (closed && b.techniqueUsedThisTurn) next = snip(next);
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
    next = strikeBack(next, b.rushing);
    return next.game.player === 1 ? tick(next) : next;
  },

  useTechnique(battle, use) {
    const game = previewTechnique(battle, use);
    if (game === null) throw new RangeError(`técnica ilegal: ${JSON.stringify(use)}`);
    const owned = battle.techniques[use.id];
    const techniques = { ...battle.techniques, [use.id]: { ...owned, uses: owned.uses - 1 } };
    let next: BattleState = { ...battle, game, closed: trackClosed(battle.closed, game, use), techniques, techniqueUsedThisTurn: true, techniquesSpent: battle.techniquesSpent + 1, lastTechnique: use.id, sharpened: owned.sharp, events: [{ type: 'techniqueUsed', use }] };
    if (use.id === 'lock') next = addSeal(next, use.board, TURNS.lock);
    if (use.id === 'bomb') next = damageBoss(next, blastHit(use.board, piecesIn(battle.game, use.board)));
    next = settleHazards(next);
    // Peça que anda pode completar trinca, dos dois lados: vale como fechar o quadrante.
    for (const board of newlyClosed(battle.game, game, 'macroX', use)) {
      if (next.status === 'fighting') next = hitBoss({ ...next, chain: next.chain + 1, techniqueClosed: true }, closureOf(game, { board }));
      next = snip(next);
    }
    for (const _ of newlyClosed(battle.game, game, 'macroO', use)) if (next.status === 'fighting') next = loseQuadrant(next);
    return next.status === 'fighting' ? settleBoard(next) : next;
  },

  canUse: (battle, use) => previewTechnique(battle, use) !== null,
  previewTechnique,
  strikePlan: (battle) =>
    battle.status === 'fighting' ? planStrike(battle, battle.config.phases[battle.boardNumber - 1]!.strike) : null,
};
