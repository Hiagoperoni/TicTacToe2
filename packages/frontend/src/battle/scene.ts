/**
 * Roteiro da luta (SPEC-027 §2.3): cada ação vira uma fila de batidas. Primeiro o poder em cena,
 * depois a conta do golpe e, se o inimigo caiu, a derrota dele. Aqui só há tempo e ordem;
 * quem desenha é `fx/`.
 */

import type { BattleEvent, BattleState, StrikePlan, TechniqueUse } from '@ttt/shared/contracts';
import { boardOrigins, cellOrigins } from '@ttt/shared/battle/techniques';
import type { GameState, Move } from '@ttt/shared/domain';
import { hitFrames, type HitFrame } from './sequence';

export type SceneId = StrikePlan['id'] | 'rush' | 'greed' | 'defeat';
/** `banner`: o nome do poder. `cast`: ainda o tabuleiro de antes. `act`: já o de depois, caindo. */
export type ScenePhase = 'banner' | 'cast' | 'act';

export interface Scene {
  readonly id: SceneId;
  readonly by: 'me' | 'foe';
  /** `null` quando nada muda no tabuleiro. */
  readonly use: StrikePlan | null;
  /** Tabuleiro antes do poder. */
  readonly before: GameState;
}

export interface Beat {
  readonly ms: number;
  readonly frame: HitFrame | null;
  readonly scene: Scene | null;
  readonly phase: ScenePhase | null;
}

export const BANNER_MS = 620;
/** Tempo de cada poder. O do inimigo tem mais preparo: é quando o objeto dele entra em cena. */
export const FOE_CAST_MS = 900;
export const SCENE_MS: Readonly<Record<SceneId, { readonly cast: number; readonly act: number }>> = {
  invert: { cast: 420, act: 720 },
  rotate: { cast: 320, act: 980 },
  shuffle: { cast: 320, act: 1_080 },
  gravity: { cast: 320, act: 820 },
  swap: { cast: 340, act: 1_080 },
  carousel: { cast: 340, act: 1_160 },
  tear: { cast: 620, act: 560 },
  detour: { cast: 60, act: 760 },
  nibble: { cast: 1_250, act: 420 },
  redirect: { cast: 760, act: 560 },
  erase: { cast: 1_250, act: 460 },
  rush: { cast: 860, act: 0 },
  greed: { cast: 980, act: 0 },
  defeat: { cast: 900, act: 1_250 },
};
/** Com movimento reduzido fica só a faixa com o nome, parada. */
const STILL_MS = 1_100;

const OWN: ReadonlySet<SceneId> = new Set(['nibble', 'redirect', 'erase', 'rush', 'greed', 'defeat']);
export const castMs = ({ id, by }: Scene): number => SCENE_MS[id].cast + (by === 'foe' && !OWN.has(id) ? FOE_CAST_MS : 0);

function sceneBeats(scene: Scene, still: boolean): Beat[] {
  const beat = (phase: ScenePhase, ms: number): Beat => ({ ms, phase, scene, frame: null });
  if (scene.id === 'defeat') return still ? [] : [beat('cast', SCENE_MS.defeat.cast), beat('act', SCENE_MS.defeat.act)];
  if (still) return [beat('banner', STILL_MS)];
  const { act } = SCENE_MS[scene.id];
  return [beat('banner', BANNER_MS), beat('cast', castMs(scene)), ...(act > 0 ? [beat('act', act)] : [])];
}

function scenesIn(events: readonly BattleEvent[], before: GameState): Scene[] {
  return events.flatMap((e): Scene[] => {
    if (e.type === 'techniqueUsed') return [{ id: e.use.id, by: 'me', use: e.use, before }];
    if (e.type === 'goldStolen') return [{ id: 'greed', by: 'foe', use: null, before }];
    if (e.type !== 'strike') return [];
    if (e.kind === 'rush') return [{ id: 'rush', by: 'foe', use: null, before }];
    return e.use === null ? [] : [{ id: e.use.id, by: 'foe', use: e.use, before }];
  });
}

/** `before` é o tabuleiro depois da peça e antes do poder. */
export function beatsOf(battle: BattleState, side: 'mine' | 'boss', before: GameState, still: boolean): readonly Beat[] {
  const frames = side === 'mine' ? hitFrames(battle.events) : [];
  return [
    ...scenesIn(battle.events, before).flatMap((s) => sceneBeats(s, still)),
    ...frames.map((frame): Beat => ({ ms: frame.ms, frame, scene: null, phase: null })),
    ...(battle.status === 'won' ? sceneBeats({ id: 'defeat', by: 'foe', use: null, before }, still) : []),
  ];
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
  if (use.id === 'erase' || use.id === 'tear' || (use.id === 'nibble' && use.cell === move.cell)) return null;
  const cells = use.id === 'nibble' || use.id === 'redirect' ? null : cellOrigins(before, use as TechniqueUse);
  return cells === null ? move : { ...move, cell: cells.indexOf(move.cell) };
}
