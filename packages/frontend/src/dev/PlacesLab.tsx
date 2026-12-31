/** Bancada dos lugares (SPEC-040): `/?lab=mapa` mostra as 20 ilhas, como no mapa. `&w=170&h=150` muda o tamanho. */

import { ENEMY_IDS, type EnemyId, type MapView } from '@ttt/shared/contracts';
import { drawMapArt } from '../pixel/map-art';

const params = new URLSearchParams(location.search);
const size = (name: string, fallback: number): number => Number(params.get(name)) || fallback;
const [WIDTH, HEIGHT] = [size('w', 270), size('h', 170)];

const inside = (enemy: EnemyId): MapView => ({
  boss: enemy, steps: 4, stepsToBoss: 1, locked: null,
  visited: [{ kind: 'fight', rank: 'minion', enemy }],
  choices: [{ kind: 'shop', stalls: ['care', 'velha'] }],
}) as unknown as MapView;
const choosing = (a: EnemyId, b: EnemyId): MapView => ({
  boss: null, steps: 4, stepsToBoss: null, locked: null, visited: [],
  choices: [a, b].map((boss) => ({ kind: 'island', boss, risk: 'calm', life: 100, payer: 'boss' })),
}) as unknown as MapView;

export function PlacesLab() {
  const views: [string, MapView][] = params.has('pares') ? ENEMY_IDS.flatMap((id, i) => (i % 2 === 0 ? [[`${id} ${ENEMY_IDS[i + 1]!}`, choosing(id, ENEMY_IDS[i + 1]!)] as [string, MapView]] : [])) : ENEMY_IDS.map((id) => [id, inside(id)]);
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: 6, background: '#17111f', minHeight: '100vh', color: '#fff' }}>
      {views.map(([name, view]) => (
        <figure key={name} style={{ margin: 0, font: '12px monospace' }}>
          <canvas style={{ width: WIDTH * 2, height: HEIGHT * 2, imageRendering: 'pixelated', display: 'block' }} ref={(canvas) => { if (canvas !== null) drawMapArt({ view, resting: false, chosen: 0 }, WIDTH, HEIGHT).paint(canvas); }} />
          <figcaption>{name}</figcaption>
        </figure>
      ))}
    </div>
  );
}
