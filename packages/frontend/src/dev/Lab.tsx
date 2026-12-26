/**
 * Bancada de cenas (SPEC-030 §2.6): `/?lab` escolhe o inimigo e a cena e toca na hora.
 * Também aceita `/?lab&foe=agiota&rank=boss&scene=chefe perde&pace=2`. Nunca vai para a versão publicada.
 */

import { useEffect, useMemo, useState } from 'react';
import { ENEMY_IDS, type EnemyId, type FoeRank } from '@ttt/shared/contracts';
import { isEnding } from '../pixel/epilogue-art';
import { BattleScreen } from '../screens/BattleScreen';
import { Epilogue } from '../story/Epilogue';
import { Memory } from '../story/Memory';
import { installSheet } from './sheet';
import { RANKS, SCENES, setupOf, type LabScene } from './scenes';

const PACES = [0.5, 1, 2, 4] as const;
const params = new URLSearchParams(location.search);
const pick = <T extends string>(all: readonly T[], name: string): T => all.find((v) => v === params.get(name)) ?? all[0]!;
const click = (selector: string): void => document.querySelector<HTMLElement>(selector)?.click();

export function Lab() {
  const [foe, setFoe] = useState<EnemyId>(() => pick(ENEMY_IDS, 'foe'));
  const [rank, setRank] = useState<FoeRank>(() => pick(RANKS, 'rank'));
  const [scene, setScene] = useState<LabScene>(() => pick(SCENES, 'scene'));
  const [pace, setPace] = useState(() => Number(params.get('pace')) || 1);
  const [take, setTake] = useState(0);
  const [told, setTold] = useState(-1);
  const [bare, setBare] = useState(false);
  const setup = useMemo(() => setupOf(foe, rank, scene), [foe, rank, scene]);

  useEffect(() => installSheet((next) => {
    setFoe(next.foe);
    setRank(next.rank);
    setScene(next.scene);
    setBare(true);
    setTake((n) => n + 1);
  }), []);

  useEffect(() => {
    const { act } = setup;
    if (act === null) return;
    const timer = setTimeout(() => {
      if ('move' in act) return click(`.ttt-cell[data-board="${act.move.board}"][data-cell="${act.move.cell}"]`);
      const { use } = act;
      click(`[data-testid="technique-${use.id}"]`);
      const boards = 'board' in use ? [use.board] : 'a' in use ? [use.a, use.b] : [];
      boards.forEach((b, i) => setTimeout(() => click(`[data-testid="pick-${b}"]`), 60 + i * 60));
      setTimeout(() => click('[data-testid="pick-confirm"]'), 260);
    }, 500);
    return () => clearTimeout(timer);
  }, [setup, take]);

  const row = <T extends string | number>(all: readonly T[], now: T, set: (v: T) => void) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
      {all.map((v) => (
        <button key={v} type="button" style={{ font: '12px monospace', padding: '3px 7px', background: v === now ? '#f0b83c' : '#efe6cf', color: '#2b2136', border: '1px solid #2b2136' }} onClick={() => { set(v); setTake((n) => n + 1); }}>{v}</button>
      ))}
    </div>
  );
  return (
    <div style={{ position: 'fixed', inset: 0, display: 'flex', flexDirection: 'column' }}>
      {bare ? null : (
        <div style={{ display: 'grid', gap: 3, padding: 4, background: '#17111f' }}>
          {row(ENEMY_IDS, foe, setFoe)}
          {row(RANKS, rank, setRank)}
          {row(SCENES, scene, setScene)}
          {row(PACES, pace, setPace)}
        </div>
      )}
      <div id="lab-stage" style={{ flex: 1, minHeight: 0, position: 'relative' }}>
        <BattleScreen key={`${foe}-${rank}-${scene}-${take}`} enemy={foe} rank={rank} loadout={setup.loadout} config={setup.config} engine={setup.engine} ai={setup.ai} gold={12} seed={1} inputMode="direct" pace={pace} entrance={scene === 'entrada'} epilogue={scene === 'chefe perde' && rank === 'boss' && isEnding(foe) && told !== take ? <Epilogue boss={foe} onDone={() => setTold(take)} /> : undefined} result={<Memory enemy={foe} fresh />} onBack={() => setBare(false)} onEnd={() => undefined} />
      </div>
    </div>
  );
}
