/** Narração da luta (SPEC-016 §2.5): lances, dano, vida perdida e aviso do próximo golpe. */

import { useEffect, useRef } from 'react';
import type { StrikePlan } from '@ttt/shared/contracts';
import { announce } from '../a11y/announcer';
import { quadrantName } from '../i18n/names';
import { useT } from '../i18n/use-i18n';
import { bossNews } from './BattleDialog';
import { hitsIn } from './sequence';
import { strikeWarning } from './warning';
import type { BattleSession } from './use-battle';

export function useBattleAnnouncements(session: BattleSession, enemy: string, plan: StrikePlan | null): void {
  const t = useT();
  const { battle, step, mineStep, lastMove, playing } = session;
  const moveSaid = useRef(0);
  const effectsSaid = useRef(0);
  const mine = step === mineStep;

  useEffect(() => {
    if (step === 0 || moveSaid.current === step) return;
    moveSaid.current = step;
    const used = battle.events.find((e) => e.type === 'techniqueUsed');
    if (used !== undefined) announce(t('battle.used', { technique: t(`technique.${used.use.id}.name`) }));
    else if (lastMove !== null) announce(t('say.move', { who: mine ? t('common.you') : enemy, board: lastMove.board + 1, cell: lastMove.cell + 1 }));
    // O que vem depois do golpe do chefe já é obra do golpe, não do lance.
    const strikeAt = battle.events.findIndex((e) => e.type === 'strike');
    const byMove = strikeAt < 0 ? battle.events : battle.events.slice(0, strikeAt);
    const closed = byMove.some((e) => (mine ? e.type === 'bossHit' && e.hit.board === lastMove?.board : e.type === 'playerHit' || e.type === 'blocked'));
    if (lastMove !== null && used === undefined && closed) announce(t('say.closed', { who: mine ? t('common.you') : enemy, quadrant: quadrantName(t, lastMove.board) }));
  }, [step]);

  // O dano só é dito quando a conta termina de tocar, junto com a queda da vida.
  useEffect(() => {
    if (step === 0 || playing || effectsSaid.current === step) return;
    effectsSaid.current = step;
    const velha = battle.events.find((e) => e.type === 'velha');
    if (velha !== undefined) announce(t('battle.velhaGot', { n: velha.gained }));
    const dealt = hitsIn(battle.events).reduce((sum, hit) => sum + hit.damage, 0);
    const blocked = battle.events.find((e) => e.type === 'blocked');
    if (blocked !== undefined) announce(t('battle.blocked', { n: blocked.amount }));
    if (dealt > 0) announce(t('say.hit', { n: dealt, life: battle.bossLife }));
    if (battle.status !== 'fighting' || session.interlude) return; // a janela conta o resto
    announce(...bossNews(t, battle.events, enemy));
    const { strike } = battle.config.phases[battle.boardNumber - 1]!;
    if (mine || strike === 'none' || battle.strikeIn !== 1) return;
    const { what, where } = strikeWarning(t, battle, plan);
    announce(where === '' ? what : `${what} · ${where}`);
  }, [step, playing]);
}
