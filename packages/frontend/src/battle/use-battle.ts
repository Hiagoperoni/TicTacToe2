/**
 * Sessão da luta (SPEC-014 A1): liga o motor puro à IA do chefe e guarda o que a tela
 * precisa narrar. Sair desmonta o hook, e resposta atrasada da IA é ignorada.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { battleEngine } from '@ttt/shared/battle';
import type { AiPort, BattleEngine, BattleConfig, BattleEvent, BattleLoadout, BattleState, TechniqueUse } from '@ttt/shared/contracts';
import { applyMove, type GameState, type Move } from '@ttt/shared/domain';
import { hitFrames, hitsIn, type HitFrame } from './sequence';

/** Faixa de ids própria: a porta da IA é a mesma da partida local. */
const REQUEST_BASE = 1_000_000;
/** Pausa antes do segundo lance seguido, para se ver que foram dois. */
export const RUSH_PAUSE_MS = 700;
/**
 * Lance do inimigo (SPEC-022 §2.11): pensa, pula até a casa, a peça aparece e fica à mostra um
 * instante antes das consequências. `back` é só a volta ao retrato e não segura o jogador.
 */
export const FOE_MS = { think: 450, go: 700, show: 550, back: 700 } as const;

/** Lance que o inimigo está fazendo agora. */
export interface FoeMove {
  readonly move: Move;
  /** A peça já está no tabuleiro. */
  readonly landed: boolean;
  /** Tabuleiro com a peça, antes de golpes e trocas. */
  readonly game: GameState;
}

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
  /** `step` da última ação do jogador: identifica a sequência do golpe. */
  readonly mineStep: number;
  /** Vida do chefe antes da última ação do jogador. */
  readonly lifeBefore: number;
  /** Tabuleiro encerrado, à mostra até o jogador continuar. */
  readonly closing: GameState | null;
  readonly stats: BattleStats;
}

export interface BattleOptions {
  readonly loadout: BattleLoadout;
  readonly config?: BattleConfig;
  /** Ouro levado para a luta. */
  readonly purse?: number;
  readonly seed: number;
  readonly ai: AiPort;
  readonly engine?: BattleEngine;
  /** Ritmo da sequência do golpe: 1 = normal, 0 = resultado direto. */
  readonly pace?: number;
}

export interface BattleSession extends View {
  readonly aiError: boolean;
  /** O jogador pode agir agora. */
  readonly myTurn: boolean;
  /** Quadro atual da sequência do golpe; `null` = nada tocando. */
  readonly frame: HitFrame | null;
  /** Vida do chefe a exibir: só cai quando o dano chega. */
  readonly shownBossLife: number;
  /** Lance do inimigo em cena; `null` = nenhum. */
  readonly foe: FoeMove | null;
  readonly skip: () => void;
  readonly play: (move: Move) => void;
  readonly technique: (use: TechniqueUse) => void;
  readonly resume: () => void;
  readonly retryAi: () => void;
}

function advance(view: View, battle: BattleState, side: 'mine' | 'boss', lastMove: Move | null, closed: GameState | null): View {
  const hits = hitsIn(battle.events).map((h) => h.damage);
  const nextBoard = battle.events.some((e) => e.type === 'nextBoard');
  return {
    battle,
    lastMove,
    mine: side === 'mine' ? battle.events : view.mine,
    boss: side === 'boss' ? battle.events : [],
    step: view.step + 1,
    interlude: nextBoard,
    mineStep: side === 'mine' ? view.step + 1 : view.mineStep,
    lifeBefore: side === 'mine' ? view.battle.bossLife : view.lifeBefore,
    closing: nextBoard ? closed : null,
    stats: {
      moves: view.stats.moves + (side === 'mine' && lastMove !== null ? 1 : 0),
      damage: hits.reduce((a, b) => a + b, view.stats.damage),
      best: Math.max(view.stats.best, ...hits),
    },
  };
}

export function useBattle({ loadout, config, purse, seed, ai, engine = battleEngine, pace = 1 }: BattleOptions): BattleSession {
  const [view, setView] = useState<View>(() => ({
    battle: engine.start(loadout, seed, config, purse),
    lastMove: null,
    mine: [],
    boss: [],
    step: 0,
    interlude: false,
    mineStep: 0,
    lifeBefore: 0,
    closing: null,
    stats: { moves: 0, damage: 0, best: 0 },
  }));
  const [aiError, setAiError] = useState(false);
  const [foe, setFoe] = useState<FoeMove | null>(null);
  /** Adianta a espera da cena do inimigo. */
  const hurry = useRef<(() => void) | null>(null);
  const requestId = useRef(REQUEST_BASE);
  const { battle } = view;
  const bossTurn = battle.status === 'fighting' && battle.game.player === 2;

  // Sequência do golpe: `mine` não muda enquanto o chefe joga, então ela toca uma vez só.
  const frames = useMemo(() => (pace === 0 ? [] : hitFrames(view.mine)), [view.mine, pace]);
  const [cursor, setCursor] = useState({ step: 0, at: 0 });
  const at = cursor.step === view.mineStep ? cursor.at : 0;
  const frame = frames[at] ?? null;
  const playing = frame !== null;

  useEffect(() => {
    if (frame === null) return;
    const timer = setTimeout(() => setCursor({ step: view.mineStep, at: at + 1 }), frame.ms * pace);
    return () => clearTimeout(timer);
  }, [frame, at, view.mineStep, pace]);

  useEffect(() => {
    if (!bossTurn || aiError || playing) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let skipped = false;
    const wait = (ms: number): Promise<void> =>
      new Promise((resolve) => {
        if (skipped || ms <= 0) return resolve();
        timer = setTimeout(resolve, ms);
        hurry.current = () => {
          skipped = true;
          clearTimeout(timer);
          resolve();
        };
      });
    const ask = async (): Promise<void> => {
      const asked = Date.now();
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
        const game = applyMove(battle.game, move);
        if (pace > 0) {
          await wait(FOE_MS.think * pace - (Date.now() - asked));
          for (const landed of [false, true]) {
            if (!alive) return;
            if (!skipped) setFoe({ move, landed, game });
            await wait((landed ? FOE_MS.show : FOE_MS.go) * pace);
          }
          if (!alive) return;
          setFoe(null);
        }
        setView((v) => advance(v, next, 'boss', move, game));
      } catch {
        if (alive) setAiError(true);
      }
    };
    if (battle.rushing) timer = setTimeout(() => void ask(), RUSH_PAUSE_MS * pace);
    else void ask();
    return () => {
      alive = false;
      hurry.current = null;
      clearTimeout(timer);
    };
  }, [ai, aiError, battle, bossTurn, engine, pace, playing, seed]);

  const myTurn = battle.status === 'fighting' && battle.game.player === 1 && !view.interlude && !playing;

  const play = useCallback(
    (move: Move) => {
      if (myTurn) setView((v) => (v.battle === battle ? advance(v, engine.playMove(battle, move), 'mine', move, applyMove(battle.game, move)) : v));
    },
    [battle, engine, myTurn],
  );
  const technique = useCallback(
    (use: TechniqueUse) => {
      if (myTurn && engine.canUse(battle, use)) setView((v) => (v.battle === battle ? advance(v, engine.useTechnique(battle, use), 'mine', null, engine.previewTechnique(battle, use)) : v));
    },
    [battle, engine, myTurn],
  );

  return {
    ...view,
    aiError,
    myTurn,
    frame,
    shownBossLife: frame === null ? battle.bossLife : Math.max(0, view.lifeBefore - frame.dealt),
    foe,
    skip: () => (playing ? setCursor({ step: view.mineStep, at: frames.length }) : hurry.current?.()),
    play,
    technique,
    resume: useCallback(() => setView((v) => ({ ...v, interlude: false, closing: null, lastMove: null })), []),
    retryAi: useCallback(() => setAiError(false), []),
  };
}
