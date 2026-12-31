/**
 * Roteiro da luta (SPEC-027 §2.3): cada ação vira uma fila de batidas. Primeiro o poder em cena,
 * depois a conta do golpe e, se o inimigo caiu, a derrota dele. Aqui só há tempo e ordem;
 * quem desenha é `fx/`.
 */

import type { BattleEvent, BattleState, StrikePlan, TechniqueUse } from '@ttt/shared/contracts';
import { boardOrigins, cellOrigins } from '@ttt/shared/battle/techniques';
import type { GameState, Move } from '@ttt/shared/domain';
import { hitFrames, type HitFrame } from './sequence';

export type SceneId = StrikePlan['id'] | 'rush' | 'greed' | 'claim' | 'defeat' | 'lost';
/** `banner`: o nome do poder. `cast`: ainda o tabuleiro de antes. `act`: já o de depois, caindo. */
export type ScenePhase = 'banner' | 'cast' | 'act';

export interface Scene {
  readonly id: SceneId;
  readonly by: 'me' | 'foe';
  /** `null` quando nada muda no tabuleiro. */
  readonly use: StrikePlan | null;
  /** Tabuleiro antes do poder. */
  readonly before: GameState;
  /** Quadrante que o inimigo acabou de fechar; `null` se foi o tabuleiro ou nada. */
  readonly from?: number | null;
  /** Vida que a Dona Ana perde quando esta cena acabar. */
  readonly hurt?: number;
  /** Derrota de lacaio: acontece a toda hora, então é rápida. */
  readonly brief?: boolean;
}

export interface Beat {
  readonly ms: number;
  readonly frame: HitFrame | null;
  readonly scene: Scene | null;
  readonly phase: ScenePhase | null;
}

export const BANNER_MS = 620;
/** Por mais rápida que seja a luta, o nome do poder precisa dar para ler. */
export const bannerPace = (pace: number): number => Math.max(pace, 450 / BANNER_MS);
/** Quanto a batida dura neste ritmo. */
export const beatMs = (beat: Beat, pace: number): number => beat.ms * (beat.phase === 'banner' && beat.ms === BANNER_MS ? bannerPace(pace) : pace);
/** O chefe salta do retrato e pousa grande no palco (SPEC-028 §2.2); só então age. */
export const LEAD_MS = 440;
/** Tempo de cada poder. O do inimigo tem mais preparo: é o número dele. */
export const FOE_CAST_MS = 1_500;
export const SCENE_MS: Readonly<Record<SceneId, { readonly cast: number; readonly act: number }>> = {
  invert: { cast: 720, act: 720 },
  rotate: { cast: 760, act: 980 },
  shuffle: { cast: 760, act: 1_080 },
  gravity: { cast: 860, act: 820 },
  swap: { cast: 760, act: 1_080 },
  carousel: { cast: 760, act: 1_160 },
  tear: { cast: 900, act: 560 },
  detour: { cast: 700, act: 760 },
  nibble: { cast: 1_750, act: 420 },
  redirect: { cast: 1_500, act: 560 },
  erase: { cast: 1_750, act: 460 },
  paw: { cast: 1_900, act: 640 },
  bomb: { cast: 900, act: 620 },
  lock: { cast: 900, act: 420 },
  blank: { cast: 1_800, act: 420 },
  shine: { cast: 1_900, act: 0 },
  stick: { cast: 1_900, act: 460 },
  haunt: { cast: 2_000, act: 460 },
  press: { cast: 2_000, act: 0 },
  redo: { cast: 1_900, act: 0 },
  rush: { cast: 1_700, act: 0 },
  greed: { cast: 1_800, act: 0 },
  claim: { cast: 1_300, act: 0 },
  defeat: { cast: 2_600, act: 1_500 },
  lost: { cast: 3_000, act: 0 },
};
export const BRIEF_DEFEAT = { cast: 2_100, act: 1_300 } as const;
/** Perder para um lacaio também é rápido. */
export const BRIEF_LOST = { cast: 1_700, act: 0 } as const;
/** Com movimento reduzido fica só a faixa com o nome, parada. */
const STILL_MS = 1_100;

const OWN: ReadonlySet<SceneId> = new Set(['stick', 'haunt', 'press', 'paw', 'blank', 'shine', 'redo', 'nibble', 'redirect', 'erase', 'rush', 'greed', 'claim', 'defeat', 'lost']);
export const defeatMs = ({ id, brief }: Scene): { readonly cast: number; readonly act: number } => (id === 'lost' ? (brief === true ? BRIEF_LOST : SCENE_MS.lost) : brief === true ? BRIEF_DEFEAT : SCENE_MS.defeat);
export const castMs = ({ id, by }: Scene): number => SCENE_MS[id].cast + (by === 'foe' && !OWN.has(id) ? FOE_CAST_MS : 0);

function sceneBeats(scene: Scene, still: boolean): Beat[] {
  const beat = (phase: ScenePhase, ms: number): Beat => ({ ms, phase, scene, frame: null });
  if (scene.id === 'lost') return still ? [] : [beat('cast', defeatMs(scene).cast)];
  if (scene.id === 'defeat') return still ? [] : [beat('cast', defeatMs(scene).cast), beat('act', defeatMs(scene).act)];
  // Fechar quadrante não é poder: vai direto ao ataque, sem faixa.
  if (scene.id === 'claim') return still ? [] : [beat('cast', SCENE_MS.claim.cast)];
  if (still) return [beat('banner', STILL_MS)];
  const { act } = SCENE_MS[scene.id];
  return [beat('banner', BANNER_MS), beat('cast', castMs(scene)), ...(act > 0 ? [beat('act', act)] : [])];
}

/** Anda pelos eventos na ordem, sabendo que tabuleiro está à mostra e onde o inimigo fechou. */
function scenesIn(events: readonly BattleEvent[], before: GameState, after: GameState, last: Move | null): Scene[] {
  const scenes: Scene[] = [];
  let [shown, from] = [before, last?.board ?? null];
  const add = (scene: Omit<Scene, 'before'>): void => void scenes.push({ ...scene, before: shown });
  for (const e of events) {
    if (e.type === 'techniqueUsed' || (e.type === 'strike' && e.use !== null)) {
      const use = e.use!;
      add({ id: use.id, by: e.type === 'strike' ? 'foe' : 'me', use });
      [shown, from] = [after, 'board' in use ? use.board : null];
    } else if (e.type === 'strike') {
      if (e.kind === 'rush') add({ id: 'rush', by: 'foe', use: null });
    } else if (e.type === 'goldStolen') add({ id: 'greed', by: 'foe', use: null, from, hurt: 0 });
    else if (e.type === 'playerHit') {
      // O roubo e a linha no tabuleiro grande ferem junto com o quadrante: um ataque só.
      const open = scenes.at(-1);
      if (open?.hurt !== undefined) scenes[scenes.length - 1] = { ...open, hurt: open.hurt + e.amount };
      else add({ id: 'claim', by: 'foe', use: null, from: e.cause === 'line' ? null : from, hurt: e.amount });
    }
  }
  return scenes;
}

/** `before` é o tabuleiro depois da peça e antes do poder; `after`, o que fica à mostra no fim. */
export function beatsOf(battle: BattleState, side: 'mine' | 'boss', before: GameState, still: boolean, last: Move | null = null, after: GameState = battle.game, brief = false): readonly Beat[] {
  const frames = side === 'mine' ? hitFrames(battle.events) : [];
  return [
    ...scenesIn(battle.events, before, after, last).flatMap((s) => sceneBeats(s, still)),
    ...frames.map((frame): Beat => ({ ms: frame.ms, frame, scene: null, phase: null })),
    ...(battle.status === 'won' ? sceneBeats({ id: 'defeat', by: 'foe', use: null, before: after, brief }, still) : battle.status === 'lost' ? sceneBeats({ id: 'lost', by: 'foe', use: null, before: after, brief }, still) : []),
  ];
}

/** Vida que ainda não caiu na tela: a dos ataques que não terminaram. */
export const hurtAhead = (beats: readonly Beat[], at: number): number => beats.slice(at).reduce((n, b) => n + (b.phase === 'cast' ? (b.scene?.hurt ?? 0) : 0), 0);

/** O que a cena ainda vai mostrar e o motor já fez: vida que o chefe recupera e ouro que ele leva. */
export function owed(beats: readonly Beat[], at: number, events: readonly BattleEvent[]): { readonly healed: number; readonly stolen: number } {
  const ahead = beats.slice(at).flatMap((b) => (b.scene === null ? [] : [b.scene]));
  const redo = ahead.find((s) => s.use?.id === 'redo')?.use;
  return {
    healed: redo?.id === 'redo' ? redo.amount : 0,
    stolen: ahead.some((s) => s.id === 'greed') ? events.reduce((n, e) => n + (e.type === 'goldStolen' ? e.amount : 0), 0) : 0,
  };
}

/** Pular leva à próxima parte do roteiro, não ao fim: a derrota do chefe ainda aparece. */
export function nextPart(beats: readonly Beat[], at: number): number {
  const next = beats.findIndex((b, i) => i > at && b.scene !== beats[at]?.scene);
  return next === -1 ? beats.length : next;
}

/** Onde foi parar a peça do último lance depois que o poder mexeu no tabuleiro. */
export function carried(move: Move | null, use: StrikePlan | null, before: GameState): Move | null {
  if (move === null || use === null) return move;
  const boards = boardOrigins(use);
  if (boards !== null) return { ...move, board: boards.indexOf(move.board) };
  if (!('board' in use) || use.board !== move.board) return move;
  if (use.id === 'paw') return use.cell === move.cell ? { ...move, board: use.to } : move;
  if (use.id === 'erase' || use.id === 'bomb' || use.id === 'tear' || ((use.id === 'nibble' || use.id === 'haunt') && use.cell === move.cell)) return null;
  const cells = use.id === 'nibble' || use.id === 'stick' || use.id === 'haunt' || use.id === 'redirect' || use.id === 'blank' ? null : cellOrigins(before, use as TechniqueUse);
  return cells === null ? move : { ...move, cell: cells.indexOf(move.cell) };
}
