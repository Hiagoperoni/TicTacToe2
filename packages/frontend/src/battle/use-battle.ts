/**
 * Sessão da luta (SPEC-014 A1): liga o motor puro à IA do chefe e guarda o que a tela
 * precisa narrar. Sair desmonta o hook, e resposta atrasada da IA é ignorada.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { battleEngine } from '@ttt/shared/battle';
import type { AiPort, BattleEngine, BattleEvent, BattleState, RelicId, TechniqueUse } from '@ttt/shared/contracts';
import type { Move } from '@ttt/shared/domain';

export const BATTLE_UI = {
  /** Respiro depois de um golpe do jogador, para a conta ser lida antes da resposta. */
  hitPauseMs: 1_100,
} as const;

/** Faixa de ids própria: a porta da IA é a mesma da partida local. */
const REQUEST_BASE = 1_000_000;

export interface BattleStats {
  readonly moves: number;
  readonly damage: number;
  readonly best: number;
}

interface View {
  readonly battle: BattleState;
  readonly lastMove: Move | null;
  /** Eventos da última ação de cada lado. */
  readonly mine: readonly BattleEvent[];
  readonly boss: readonly BattleEvent[];
  /** Conta as ações: serve de chave para reiniciar animações. */
  readonly step: number;
  readonly interlude: boolean;
  readonly stats: BattleStats;
}

export interface BattleOptions {
  readonly relics: readonly RelicId[];
  readonly seed: number;
  readonly ai: AiPort;
  readonly engine?: BattleEngine;
  readonly hitPauseMs?: number;
}

export interface BattleSession extends View {
  readonly aiError: boolean;
  /** O jogador pode agir agora. */
  readonly myTurn: boolean;
  readonly play: (move: Move) => void;
  readonly technique: (use: TechniqueUse) => void;
  readonly resume: () => void;
  readonly retryAi: () => void;
}

const hitsOf = (events: readonly BattleEvent[]): number[] => events.flatMap((e) => (e.type === 'bossHit' ? [e.hit.damage] : []));

function advance(view: View, battle: BattleState, side: 'mine' | 'boss', lastMove: Move | null): View {
  const hits = hitsOf(battle.events);
  const nextBoard = battle.events.some((e) => e.type === 'nextBoard');
  return {
    battle,
    lastMove: nextBoard ? null : lastMove,
    mine: side === 'mine' ? battle.events : view.mine,
    boss: side === 'boss' ? battle.events : [],
    step: view.step + 1,
    interlude: nextBoard,
    stats: {
      moves: view.stats.moves + (side === 'mine' && lastMove !== null ? 1 : 0),
      damage: hits.reduce((a, b) => a + b, view.stats.damage),
      best: Math.max(view.stats.best, ...hits),
    },
  };
}

export function useBattle({ relics, seed, ai, engine = battleEngine, hitPauseMs = BATTLE_UI.hitPauseMs }: BattleOptions): BattleSession {
  const [view, setView] = useState<View>(() => ({
    battle: engine.start(relics, seed),
    lastMove: null,
    mine: [],
    boss: [],
    step: 0,
    interlude: false,
    stats: { moves: 0, damage: 0, best: 0 },
  }));
  const [aiError, setAiError] = useState(false);
  const requestId = useRef(REQUEST_BASE);
  const { battle } = view;
  const bossTurn = battle.status === 'fighting' && battle.game.player === 2;
  const pauseMs = hitsOf(view.mine).length > 0 ? hitPauseMs : 0;

  useEffect(() => {
    if (!bossTurn || aiError) return;
    let alive = true;
    const ask = async (): Promise<void> => {
      try {
        const phase = battle.config.phases[battle.boardNumber - 1]!;
        const { move } = await ai.request({
          id: requestId.current++,
          state: battle.game,
          difficulty: phase.difficulty,
          seed: seed + battle.game.moveCount,
        });
        if (!alive) return;
        if (move === null) throw new Error('IA sem lance');
        const next = engine.bossMove(battle, move);
        setView((v) => advance(v, next, 'boss', move));
      } catch {
        if (alive) setAiError(true);
      }
    };
    const timer = setTimeout(() => void ask(), pauseMs);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [ai, aiError, battle, bossTurn, engine, pauseMs, seed]);

  const myTurn = battle.status === 'fighting' && battle.game.player === 1 && !view.interlude;

  const play = useCallback(
    (move: Move) => {
      if (myTurn) setView((v) => (v.battle === battle ? advance(v, engine.playMove(battle, move), 'mine', move) : v));
    },
    [battle, engine, myTurn],
  );
  const technique = useCallback(
    (use: TechniqueUse) => {
      if (myTurn && engine.canUse(battle, use)) setView((v) => (v.battle === battle ? advance(v, engine.useTechnique(battle, use), 'mine', null) : v));
    },
    [battle, engine, myTurn],
  );

  return {
    ...view,
    aiError,
    myTurn,
    play,
    technique,
    resume: useCallback(() => setView((v) => ({ ...v, interlude: false })), []),
    retryAi: useCallback(() => setAiError(false), []),
  };
}
