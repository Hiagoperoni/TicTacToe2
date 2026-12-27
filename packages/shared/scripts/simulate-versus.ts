/**
 * Quanto cada poder ajuda na partida com poderes (SPEC-032 §8), dividido em processos. Uso:
 *   npx tsx packages/shared/scripts/simulate-versus.ts [partidas=400] [player=medium|sharp] [only=tear,invert] [full]
 * Padrão: um lado tem um uso do poder a partir do 5º turno, o outro nada. `full`: a partida de verdade, com ofertas para os dois.
 */
import { TECHNIQUE_IDS, type TechniqueId, type VersusState } from '../src/contracts';
import { search } from '../src/ai/mcts';
import { createRng } from '../src/ai/rng';
import { legalMoves, type GameState, type Move, type Player } from '../src/domain';
import { VERSUS_CONFIG, versusEngine as engine } from '../src/versus';
import { planTurn, type VersusSkill } from '../src/versus/ai';
import { inShards } from './shards';

const args = process.argv.slice(2);
const option = (name: string): string | undefined => args.find((a) => a.startsWith(`${name}=`))?.slice(name.length + 1);
const games = Number(args.find((a) => /^\d+$/.test(a)) ?? 400);
const sharp = option('player') === 'sharp';
const NONE = 'nada';

/** Médio, como na SPEC-031: lembra do poder em metade dos turnos e deixa passar 15% das boas jogadas. */
const SKILL: VersusSkill = { looks: sharp ? 1 : 0.5, tries: sharp ? 12 : 6, judges: true, picks: 'best' };
const ITERATIONS = 600;

function think(game: GameState, seed: number): Move | null {
  const rng = createRng(seed + 11);
  const blind = !sharp && rng.next() >= 0.85;
  if (blind) return legalMoves(game)[rng.nextInt(legalMoves(game).length)] ?? null;
  return search(game, { iterations: ITERATIONS, timeBudgetMs: 0, rollout: 'light', exploration: 1.414, temperature: sharp ? 0.1 : 0.5, seed }).move;
}

interface Job { readonly power: string; readonly seed: number }
interface Done extends Job { readonly owner: boolean; readonly first: boolean; readonly used: number; readonly plies: number }

/** Longe das ofertas: só o poder do dono está em jogo. */
function solo(seed: number, power: string, owner: Player): VersusState {
  const OFF = 100;
  const hand = power === NONE ? [] : [{ id: power as TechniqueId, readyAt: OFF + VERSUS_CONFIG.offerTurns[0] + VERSUS_CONFIG.wait }];
  return { ...engine.start(seed), turns: { 1: OFF, 2: OFF }, hands: { 1: owner === 1 ? hand : [], 2: owner === 2 ? hand : [] } };
}

function play({ power, seed }: Job): Done {
  const owner: Player = seed % 2 === 0 ? 1 : 2;
  let s = power === 'full' ? engine.start(seed) : solo(seed, power, owner);
  let [used, plies] = [0, 0];
  while (s.game.status === 'in_progress') {
    for (const action of planTurn(s, SKILL, seed * 7_907, think)) {
      if (action.kind === 'use') used++;
      if (action.kind === 'move') plies++;
      s = engine.apply(s, action);
    }
  }
  return { power, seed, owner: s.game.winner === owner, first: s.game.winner === 1, used, plies };
}

const powers = args.includes('full') ? ['full'] : [NONE, ...(option('only')?.split(',') ?? TECHNIQUE_IDS)];
const all = await inShards(import.meta.url, () => powers.flatMap((power) => Array.from({ length: games }, (_, i): Job => ({ power, seed: i + 1 }))), play);
const share = (list: readonly Done[], of: (d: Done) => boolean): string => `${((100 * list.filter(of).length) / list.length).toFixed(0).padStart(3)}%`;
console.log(`${games} partidas por linha, jogador ${sharp ? 'afiado' : 'médio'}, margem ±${(98 / Math.sqrt(games)).toFixed(0)}`);
console.log('poder      dono  quem começa  usos/partida  lances (mediana e máximo)');
for (const power of powers) {
  const list = all.filter((d) => d.power === power);
  const plies = list.map((d) => d.plies).sort((a, b) => a - b);
  console.log(`${power.padEnd(10)} ${share(list, (d) => d.owner)}  ${share(list, (d) => d.first).padStart(11)}  ${(list.reduce((n, d) => n + d.used, 0) / list.length).toFixed(2).padStart(12)}  ${plies[Math.floor(plies.length / 2)]} e ${plies.at(-1)}`);
}
