/**
 * A Dona Ana em cena (SPEC-030 §2.4): arma o golpe enquanto a conta corre, acerta no dano, trabalha
 * em cada técnica e leva a pancada quando o chefe fecha um quadrante. As passivas entram junto.
 */

import { useLayoutEffect, useRef } from 'react';
import type { TechniqueId } from '@ttt/shared/contracts';
import { TECHNIQUE_IDS } from '@ttt/shared/contracts';
import { ITEM_ART, type ItemId } from '../../items/ItemIcon';
import { SCENE_MS, castMs } from '../scene';
import { SEQUENCE_MS, stepMs } from '../sequence';
import type { BattleSession } from '../use-battle';
import type { Box, Crew } from './crew';
import { CRAFTS, OUCH, heroHit, heroWindup } from './hero-acts';
import { playTrick } from './passives';
import { Puppet } from './Puppet';
import { BLAST_SCORE, CRAFT_SCORE, HIT_SCORE, OUCH_SCORE, WINDUP_SCORE, playScore, type Score } from './score';
import { RIGID, hurtSpot, playSkit, type Skit, type Spot } from './skit';
import type { EnemyPose, Sprite } from '../../characters/types';

const isTechnique = (id: string): id is TechniqueId => (TECHNIQUE_IDS as readonly string[]).includes(id);
interface Number {
  readonly key: string;
  readonly skit: Skit;
  readonly ms: number;
  readonly score: Score;
}

/** O que ela está fazendo agora. A chave muda quando começa outro número. */
export function numberOf({ scene, frame, step }: Pick<BattleSession, 'scene' | 'frame' | 'step'>, phase: BattleSession['phase']): Number | null {
  if (frame !== null) {
    if (frame.hit.kind === 'tie') return null;
    if (frame.landed) return { key: `hit-${step}-${frame.dealt}`, skit: heroHit(frame.hit.kind)!, ms: SEQUENCE_MS.land, score: frame.hit.kind === 'blast' ? BLAST_SCORE : HIT_SCORE[frame.hit.kind] };
    return { key: `wind-${step}-${frame.dealt}`, skit: heroWindup, score: WINDUP_SCORE, ms: frame.hit.steps.reduce((n, s, i) => n + (s.source === 'repeat' ? SEQUENCE_MS.slash : stepMs(i)), 0) };
  }
  if (scene === null || phase === 'banner' || phase === null) return null;
  if (scene.by === 'me' && isTechnique(scene.id)) return { key: `craft-${step}-${scene.id}`, skit: CRAFTS[scene.id], score: CRAFT_SCORE[scene.id], ms: castMs(scene) + SCENE_MS[scene.id].act };
  return (scene.hurt ?? 0) > 0 ? { key: `ouch-${step}-${scene.id}`, skit: OUCH, score: OUCH_SCORE, ms: castMs(scene) } : null;
}

export interface HeroFxProps {
  readonly session: BattleSession;
  readonly sprite: Sprite<EnemyPose>;
  readonly live: boolean;
  readonly power: number;
  readonly hire: () => Crew | null;
  readonly near: (crew: Crew, selector: string) => Box | null;
  readonly room: () => Spot['room'];
}

const NO_PARTS: ReturnType<Skit['parts']> = [];

export function HeroFx({ session, sprite, live, power, hire, near, room }: HeroFxProps) {
  const { frame, scene, phase } = session;
  const cast = useRef<HTMLDivElement>(null);
  const item = useRef<HTMLDivElement>(null);
  const now = live ? numberOf(session, phase) : null;
  const parts = useParts(now, sprite);

  useLayoutEffect(() => {
    const crew = now === null ? null : hire();
    const ana = crew === null ? null : near(crew, '.me__face');
    if (now === null || crew === null || ana === null) return;
    const board = crew.box(crew.board());
    const use = scene?.use;
    const target = frame !== null ? near(crew, '.boss__face') : use && 'board' in use ? crew.box(crew.quadrant(use.board) ?? crew.board()) : use?.id === 'swap' ? crew.box(crew.quadrant(use.a) ?? crew.board()) : board;
    const spot: Spot = { ...hurtSpot(ana, board, room(), now.ms, 0.25 + power * 0.5), ana, ...(target === null ? {} : { to: target }) };
    playSkit(crew, now.skit, spot, sprite, cast.current);
    playScore(crew, now.score, now.ms, -0.3);
    return () => crew.cancel();
  }, [now?.key]);

  // A passiva da vez, uma por passo da conta.
  const source = frame === null || frame.landed ? null : (frame.hit.steps[frame.shown - 1]?.source ?? null);
  const trick = source !== null && source !== 'base' && source !== 'repeat' ? source : null;
  const art = trick !== null && trick in ITEM_ART ? ITEM_ART[trick as ItemId] : null;
  useLayoutEffect(() => {
    const crew = trick === null || !live ? null : hire();
    const face = crew === null ? null : near(crew, '.me__face');
    if (trick === null || crew === null || face === null || frame === null) return;
    const home = near(crew, `[data-testid="my-${trick}"]`) ?? near(crew, trick === 'chain' ? '.me__chain' : trick === 'velha' ? '.velha' : '.me__relics') ?? face;
    const hand = hurtSpot(face, crew.box(crew.board()), room(), frame.ms, 0.25 + power * 0.5);
    playTrick(crew, trick, item.current, home, { ...hand.at, w: hand.w * 0.5, h: hand.w * 0.5 }, frame.ms);
    return () => crew.cancel();
  }, [frame]);

  return (
    <>
      <div ref={cast} key={now?.key ?? 'none'} className="fx-cast" data-hero={now?.key.split('-')[0]}>
        {parts.map((part, i) => (
          <div key={i} className="fx-part">
            <Puppet sprite={part} pose="item" soft={part.poses.item.length >= RIGID.body ? 1 : 0.25} />
          </div>
        ))}
      </div>
      {art === null || !live ? null : (
        <div ref={item} key={`${now?.key}-${frame?.shown}`} className="fx-part fx-trick" data-testid="fx-trick" data-item={trick}>
          <Puppet sprite={art} pose="item" soft={0.3} />
        </div>
      )}
    </>
  );
}

/** As partes só mudam quando muda o número: o desenho não recomeça a cada quadro da conta. */
function useParts(now: Number | null, sprite: Sprite<EnemyPose>): ReturnType<Skit['parts']> {
  const kept = useRef<{ key: string; parts: ReturnType<Skit['parts']> }>({ key: '', parts: NO_PARTS });
  if (now === null) return NO_PARTS;
  if (kept.current.key !== now.key) kept.current = { key: now.key, parts: now.skit.parts(sprite) };
  return kept.current.parts;
}
