/**
 * Equilíbrio dos chefes (SPEC-030 §5.2): cada um contra uma sacola fixa, sem jogar a campanha
 * inteira. Rápido, para calibrar vida e ritmo. Uso:
 *   npx tsx packages/shared/scripts/simulate-foes.ts [lutas por chefe=24] [careful|medium]
 */
import { ENEMY_IDS, type EnemyId, type OwnedRelic } from '../src/contracts';
import { BATTLE_CONFIG, techniquesWith } from '../src/battle';
import { simulateFight, SIM_DEFAULTS, type SimPolicy } from '../src/battle/simulate';
import { ENEMIES, STAGE_BOSSES } from '../src/run';
import { inShards } from './shards';

const runs = Number(process.argv[2] ?? 24);
const policy = (process.argv[3] ?? 'careful') as SimPolicy;
/** O que um jogador comum costuma ter ao chegar em cada etapa. */
const BAGS: readonly (readonly OwnedRelic[])[] = [
  [{ id: 'cantoneira', level: 1 }],
  [{ id: 'cantoneira', level: 1 }, { id: 'esquadro', level: 1 }],
  [{ id: 'cantoneira', level: 1 }, { id: 'brasa', level: 1 }, { id: 'esquadro', level: 2 }],
];

const all = await inShards(import.meta.url, () => Array.from({ length: runs }, (_, i) => i).flatMap((seed) => ENEMY_IDS.map((id) => ({ id, seed }))), ({ id, seed }: { readonly id: EnemyId; readonly seed: number }) => {
  const stage = STAGE_BOSSES.findIndex((ids) => ids.includes(id));
  const { life, phases, greed = null, repeatDivisor = 1 } = ENEMIES[id];
  const techniques = { ...techniquesWith(0), rotate: { uses: 1, sharp: false }, invert: { uses: stage > 0 ? 1 : 0, sharp: false } };
  const report = simulateFight({ relics: BAGS[stage]!, techniques }, policy, seed * 977 + 13, { ...SIM_DEFAULTS, purse: 8, config: { ...BATTLE_CONFIG, bossLife: life, phases, greed, repeatDivisor, secondPage: true } });
  return { id, won: report.won, moves: report.playerMoves, lost: 4 - report.end.playerLife, best: report.best };
});
const mean = (ns: readonly number[]): string => (ns.reduce((a, b) => a + b, 0) / ns.length).toFixed(1);
for (const [stage, ids] of STAGE_BOSSES.entries()) {
  console.log(`# etapa ${stage + 1}`);
  for (const id of ids) {
    const mine = all.filter((r) => r.id === id);
    console.log(`  ${id.padEnd(10)} vida ${String(ENEMIES[id].life).padStart(4)} · vence ${Math.round((100 * mine.filter((r) => r.won).length) / mine.length)}% · ${mean(mine.map((r) => r.moves))} lances · −${mean(mine.map((r) => r.lost))} de vida · golpe ${mean(mine.map((r) => r.best))}`);
  }
}
