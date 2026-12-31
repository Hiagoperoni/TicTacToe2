/**
 * Tudo o que se mexe por cima da luta (SPEC-027 §2.3): a faixa com o nome do poder, o objeto do
 * chefe, a poeira e a derrota. É decoração: quem narra é o avisador, e sem animação o jogo segue igual.
 */

import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react';
import type { BattleEvent, EnemyId, FoeRank, TechniqueId } from '@ttt/shared/contracts';
import { TECHNIQUE_IDS } from '@ttt/shared/contracts';
import { isBoardResolved, type GameState } from '@ttt/shared/domain';
import { PixelSprite } from '../../characters/PixelSprite';
import type { EnemyPose, Sprite } from '../../characters/types';
import { useT } from '../../i18n/use-i18n';
import { ItemIcon } from '../../items/ItemIcon';
import { motionReduced } from '../../platform/motion';
import { bannerPace, castMs, defeatMs, type Scene } from '../scene';
import type { BattleSession } from '../use-battle';
import { ELEMENT } from './bits';
import { Crew, type Box } from './crew';
import { Debris } from './debris';
import { deathOf } from './deaths';
import { foeCast, solid, spotlight } from './foe-cast';
import { HeroFx } from './HeroFx';
import { HIT } from './hurt-kit';
import { hurtOf } from './hurts';
import { actMoves, castMoves, closeMoves, impactMs } from './moves';
import { ACTS, PROP } from './props';
import { Puppet } from './Puppet';
import { scarOf, type ScarKind } from './scars';
import { BLOT_FALL, BLOT_WIN, ELITE_FALL, FALL_SCORE, WIN_SCORE, playScore } from './score';
import { RIGID, deathSpot, hurtSpot, playSkit, type Spot } from './skit';
import { FLOOR_KEY, troupe } from './troupe';
import { winOf } from './wins';

const isTechnique = (id: string): id is TechniqueId => (TECHNIQUE_IDS as readonly string[]).includes(id);

export function PowerBanner({ scene, enemy, sprite, pace }: { readonly pace: number; readonly scene: Scene; readonly enemy: EnemyId; readonly sprite: Sprite<EnemyPose> }) {
  const t = useT();
  const technique = isTechnique(scene.id) ? scene.id : null;
  const mine = scene.by === 'me' && technique !== null;
  return (
    <div className="power-banner" data-by={scene.by} data-testid="power-banner" aria-hidden="true" style={{ '--pace': bannerPace(pace) } as CSSProperties}>
      {mine ? <ItemIcon id={technique} /> : <PixelSprite sprite={sprite} pose="idle" className="power-banner__face" />}
      <p>
        <strong>{mine ? t(`technique.${technique}.name`) : t(`power.${enemy}`)}</strong>
        {!mine && technique !== null ? <small>{t(`technique.${technique}.name`)}</small> : null}
      </p>
    </div>
  );
}

export interface BattleFxProps {
  readonly session: BattleSession;
  readonly stage: RefObject<HTMLElement>;
  /** Tabuleiro que está na tela agora. */
  readonly game: GameState;
  /** Muda quando começa um tabuleiro novo. */
  readonly boardKey: number;
  readonly enemy: EnemyId;
  readonly rank: FoeRank;
  readonly sprite: Sprite<EnemyPose>;
  readonly pace: number;
  /** Vida cheia do inimigo: mede o tamanho do golpe. */
  readonly bossLife: number;
  /** O tabuleiro na tela é só a prévia de uma técnica: nada caiu de verdade. */
  readonly quiet: boolean;
  /** Marca nova no tabuleiro: fica até o fim da luta. */
  readonly onScar?: (kind: ScarKind, u: number, v: number, r: number) => void;
}

const closedIn = (game: GameState): number[] => Array.from({ length: 9 }, (_, b) => b).filter((b) => isBoardResolved(game, b));
const amount = (events: readonly BattleEvent[], type: 'playerHit' | 'goldStolen'): number => events.reduce((n, e) => n + (e.type === type ? e.amount : 0), 0);

export function BattleFx({ session, stage, game, boardKey, enemy, rank, sprite, pace, bossLife, quiet, onScar }: BattleFxProps) {
  const { scene, phase, foe, step, mineStep, lastMove, frame, playing, boss, beats } = session;
  const layer = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const prop = useRef<HTMLDivElement>(null);
  const star = useRef<HTMLDivElement>(null);
  const cast = useRef<HTMLDivElement>(null);
  const dim = useRef<HTMLDivElement>(null);
  const ground = useRef<HTMLCanvasElement>(null);
  const debris = useRef<Debris | null>(null);
  const closed = useRef({ boardKey, boards: closedIn(game) });
  const [gone, setGone] = useState(false);
  const live = pace > 0 && !motionReduced();
  const bit = ELEMENT[enemy];

  /** Equipe da vez; `null` quando não há o que animar. */
  const hire = (): Crew | null => {
    if (!live || stage.current === null || layer.current === null || canvas.current === null) return null;
    debris.current ??= new Debris(canvas.current);
    return new Crew(stage.current, layer.current, debris.current, pace, onScar ?? null);
  };
  const near = (crew: Crew, selector: string): Box | null => {
    const el = layer.current?.parentElement?.querySelector(selector);
    return el ? crew.box(el) : null;
  };

  const room = (): Spot['room'] => ({ w: layer.current?.clientWidth ?? 0, h: layer.current?.clientHeight ?? 0 });
  /** O desfecho: `fall` é a derrota dele; `end`, o que sobra; `win`, a dela. */
  const lose = (crew: Crew, scene: Scene, part: 'fall' | 'end' | 'win'): void => {
    const home = near(crew, '.boss__face');
    if (home === null) return;
    const ms = defeatMs(scene)[part === 'end' ? 'act' : 'cast'];
    const ana = near(crew, '.me__face');
    const spot: Spot = { ...deathSpot(home, crew.box(crew.board()), room(), ms), ...(ana === null ? {} : { ana }) };
    if (part === 'end') setGone(true);
    else spotlight(crew, dim.current, spot.at, spot.w * 1.5, ms, 0.97);
    playSkit(crew, part === 'win' ? winOf(enemy, rank) : deathOf(enemy, rank)[part], spot, sprite, cast.current);
    const falls = rank === 'minion' ? BLOT_FALL : rank === 'elite' ? ELITE_FALL : FALL_SCORE[enemy];
    playScore(crew, part === 'win' ? (rank === 'boss' ? WIN_SCORE[enemy] : BLOT_WIN) : falls[part === 'end' ? 1 : 0], ms);
  };

  useLayoutEffect(() => {
    troupe.setGround(ground.current);
    return () => {
      troupe.setGround(null);
      debris.current?.dispose();
    };
  }, []);

  // O poder em cena.
  useLayoutEffect(() => {
    const crew = scene === null ? null : hire();
    if (scene === null || crew === null || phase === 'banner') return;
    if (phase === 'act') {
      if (scene.id === 'defeat') lose(crew, scene, 'end');
      else actMoves(crew, scene, game);
      return () => crew.cancel();
    }
    if (scene.id === 'defeat' || scene.id === 'lost') {
      lose(crew, scene, scene.id === 'lost' ? 'win' : 'fall');
      return () => crew.cancel();
    }
    if (scene.by !== 'foe') castMoves(crew, scene);
    else {
      const find = (selector: string): Element | null => layer.current?.parentElement?.querySelector(selector) ?? null;
      if (star.current !== null) delete star.current.dataset[FLOOR_KEY];
      foeCast(crew, scene, { enemy, rank, coins: amount(boss, 'goldStolen'), layer: layer.current!, star: star.current, prop: prop.current, dim: dim.current, face: find('.boss__face'), ana: find('.me__face'), purse: find('.me__gold') });
    }
    const mark = scarOf(scene);
    if (mark !== null) crew.after(castMs(scene) * mark.when, () => crew.scar(mark.kind, crew.box((mark.board === null ? null : crew.quadrant(mark.board)) ?? crew.board()), mark.r));
    return () => crew.cancel();
  }, [scene, phase]);

  // Quadrante que fechou agora: carimbo pesado. Os que só mudaram de lugar não contam.
  useLayoutEffect(() => {
    const now = closedIn(game);
    const { boards, boardKey: was } = closed.current;
    closed.current = { boardKey, boards: now };
    const fresh = quiet || was !== boardKey || scene?.id === 'swap' || scene?.id === 'carousel' ? [] : now.filter((b) => !boards.includes(b));
    const crew = fresh.length === 0 ? null : hire();
    if (crew === null) return;
    fresh.forEach((board) => closeMoves(crew, board, phase === 'act' ? impactMs(scene) : 60));
  }, [game]);

  // Toda peça que cai levanta poeira.
  const placed = foe?.landed === true ? foe.move : step === mineStep && step > 0 ? lastMove : null;
  useLayoutEffect(() => {
    const crew = placed === null ? null : hire();
    if (placed === null || crew === null) return;
    const cell = crew.cell(placed.board, placed.cell);
    crew.after(130, () => crew.slam(cell, foe === null ? 0.3 : 0.8));
    return () => crew.cancel();
  }, [placed]);

  // O dano sai do quadrante e acerta o chefe; na Professora, a caneta corta a jogada repetida.
  useLayoutEffect(() => {
    const crew = frame === null ? null : hire();
    if (frame === null || crew === null) return;
    const from = frame.hit.board === null ? null : crew.quadrant(frame.hit.board);
    const face = near(crew, '.boss__face');
    const { x, y } = crew.box(from ?? crew.board());
    if (frame.landed) {
      if (face !== null) {
        const spot = hurtSpot(face, crew.box(crew.board()), room(), frame.ms, Math.min(1, frame.hit.damage / (bossLife * 0.25)));
        crew.debris.stream('ink', { x, y }, spot.at, 14, frame.ms * 0.22, 5);
        crew.after(frame.ms * HIT, () => {
          crew.debris.ring(spot.at, spot.w * 0.55, 'r');
          crew.shake(1.2 + spot.power * 2.6);
        });
        playSkit(crew, hurtOf(enemy, rank), spot, sprite, cast.current);
      }
      if (frame.hit.kind === 'execution') {
        for (let b = 0; b < 9; b++) if (((game.macroX >> b) & 1) === 1) crew.debris.burst('spark', crew.box(crew.quadrant(b) ?? crew.board()), 12, 4, b * 40);
        crew.shake(5);
        crew.after(frame.ms * HIT, () => crew.scar('crack', crew.box(crew.board()), 0.3));
      }
      return () => crew.cancel();
    }
    if (frame.hit.steps[frame.shown - 1]?.source !== 'repeat' || from === null || face === null) return;
    const to = crew.box(from);
    const act = ACTS.professora({ home: face, to, size: to.w, star: to.w });
    if (prop.current !== null) prop.current.style.width = `${to.w * act.scale}px`;
    crew.play(prop.current, solid(act.frames), frame.ms, { fill: 'forwards' });
    // O corte fica à vista, de fora a fora.
    crew.debris.draw([{ x: to.x - to.w * 0.5, y: to.y + to.h * 0.45 }, { x: to.x + to.w * 0.5, y: to.y - to.h * 0.45 }], 'r', frame.ms * 0.36, 4, frame.ms * 0.27, 24);
    crew.after(frame.ms * 0.6, () => crew.shake(2.4));
    act.drops.forEach((k, i) => crew.after(frame.ms * k, () => crew.debris.burst('chalk', { x: to.x + (i - 1) * to.w * 0.3, y: to.y - (i - 1) * to.w * 0.3 }, 10, 2.4)));
    return () => crew.cancel();
  }, [frame]);

  // Dano no lance dele (a Borracha), fora da conta: só os pedaços saltam do retrato.
  useLayoutEffect(() => {
    const crew = playing || !boss.some((e) => e.type === 'bossHit') ? null : hire();
    const face = crew === null ? null : near(crew, '.boss__face');
    if (crew !== null && face !== null) crew.debris.burst(rank === 'boss' ? bit : 'ink', face, 16, 4);
  }, [step, playing]);

  // Vida perdida: os pedaços do inimigo voam do tabuleiro até a Dona Ana.
  useLayoutEffect(() => {
    if (playing || amount(boss, 'playerHit') === 0 || beats.some((b) => b.scene?.hurt !== undefined)) return; // o ataque já mostrou
    const crew = hire();
    const [me, from] = crew === null ? [null, null] : [near(crew, '.me__face'), lastMove === null ? crew.board() : (crew.quadrant(lastMove.board) ?? crew.board())];
    if (crew === null || me === null || from === null) return;
    crew.debris.stream(rank === 'boss' ? bit : 'ink', crew.box(from), me, 12, 340, 18);
    crew.shake(2.4);
  }, [step, playing]);

  const falling = scene?.id === 'defeat' || scene?.id === 'lost';
  const hurting = frame?.landed === true;
  /** Número por partes que está no palco: a pancada, a derrota ou o que sobrou dela. */
  const act = !live ? null : hurting ? 'hurt' : falling ? (scene?.id === 'lost' ? 'win' : phase === 'act' ? 'end' : 'fall') : null;
  const parts = useMemo(() => (act === null ? [] : (act === 'hurt' ? hurtOf(enemy, rank) : act === 'win' ? winOf(enemy, rank) : deathOf(enemy, rank)[act]).parts(sprite)), [act, enemy, rank, sprite]);
  const slashing = frame?.hit.steps[frame.shown - 1]?.source === 'repeat' && !frame.landed;
  const acting = scene?.by === 'foe' && phase === 'cast' && !falling;
  return (
    <>
      <div ref={layer} className="battle-fx" aria-hidden="true" data-testid="battle-fx" data-scene={scene?.id} data-phase={phase ?? undefined} data-gone={gone ? 'true' : undefined} data-star={live && (acting || hurting) ? 'true' : undefined}>
        <div ref={dim} className="fx-dim" />
        <canvas ref={ground} className="battle-fx__ground" />
        <canvas ref={canvas} className="battle-fx__bits" />
        <div ref={star} className="fx-star" hidden={!live || !acting}>
          <Puppet sprite={sprite} pose="idle" />
          <Puppet sprite={sprite} pose="cast" />
        </div>
        <div ref={prop} key={acting ? 'act' : slashing ? 'slash' : 'none'} className="fx-prop" hidden={!live || !(acting || slashing)}>
          <Puppet sprite={PROP[enemy]} pose="item" soft={0.25} />
        </div>
        <div ref={cast} key={act} className="fx-cast" data-act={act ?? undefined}>
          {parts.map((part, i) => (
            <div key={i} className="fx-part">
              <Puppet sprite={part} pose="item" soft={part.poses.item.length === RIGID.body ? 1 : part.poses.item.length === RIGID.foe ? 0.7 : 0.15} />
            </div>
          ))}
        </div>
        <HeroFx session={session} sprite={sprite} live={live} power={frame === null ? 0.4 : Math.min(1, frame.hit.damage / (bossLife * 0.25))} hire={hire} near={near} room={room} />
      </div>
      {scene !== null && phase === 'banner' ? <PowerBanner pace={pace} scene={scene} enemy={enemy} sprite={sprite} /> : null}
    </>
  );
}
