/** Atores que trocam de pose no meio do caminho (SPEC-030 §2.4). */

import { HERO_BODY, type BodyPose } from '../../characters/hero-body';
import type { EnemyPose, Sprite } from '../../characters/types';
import { track, type Mid, type Part, type Spot } from './skit';

/** Pose e, a partir dela, o mesmo que um `Mid`. */
export type Cue<P extends string = string> = readonly [pose: P, ...mid: Mid];
interface Ends {
  readonly home?: boolean;
  readonly back?: boolean;
}

/** Espaço entre os dois quadros da troca: uma pose apaga e a outra acende sem se misturarem. */
const CUT = 0.0004;

/** Um caminho por pose: todas andam juntas, e só a da vez aparece. */
export function acted<P extends string>(s: Spot, poses: readonly P[], cues: readonly Cue<P>[], ends: Ends = {}): Keyframe[][] {
  const path = track(s, cues.map(([, ...mid]) => mid as Mid), ends);
  const names = [...(ends.home === true ? [cues[0]![0]] : []), ...cues.map(([pose]) => pose), ...(ends.back === true ? [cues.at(-1)![0]] : [])];
  return poses.map((pose) =>
    path.flatMap((frame, i) => {
      const [on, was] = [names[i] === pose, i > 0 && names[i - 1] === pose];
      const shown = { ...frame, opacity: on ? frame['opacity'] : 0 } as Keyframe;
      return i === 0 || on === was ? [shown] : [{ ...frame, offset: (frame['offset'] as number) - CUT, opacity: was ? frame['opacity'] : 0 } as Keyframe, shown];
    }),
  );
}

export const heroParts = (poses: readonly BodyPose[]): Part[] => poses.map((pose) => ({ palette: HERO_BODY.palette, poses: { item: HERO_BODY.poses[pose] } }));
export const foeParts = (sprite: Sprite<EnemyPose>, poses: readonly EnemyPose[]): Part[] => poses.map((pose) => ({ palette: sprite.palette, poses: { item: sprite.poses[pose] } }));

/** O mesmo palco, com a Dona Ana saindo do retrato dela. */
export const hers = (s: Spot): Spot => ({ ...s, home: s.ana ?? s.home });

/** Repete duas poses no mesmo lugar: manivela, comemoração, risada. */
export function loop<P extends string>(a: P, b: P, from: number, to: number, times: number, at: (i: number) => readonly [dx: number, dy: number, turn?: number, sx?: number, sy?: number]): Cue<P>[] {
  return Array.from({ length: times }, (_, i): Cue<P> => [i % 2 === 0 ? a : b, from + ((to - from) * i) / Math.max(1, times - 1), ...at(i)]);
}
