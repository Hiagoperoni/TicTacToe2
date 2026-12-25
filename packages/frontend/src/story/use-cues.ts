/** A fala do chefe no meio da luta: uma ao soltar o poder, uma ao passar da metade da vida. */

import { useEffect, useRef, useState } from 'react';
import type { EnemyId, FoeRank } from '@ttt/shared/contracts';
import { announce } from '../a11y/announcer';
import type { BattleSession } from '../battle/use-battle';
import { useT } from '../i18n/use-i18n';
import { cueOf, type Cue, type Speech } from './lines';

export function useCues({ battle, mine, boss, step, playing }: BattleSession, enemy: EnemyId, rank: FoeRank): Speech | null {
  const t = useT();
  const said = useRef(new Set<Cue>());
  const [now, setNow] = useState<{ readonly step: number; readonly cue: Cue } | null>(null);
  useEffect(() => {
    if (rank !== 'boss' || step === 0 || playing) return;
    const cue = cueOf(battle, mine, boss, said.current);
    if (cue === null) return;
    said.current.add(cue);
    setNow({ step, cue });
    announce(t(`talk.${enemy}.${cue}`));
  }, [step, playing]);
  // Fica até o próximo lance do jogador: dá tempo de ler sem travar nada.
  return now === null || step - now.step > 1 || playing ? null : { who: 'foe', text: t(`talk.${enemy}.${now.cue}`) };
}
