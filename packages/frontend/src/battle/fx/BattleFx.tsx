/**
 * Tudo o que se mexe por cima da luta (SPEC-027 §2.3): a faixa com o nome do poder, o objeto do
 * chefe, a poeira e a derrota. É decoração: quem narra é o avisador, e sem animação o jogo segue igual.
 */

import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { BattleEvent, EnemyId, FoeRank, TechniqueId } from '@ttt/shared/contracts';
import { TECHNIQUE_IDS } from '@ttt/shared/contracts';
import { isBoardResolved, type GameState } from '@ttt/shared/domain';
import { PixelSprite } from '../../characters/PixelSprite';
import type { EnemyPose, Sprite } from '../../characters/types';
import { useT } from '../../i18n/use-i18n';
import { ItemIcon } from '../../items/ItemIcon';
import { motionReduced } from '../../platform/motion';
import { castMs, type Scene } from '../scene';
import type { BattleSession } from '../use-battle';
import { CRUMBS, ELEMENT } from './bits';
import { Crew } from './crew';
import { Debris, type Point } from './debris';
import { BLOT_FALL, FALLS, SHAKES, fallFrames } from './defeat';
import { actMoves, castMoves, closeMoves, impactMs } from './moves';
import { ACTS, PROP } from './props';

const isTechnique = (id: string): id is TechniqueId => (TECHNIQUE_IDS as readonly string[]).includes(id);

export function PowerBanner({ scene, enemy, sprite }: { readonly scene: Scene; readonly enemy: EnemyId; readonly sprite: Sprite<EnemyPose> }) {
  const t = useT();
  const technique = isTechnique(scene.id) ? scene.id : null;
  const mine = scene.by === 'me' && technique !== null;
  return (
    <div className="power-banner" data-by={scene.by} data-testid="power-banner" aria-hidden="true">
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
  /** O tabuleiro na tela é só a prévia de uma técnica: nada caiu de verdade. */
  readonly quiet: boolean;
}

/** Sem isto o navegador apagaria o objeto aos poucos desde o começo, e não só na saída. */
const solid = (frames: Keyframe[]): Keyframe[] => frames.map((f) => ({ opacity: 1, ...f }));
const closedIn = (game: GameState): number[] => Array.from({ length: 9 }, (_, b) => b).filter((b) => isBoardResolved(game, b));
const amount = (events: readonly BattleEvent[], type: 'playerHit' | 'goldStolen'): number => events.reduce((n, e) => n + (e.type === type ? e.amount : 0), 0);

export function BattleFx({ session, stage, game, boardKey, enemy, rank, sprite, pace, quiet }: BattleFxProps) {
  const { scene, phase, foe, step, mineStep, lastMove, frame, playing, boss } = session;
  const layer = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const prop = useRef<HTMLDivElement>(null);
  const debris = useRef<Debris | null>(null);
  const closed = useRef({ boardKey, boards: closedIn(game) });
  const [gone, setGone] = useState(false);
  const live = pace > 0 && !motionReduced();
  const bit = ELEMENT[enemy];

  /** Equipe da vez; `null` quando não há o que animar. */
  const hire = (): Crew | null => {
    if (!live || stage.current === null || layer.current === null || canvas.current === null) return null;
    debris.current ??= new Debris(canvas.current);
    return new Crew(stage.current, layer.current, debris.current, pace);
  };
  const near = (crew: Crew, selector: string): Point | null => {
    const el = layer.current?.parentElement?.querySelector(selector);
    return el ? crew.box(el) : null;
  };

  useLayoutEffect(() => () => debris.current?.dispose(), []);

  // O poder em cena.
  useLayoutEffect(() => {
    const crew = scene === null ? null : hire();
    if (scene === null || crew === null || phase === 'banner') return;
    if (phase === 'act') {
      if (scene.id !== 'defeat') actMoves(crew, scene, game);
      else {
        const [center, { how }] = [crew.box(crew.board()), rank === 'boss' ? FALLS[enemy] : BLOT_FALL];
        const width = Math.min(center.w * 0.5, 170);
        crew.debris.breakup(sprite.poses.hit, center, width, how);
        crew.debris.burst(rank === 'boss' ? bit : 'ink', center, rank === 'boss' ? 34 : 26, 5.5);
        if (rank === 'boss') crew.debris.burst(bit, center, 22, 4, 260);
        crew.debris.dust({ x: center.x, y: center.y + width * 0.45 }, width * 1.4, 22);
        crew.shake(4);
        setGone(true);
      }
      return () => crew.cancel();
    }
    const home = near(crew, '.boss__face');
    const ms = castMs(scene);
    if (home !== null && scene.id === 'defeat') {
      const center = crew.box(crew.board());
      crew.play(prop.current, fallFrames(rank === 'boss' ? FALLS[enemy] : BLOT_FALL, home, center), ms, { fill: 'forwards' });
      for (const k of SHAKES) crew.after(ms * k, () => {
        crew.debris.burst(rank === 'boss' ? bit : 'ink', center, 7, 4);
        crew.shake(1.4);
      });
      return () => crew.cancel();
    }
    castMoves(crew, scene);
    if (home === null || scene.by !== 'foe') return () => crew.cancel();
    const { use } = scene;
    const target = use === null || !('board' in use) ? crew.board() : use.id === 'nibble' ? crew.cell(use.board, use.cell) : crew.quadrant(use.board);
    const purse = near(crew, '.me__gold');
    if (target === null) return () => crew.cancel();
    const to = crew.box(target);
    const act = ACTS[enemy]({ home, to, size: to.w });
    // No tabuleiro inteiro o objeto não precisa cobrir tudo.
    const width = to.w * act.scale * (target === crew.board() ? 0.5 : 1);
    if (prop.current !== null) prop.current.style.width = `${width}px`;
    crew.play(prop.current, solid(act.frames), ms, { fill: 'forwards' });
    for (const k of act.drops) crew.after(ms * k, () => crew.debris.burst(CRUMBS[enemy] ?? bit, to, enemy === 'espelho' ? 30 : 8, enemy === 'espelho' ? 4.5 : 3));
    if (act.thud !== undefined) crew.after(ms * act.thud, () => crew.slam(prop.current, 1.6));
    if (scene.id === 'greed' && purse !== null) crew.after(ms * 0.2, () => crew.debris.stream('coin', purse, home, 6 + Math.min(10, amount(boss, 'goldStolen') * 2)));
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
      if (face !== null) crew.debris.stream('ink', { x, y }, face, 14, 260, 12);
      if (frame.hit.kind === 'execution') {
        for (let b = 0; b < 9; b++) if (((game.macroX >> b) & 1) === 1) crew.debris.burst('spark', crew.box(crew.quadrant(b) ?? crew.board()), 12, 4, b * 40);
        crew.shake(3.5);
      }
      return () => crew.cancel();
    }
    if (frame.hit.steps[frame.shown - 1]?.source !== 'repeat' || from === null || face === null) return;
    const to = crew.box(from);
    const act = ACTS.professora({ home: face, to, size: to.w });
    if (prop.current !== null) prop.current.style.width = `${to.w * act.scale}px`;
    crew.play(prop.current, solid(act.frames), frame.ms, { fill: 'forwards' });
    act.drops.forEach((k, i) => crew.after(frame.ms * k, () => crew.debris.burst('chalk', { x: to.x + (i - 1) * to.w * 0.3, y: to.y - (i - 1) * to.w * 0.3 }, 10, 2.4)));
    return () => crew.cancel();
  }, [frame]);

  // Vida perdida: os pedaços do inimigo voam do tabuleiro até a Dona Ana.
  useLayoutEffect(() => {
    if (playing || amount(boss, 'playerHit') === 0) return;
    const crew = hire();
    const [me, from] = crew === null ? [null, null] : [near(crew, '.me__face'), lastMove === null ? crew.board() : (crew.quadrant(lastMove.board) ?? crew.board())];
    if (crew === null || me === null || from === null) return;
    crew.debris.stream(rank === 'boss' ? bit : 'ink', crew.box(from), me, 12, 340, 18);
    crew.shake(2.4);
  }, [step, playing]);

  const falling = scene?.id === 'defeat' && phase === 'cast';
  const slashing = frame?.hit.steps[frame.shown - 1]?.source === 'repeat' && !frame.landed;
  const acting = scene?.by === 'foe' && phase === 'cast' && !falling;
  return (
    <>
      <div ref={layer} className="battle-fx" aria-hidden="true" data-testid="battle-fx" data-scene={scene?.id} data-phase={phase ?? undefined} data-gone={gone ? 'true' : undefined}>
        <canvas ref={canvas} className="battle-fx__bits" />
        <div ref={prop} key={falling ? 'fall' : acting ? 'act' : slashing ? 'slash' : 'none'} className={`fx-prop${falling ? ' fx-prop--fall' : ''}`} hidden={!live || !(falling || acting || slashing)}>
          {falling ? <PixelSprite sprite={sprite} pose="hit" /> : <PixelSprite sprite={PROP[enemy]} pose="item" />}
        </div>
      </div>
      {scene !== null && phase === 'banner' ? <PowerBanner scene={scene} enemy={enemy} sprite={sprite} /> : null}
    </>
  );
}
