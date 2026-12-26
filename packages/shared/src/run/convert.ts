/** Runs salvas antes do mapa (SPEC-023 §3): guardam ouro e itens e seguem na etapa equivalente. */

import { STAGE_COUNT, type EnemyId, type MapPlace } from '../contracts';
import { NO_SHEETS } from '../battle';
import { drawMap, enterStage } from './map';
import { rulesOf } from './notebooks';

/** O que a versão 5 tinha e a 6 não tem; o resto passa direto e o schema confere. */
export interface RunFive {
  readonly version: 5;
  readonly seed: number;
  readonly enemyPool: readonly EnemyId[];
  readonly notebook: Parameters<typeof rulesOf>[0]['notebook'];
  readonly ink: Parameters<typeof rulesOf>[0]['ink'];
  readonly path: readonly EnemyId[];
  /** 1 a 5 na campanha; acima disso, 5 + a página em branco. */
  readonly fight: number;
  readonly stage: string;
}

const FIGHTS = 5;

export function convertRun({ path: _path, fight, stage, ...rest }: RunFive): unknown {
  const { seed, enemyPool } = rest;
  const map = drawMap(seed, enemyPool, []);
  const blank: MapPlace = { stage: 0, island: null, trail: [], branch: null };
  const enter = (n: number): MapPlace => enterStage({ seed, map, enemyPool, place: blank }, n);
  // Na loja, a luta da vez já foi vencida.
  const next = stage === 'shop' ? fight + 1 : fight;
  const last = map[STAGE_COUNT - 1]!.islands[0].steps.length - 1;
  const turning = stage === 'turn';
  const place = turning ? { ...blank, stage: STAGE_COUNT - 1, island: 0, trail: Array.from({ length: last }, () => 0), branch: 0 } : enter(next > FIGHTS ? STAGE_COUNT - 1 + next - FIGHTS : next <= 1 ? 0 : next <= 3 ? 1 : 2);
  return { ...rest, version: 6, map, place, stage: turning ? 'turn' : 'map', life: rulesOf(rest).playerLife, healed: false, sheets: NO_SHEETS, stalls: [], offers: [], rerolls: 0 };
}
