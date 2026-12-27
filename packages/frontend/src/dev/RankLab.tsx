/** Bancada da ranqueada: `/?lab=rank`. Troca pontos, proteção e resultado e toca a cena na hora; não grava nada. */

import { useState } from 'react';
import type { RankedChange, RankedOutcome, RankedProfile } from '@ttt/shared/contracts';
import { NEW_PROFILE, rankOf, settle } from '@ttt/shared/ranked';
import { RankChange } from '../ranked/RankChange';
import { RankedScreen } from '../ranked/RankedScreen';
import { today } from '../ranked/ranked-storage';

const at = (points: number, over: Partial<RankedProfile> = {}): RankedProfile => ({ ...NEW_PROFILE, points, deviation: 60, wins: 24, losses: 20, draws: 2, rank: rankOf(points), best: rankOf(points), lastDay: today(), ...over });

const CASES: Readonly<Record<string, readonly [RankedProfile, RankedOutcome]>> = {
  classificando: [NEW_PROFILE, 'win'],
  classificou: [at(1_620, { deviation: 150, wins: 3, losses: 1, draws: 0, rank: null, best: null }), 'win'],
  'sobe divisão': [at(1_545), 'win'],
  'sobe elo': [at(1_645), 'win'],
  'chega ao topo': [at(1_945), 'win'],
  'ganha e fica': [at(1_510), 'win'],
  'perde e fica': [at(1_540), 'loss'],
  protegido: [at(1_470, { rank: rankOf(1_500), shield: 3 }), 'loss'],
  'cai divisão': [at(1_530, { rank: rankOf(1_550) }), 'loss'],
  'cai elo': [at(1_480, { rank: rankOf(1_500) }), 'loss'],
  empate: [at(1_700), 'draw'],
};

export function RankLab() {
  const [profile, setProfile] = useState<RankedProfile>(NEW_PROFILE);
  const [change, setChange] = useState<RankedChange | null>(null);
  const play = (name: string) => {
    const [before, outcome] = CASES[name]!;
    setProfile(before);
    setChange(settle(before, { points: before.points, deviation: 60 }, outcome, today()));
  };
  return (
    <div style={{ position: 'fixed', inset: 0, display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, padding: 4, background: '#17111f' }}>
        {Object.keys(CASES).map((name) => <button key={name} type="button" data-case={name} style={{ font: '12px monospace', padding: '3px 7px' }} onClick={() => play(name)}>{name}</button>)}
        <input type="range" aria-label="pontos" min={900} max={2_100} value={Math.round(profile.points)} onChange={(e) => setProfile(at(Number(e.target.value)))} />
      </div>
      <div style={{ flex: 1, minHeight: 0, position: 'relative', overflow: 'auto' }}>
        <RankedScreen profiles={{ classic: profile, powers: NEW_PROFILE }} rules="classic" onRules={() => undefined} onPlay={null} onBack={() => undefined} />
        {change === null ? null : <RankChange key={JSON.stringify(change)} change={change} onClose={() => (setProfile(change.after), setChange(null))} />}
      </div>
    </div>
  );
}
