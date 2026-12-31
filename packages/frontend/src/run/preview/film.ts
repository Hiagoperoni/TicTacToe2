/** Do lance ao filme (SPEC-030 §2.2): joga a demonstração no motor e corta em quadros. */

import type { BattleConfig, BattleState, OwnedRelic, RunState, ScoreStep, ShopCard } from '@ttt/shared/contracts';
import { BATTLE_CONFIG, NO_SHEETS, battleEngine, techniquesWith } from '@ttt/shared/battle';
import { itemGold, withSupplies } from '@ttt/shared/run';
import { stateFromBoards, type GameState, type Move } from '@ttt/shared/domain';
import { beatsOf, type Scene, type ScenePhase } from '../../battle/scene';
import { hitsIn, type HitFrame } from '../../battle/sequence';
import { demoOf, type Act, type Demo, type Measure } from './demos';

export interface Shot {
  /** Primeiro a jogada sem o item, depois a mesma jogada com ele (SPEC-040 §2.5). */
  readonly on: boolean;
  /** O resultado desta passada já está na tela. */
  readonly done: boolean;
  readonly ms: number;
  /** Placar deste quadro. */
  readonly battle: BattleState;
  readonly game: GameState;
  /** Dano que já chegou, na demonstração inteira. */
  readonly dealt: number;
  readonly gold: number;
  /** Casa que vai ser jogada. */
  readonly aim: Move | null;
  readonly last: Move | null;
  readonly frame: HitFrame | null;
  readonly scene: Scene | null;
  readonly phase: ScenePhase | null;
}

export interface Outcome {
  readonly measure: Measure;
  readonly without: number;
  readonly with: number;
}

/** Os poderes em jogo: só o item (mais claro) ou também o que o jogador já tem. */
interface Kit {
  readonly config: BattleConfig;
  readonly relics: readonly OwnedRelic[];
  readonly sharp: boolean;
  readonly life: number;
}

/** A Cola vira Velha e a Corrente Firme vira corrente: na conta, o passo tem o nome do que elas dão. */
const STEP_OF: Partial<Record<string, ScoreStep['source']>> = { chainStart: 'chain', cola: 'velha' };
export const isMine = ({ source }: ScoreStep, item: string): boolean => source === item || source === 'sharp' || source === STEP_OF[item];

const SLOTS = 99;
const AIM_MS = 800;
const DROP_MS = 620;
const FOE_MS = 950;
/** O passo do item é o que se veio ver: fica o bastante para ler. */
const MINE_MS = 1_400;
const STILL_MS = 1_500;
/** Sem o item só importa o resultado: a passada é curta. */
const BRIEF = 0.7;

const maskOf = (cells: string, mark: string): number => Array.from(cells).reduce((mask, c, i) => mask | (c === mark ? 1 << i : 0), 0);

function kitOf(card: ShopCard, on: boolean, { beside = [], stack }: Demo, own: Pick<RunState, 'loadout' | 'sheets'> | null): Kit {
  const sheets = { ...(own?.sheets ?? NO_SHEETS) };
  let relics: OwnedRelic[] = [...(own?.loadout.relics ?? [])];
  const put = (relic: OwnedRelic): void => {
    relics = relics.some((r) => r.id === relic.id) ? relics.map((r) => (r.id === relic.id ? { ...r, ...relic } : r)) : [...relics, relic];
  };
  const counted = stack === undefined ? {} : { stack };
  if (card.kind === 'relic' && on) put({ id: card.id, level: 1, ...counted });
  if (card.kind === 'upgrade') put({ id: card.id, level: on ? card.to : card.to === 3 ? 2 : 1, ...counted });
  if (own === null) beside.forEach(put);
  if (card.kind === 'finish') {
    if (own === null) relics = [{ id: card.relic, level: 1 }];
    if (on) relics = relics.map((r) => (r.id === card.relic ? { ...r, finish: card.id } : r));
  }
  if (card.kind === 'sheet') sheets[card.id] = (on ? card.to : card.to - 1) as 0 | 1 | 2 | 3;
  let config: BattleConfig = { ...BATTLE_CONFIG, relicSlots: SLOTS, sheets, startChain: sheets.chainStart, velha: { ...BATTLE_CONFIG.velha, max: BATTLE_CONFIG.velha.max + sheets.velhaMax } };
  if (card.kind === 'supply' && on) config = withSupplies(config, [card.id]);
  return { config, relics, sharp: card.kind === 'sharpen' && on, life: card.kind === 'heal' && on ? 1 : 0 };
}

function opening(demo: Demo, kit: Kit): BattleState {
  const techniques = demo.technique === undefined ? techniquesWith(0) : { ...techniquesWith(0), [demo.technique]: { uses: 1, sharp: kit.sharp } };
  const config = demo.bossLife === undefined ? kit.config : { ...kit.config, bossLife: demo.bossLife };
  const start = battleEngine.start({ relics: kit.relics, techniques }, 1, config, demo.purse ?? 0);
  const masks = (mark: string) => Array.from({ length: 9 }, (_, b) => maskOf(demo.boards[b] ?? '', mark));
  const game = stateFromBoards({ x: masks('x'), o: masks('o'), activeBoard: demo.active, player: demo.acts[0]?.by === 'foe' ? 2 : 1 });
  const battle = { ...start, game, ...demo.state };
  return { ...battle, playerLife: battle.playerLife + kit.life };
}

function play(battle: BattleState, act: Act): BattleState {
  if ('use' in act) return battleEngine.useTechnique(battle, act.use);
  return act.by === 'me' ? battleEngine.playMove(battle, act.move) : battleEngine.bossMove(battle, act.move);
}

const damageOf = (battle: BattleState): number => hitsIn(battle.events).reduce((sum, hit) => sum + hit.damage, 0);
const goldOf = (battle: BattleState): number => battle.purse + (battle.status === 'won' ? itemGold(battle.relics) : 0);

function measured(card: ShopCard, demo: Demo, kit: Kit, measure: Measure): number {
  let battle = opening(demo, kit);
  let damage = 0;
  for (const act of demo.acts) {
    battle = play(battle, act);
    damage += damageOf(battle);
  }
  switch (measure) {
    case 'damage': return damage;
    case 'life': return battle.playerLife;
    case 'gold': return goldOf(battle);
    case 'velha': return battle.velha;
    case 'strike': return battle.strikeIn;
    case 'foeLife': return battle.bossLife;
    // O Papel Vegetal libera o espaço da relíquia em que vai.
    case 'slots': return kit.relics.some((r) => card.kind === 'finish' && r.id === card.relic && r.finish === 'vegetal') ? 0 : 1;
  }
}

/** Com e sem o item. `own`: somando ao que o jogador já leva. */
export function outcomeOf(card: ShopCard, own: Pick<RunState, 'loadout' | 'sheets'> | null = null): Outcome | null {
  const demo = demoOf(card);
  if (demo.measure === null) return null;
  const { measure } = demo;
  const run = (on: boolean): number => measured(card, demo, kitOf(card, on, demo, own), measure);
  // Técnica nova: sem ela, o lance não existe.
  return { measure, without: card.kind === 'technique' ? 0 : run(false), with: run(true) };
}

/** `own`: o lance com os poderes que o jogador já leva, para o número do filme ser o mesmo da conta. */
export function filmOf(card: ShopCard, own: Pick<RunState, 'loadout' | 'sheets'> | null = null): readonly Shot[] {
  const demo = own === null ? demoOf(card) : { ...demoOf(card), bossLife: Math.max(BATTLE_CONFIG.bossLife, Math.ceil((outcomeOf(card, own)?.with ?? 0) * 1.3)) };
  return [...passOf(card, demo, own, false), ...passOf(card, demo, own, true)];
}

function passOf(card: ShopCard, demo: Demo, own: Pick<RunState, 'loadout' | 'sheets'> | null, on: boolean): readonly Shot[] {
  const shots: Shot[] = [];
  let dealt = 0;
  const add = (ms: number, battle: BattleState, more: Partial<Shot> = {}): void => {
    shots.push({ on, done: false, ms: on ? ms : ms * BRIEF, battle, game: battle.game, dealt, gold: battle.purse, aim: null, last: null, frame: null, scene: null, phase: null, ...more });
  };
  let battle = opening(demo, kitOf(card, on, demo, own));
  // Sem a técnica nova o lance não existe: o tabuleiro só espera.
  if (demo.acts.length === 0 || (card.kind === 'technique' && !on)) {
    add(STILL_MS, battle, { done: true });
    return shots;
  }
  for (const act of demo.acts) {
    const [was, now] = [battle, play(battle, act)];
    const last = 'move' in act ? act.move : null;
    const base = dealt;
    if (act.by === 'me') add(AIM_MS, was, { aim: last });
    if (last !== null) add(act.by === 'me' ? DROP_MS : FOE_MS, { ...was, playerLife: now.playerLife, velha: now.velha }, { game: now.game, last });
    for (const { ms, frame, scene, phase } of act.by === 'me' ? beatsOf(now, 'mine', was.game, false, last) : []) {
      if (phase === 'banner' || scene?.id === 'defeat' || (!on && frame !== null && !frame.landed)) continue;
      dealt = base + (frame?.dealt ?? 0);
      const mine = frame !== null && !frame.landed && isMine(frame.hit.steps[frame.shown - 1]!, 'id' in card ? card.id : '');
      add(mine ? MINE_MS : ms, { ...now, purse: was.purse }, { game: phase === 'cast' ? was.game : now.game, last, frame, scene, phase });
    }
    dealt = base + damageOf(now);
    battle = now;
  }
  add(STILL_MS, battle, { gold: goldOf(battle), done: true });
  return shots;
}
