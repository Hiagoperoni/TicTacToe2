/**
 * Controle de combo (SPEC-024 §5): vitórias e força no chefe de cada etapa, para quem compra sem
 * plano e para quem só pensa no combo. Uso:
 *   npx tsx packages/shared/scripts/simulate-combo.ts [campanhas por perfil=400] [careful|medium]
 */
import { ENEMY_IDS, RELIC_IDS } from '../src/contracts';
import { SIM_DEFAULTS, type SimPolicy } from '../src/battle/simulate';
import { comboPower } from '../src/run/combo';
import { simulateRun, type Buyer } from '../src/run/simulate';
import { inShards } from './shards';

type Profile = 'comum' | 'especialista';
const PROFILES: readonly Profile[] = ['comum', 'especialista'];
const COMMON: readonly Buyer[] = ['spender', 'saver', 'technician'];
const runs = Number(process.argv[2] ?? 400);

const all = await inShards(import.meta.url, () => PROFILES.flatMap((profile) => Array.from({ length: runs }, (_, i) => ({ profile, seed: i + 1 }))), ({ profile, seed }) => {
  const powers: number[] = [];
  const report = simulateRun(profile === 'comum' ? COMMON[seed % COMMON.length]! : 'expert', seed, {
    ...SIM_DEFAULTS,
    policy: (process.argv[3] ?? 'careful') as SimPolicy,
    setup: { relicPool: RELIC_IDS, enemyPool: ENEMY_IDS },
    gift: (run) => (powers.push(comboPower(run)), run),
  });
  return { profile, won: report.won, bosses: report.fights.flatMap((f, i) => (f.rank === 'boss' ? [{ stage: f.stage, power: powers[i]! }] : [])) };
});

for (const profile of PROFILES) {
  const mine = all.filter((r) => r.profile === profile);
  console.log(`${profile}: ${Math.round((100 * mine.filter((r) => r.won).length) / mine.length)}% de vitórias em ${mine.length}`);
  for (const stage of [0, 1, 2]) {
    const powers = mine.flatMap((r) => r.bosses.filter((b) => b.stage === stage).map((b) => b.power)).sort((a, b) => a - b);
    const at = (part: number): string => powers[Math.min(powers.length - 1, Math.floor(powers.length * part))]?.toFixed(1) ?? '-';
    console.log(`  força no chefe ${stage + 1}: mediana ${at(0.5)} · 90% ${at(0.9)} · máxima ${at(1)}`);
  }
}
