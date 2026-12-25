/** Sons da luta fora das cenas: conta do golpe, peça caindo, dano e fim (SPEC-014 §3.4 · SPEC-030 §2.7). */

import { useEffect } from 'react';
import { motionReduced } from '../platform/motion';
import type { BattleFeedback } from '../screens/BattleScreen';
import type { BattleSession } from './use-battle';

export function useBattleSounds(session: BattleSession, pace: number | undefined, onFeedback: ((event: BattleFeedback, pitch?: number) => void) | undefined): void {
  const { battle, step, playing, frame, foe, scene, phase } = session;

  useEffect(() => {
    if (frame !== null) onFeedback?.(frame.landed ? 'hit' : 'combo', frame.landed ? 1 : 1.07 ** Math.min(14, frame.shown));
  }, [frame]);

  useEffect(() => {
    if (step === 0 || playing) return;
    const has = (type: string) => battle.events.some((e) => e.type === type);
    // Quando há cena, o poder e a vitória já soaram na hora do impacto.
    const heard = pace !== 0 && !motionReduced();
    if (battle.status !== 'fighting') {
      if (!heard || battle.status === 'lost') onFeedback?.(battle.status);
    }
    else if (has('playerHit')) {
      if (!heard) onFeedback?.('hurt'); // senão, já soou no ataque
    }
    else if (has('bossHit')) {
      if (pace === 0) onFeedback?.('hit'); // senão, o som já tocou quando o dano chegou
    }
    else if (heard && (battle.events.some((e) => e.type === 'strike' && (e.use !== null || e.kind === 'rush')) || has('techniqueUsed'))) return;
    else if (has('strike')) onFeedback?.('strike');
    else if (has('techniqueUsed')) onFeedback?.('technique');
    else if (step === session.mineStep || pace === 0) onFeedback?.('move'); // senão, o som já tocou quando a peça caiu
    // `step` identifica a ação; o resto é lido no momento dela.
  }, [step, playing]);

  useEffect(() => {
    if (foe?.landed === true) onFeedback?.('move');
  }, [foe]);

  useEffect(() => {
    if (scene === null || motionReduced()) return;
    if (scene.id === 'defeat') {
      if (phase === 'act') onFeedback?.('won');
    } else if (phase === 'banner') onFeedback?.('technique');
    else if (phase === (scene.use === null ? 'cast' : 'act')) onFeedback?.(scene.id === 'claim' ? 'hurt' : scene.by === 'foe' ? 'strike' : 'move');
  }, [scene, phase]);
}
