/**
 * Sessão da luta (SPEC-014 A1): liga o motor puro à IA do chefe e guarda o que a tela
 * precisa narrar. Sair desmonta o hook, e resposta atrasada da IA é ignorada.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { act, battleEngine, foeMove, thinkingOf } from '@ttt/shared/battle';
import type { AiPort, BattleAction, BattleEngine, BattleConfig, BattleEvent, BattleLoadout, BattleState, TechniqueUse } from '@ttt/shared/contracts';
import { applyMove, type GameState, type Move } from '@ttt/shared/domain';
import { motionReduced } from '../platform/motion';
import { beatMs, beatsOf, carried, hurtAhead, nextPart, owed, type Beat, type Scene, type ScenePhase } from './scene';
import { hitsIn, type HitFrame } from './sequence';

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
  /** Poder, conta do golpe e derrota desta ação, na ordem em que tocam. */
  readonly beats: readonly Beat[];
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
  /** Derrota curta: é um lacaio. */
  readonly brief?: boolean;
  /** Ações já feitas nesta luta, para continuar de onde parou. */
  readonly saved?: readonly BattleAction[];
  /** Chamado a cada ação, com a lista inteira. */
  readonly onAct?: (actions: readonly BattleAction[]) => void;
}

export interface BattleSession extends View {
  readonly aiError: boolean;
  /** O jogador pode agir agora. */
  readonly myTurn: boolean;
  /** O roteiro da última ação ainda está tocando. */
  readonly playing: boolean;
  /** Poder em cena; `null` = nenhum. */
  readonly scene: Scene | null;
  readonly phase: ScenePhase | null;
  /** Quadro atual da sequência do golpe; `null` = nada tocando. */
  readonly frame: HitFrame | null;
  /** Vida do chefe a exibir: só cai quando o dano chega. */
  readonly shownBossLife: number;
  /** Vida da Dona Ana a exibir: só cai quando o ataque chega. */
  readonly shownPlayerLife: number;
  /** Ouro a exibir: só cai quando o roubo acontece. */
  readonly shownPurse: number;
  /** Lance do inimigo em cena; `null` = nenhum. */
  readonly foe: FoeMove | null;
  readonly skip: () => void;
  readonly play: (move: Move) => void;
  readonly technique: (use: TechniqueUse) => void;
  readonly resume: () => void;
  readonly retryAi: () => void;
}

/** `before`: tabuleiro depois da peça e antes do poder; `closed`: o encerrado, se a ação virar o tabuleiro. */
function advance(view: View, battle: BattleState, side: 'mine' | 'boss', lastMove: Move | null, before: GameState, closed: GameState | null, pace: number, brief: boolean): View {
  const hits = hitsIn(battle.events).map((h) => h.damage);
  const nextBoard = battle.events.some((e) => e.type === 'nextBoard');
  const strike = battle.events.find((e) => e.type === 'strike');
  return {
    battle,
    lastMove: carried(lastMove, strike?.use ?? null, before),
    beats: pace === 0 ? [] : beatsOf(battle, side, before, motionReduced(), lastMove, nextBoard && closed !== null ? closed : battle.game, brief),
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

const NO_STATS: BattleStats = { moves: 0, damage: 0, best: 0 };

/** Refaz a luta salva, com a contagem dela; se alguma ação não valer mais, começa do início. */
function restore(start: BattleState, saved: readonly BattleAction[]): readonly [BattleState, readonly BattleAction[], BattleStats] {
  try {
    let [battle, stats] = [start, NO_STATS];
    for (const action of saved) {
      battle = act(battle, action);
      const hits = hitsIn(battle.events).map((h) => h.damage);
      stats = { moves: stats.moves + (action.by === 'player' ? 1 : 0), damage: hits.reduce((a, b) => a + b, stats.damage), best: Math.max(stats.best, ...hits) };
    }
    return [battle, saved, stats];
  } catch {
    return [start, [], NO_STATS];
  }
}

export function useBattle({ loadout, config, purse, seed, ai, engine = battleEngine, pace = 1, brief = false, saved = [], onAct }: BattleOptions): BattleSession {
  const [[opening, past, counted]] = useState(() => restore(engine.start(loadout, seed, config, purse), saved));
  const log = useRef(past);
  const note = useCallback((action: BattleAction) => {
    log.current = [...log.current, action];
    onAct?.(log.current);
  }, [onAct]);
  const [view, setView] = useState<View>(() => ({
    battle: opening,
    lastMove: null,
    mine: [],
    boss: [],
    beats: [],
    step: 0,
    interlude: false,
    mineStep: 0,
    lifeBefore: 0,
    closing: null,
    stats: counted,
  }));
  const [aiError, setAiError] = useState(false);
  const [foe, setFoe] = useState<FoeMove | null>(null);
  /** Adianta a espera da cena do inimigo. */
  const hurry = useRef<(() => void) | null>(null);
  const requestId = useRef(REQUEST_BASE);
  const { battle } = view;
  const bossTurn = battle.status === 'fighting' && battle.game.player === 2;

  const { beats, step } = view;
  const [cursor, setCursor] = useState({ step: 0, at: 0 });
  const at = cursor.step === step ? cursor.at : 0;
  const beat = beats[at] ?? null;
  const playing = beat !== null;
  /** O dano da ação do jogador só aparece quando a conta chega nele. */
  const pending = playing && step === view.mineStep && !beats.slice(0, at).some((b) => b.frame !== null);
  const frame = beat?.frame ?? null;

  useEffect(() => {
    if (beat === null) return;
    const timer = setTimeout(() => setCursor({ step, at: at + 1 }), beatMs(beat, pace));
    return () => clearTimeout(timer);
  }, [beat, at, step, pace]);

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
        const { move: thought } = await ai.request({
          id: requestId.current++,
          state: battle.game,
          difficulty: thinkingOf(battle),
          seed: seed + battle.game.moveCount,
        });
        if (!alive) return;
        if (thought === null) throw new Error('IA sem lance');
        const move = foeMove(battle, thought, seed);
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
        note({ by: 'boss', ...move });
        setView((v) => advance(v, next, 'boss', move, game, game, pace, brief));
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
  }, [ai, aiError, battle, bossTurn, brief, engine, note, pace, playing, seed]);

  /** Estado em que já se agiu: o segundo toque do mesmo instante não vale. */
  const acted = useRef<BattleState | null>(null);
  const ahead = owed(beats, at, battle.events);

  const myTurn = battle.status === 'fighting' && battle.game.player === 1 && !view.interlude && !playing;

  const play = useCallback(
    (move: Move) => {
      if (!myTurn || acted.current === battle) return;
      acted.current = battle;
      const game = applyMove(battle.game, move);
      note({ by: 'player', ...move });
      setView((v) => (v.battle === battle ? advance(v, engine.playMove(battle, move), 'mine', move, game, game, pace, brief) : v));
    },
    [battle, brief, engine, myTurn, note, pace],
  );
  const technique = useCallback(
    (use: TechniqueUse) => {
      if (!myTurn || acted.current === battle || !engine.canUse(battle, use)) return;
      acted.current = battle;
      note({ by: 'technique', use });
      setView((v) => (v.battle === battle ? advance(v, engine.useTechnique(battle, use), 'mine', null, battle.game, engine.previewTechnique(battle, use), pace, brief) : v));
    },
    [battle, brief, engine, myTurn, note, pace],
  );

  return {
    ...view,
    aiError,
    myTurn,
    playing,
    scene: beat?.scene ?? null,
    phase: beat?.phase ?? null,
    frame,
    shownBossLife: frame !== null ? (frame.left ?? view.lifeBefore) : pending && step > 0 ? view.lifeBefore : battle.bossLife - ahead.healed,
    shownPlayerLife: Math.min(battle.config.playerLife, battle.playerLife + hurtAhead(beats, at)),
    shownPurse: battle.purse + ahead.stolen,
    foe,
    skip: () => (playing ? setCursor({ step, at: nextPart(beats, at) }) : hurry.current?.()),
    play,
    technique,
    resume: useCallback(() => setView((v) => ({ ...v, interlude: false, closing: null, lastMove: null })), []),
    retryAi: useCallback(() => setAiError(false), []),
  };
}
