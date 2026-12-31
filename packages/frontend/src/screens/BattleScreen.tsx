/**
 * Tela da luta (SPEC-014 A3): chefe em cima, tabuleiro no meio, você embaixo. O painel
 * tem altura fixa para o tabuleiro não mudar de tamanho quando a mensagem muda.
 */

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { battleEngine } from '@ttt/shared/battle';
import {
  TECHNIQUE_IDS,
  ENEMY_IDS,
  type AiPort,
  type BattleAction,
  type BattleConfig,
  type BattleEngine,
  type BattleLoadout,
  type BattleState,
  type EnemyId,
  type FoeRank,
  type Ink,
  type MobileInputMode,
  type SupplyId,
} from '@ttt/shared/contracts';
import { BattleDialog, bossNews } from '../battle/BattleDialog';
import { BattleHelp } from '../battle/BattleHelp';
import { BossBar, PlayerBar } from '../battle/BattleHud';
import { Entrance } from '../battle/Entrance';
import { FoeActor } from '../battle/FoeActor';
import { News } from '../battle/News';
import { PieceBadge } from '../battle/PieceBadge';
import { BattleFx } from '../battle/fx/BattleFx';
import { Safe } from '../battle/fx/Safe';
import { addScar, type Scar } from '../battle/fx/scars';
import { ScarLayer } from '../battle/fx/ScarLayer';
import { Forecast, NO_OUTLOOK, forecastOf } from '../battle/Forecast';
import { hazardsOf, threatOf } from '../battle/marks';
import { HitCallout } from '../battle/HitCallout';
import { hitsIn } from '../battle/sequence';
import { TechniqueBar, TechniquePicker, pickBoard, techniqueUse, type Picking } from '../battle/TechniqueBar';
import { shownPlan, targetsOf } from '../battle/warning';
import { useBattle } from '../battle/use-battle';
import { useBattleSounds } from '../battle/use-battle-sounds';
import { useBattleAnnouncements } from '../battle/use-battle-announcements';
import { announce } from '../a11y/announcer';
import { focusLost, focusPlay, useScreenFocus } from '../a11y/focus';
import { useFreshTap } from '../a11y/use-fresh-tap';
import { useEscape } from '../a11y/use-escape';
import { FOE_SPRITES } from '../characters/blots';
import { PixelSprite } from '../characters/PixelSprite';
import { enemyPose, heroPose } from '../characters/poses';
import { Coach } from '../lessons/Coach';
import { battleLessons } from '../lessons/lessons';
import { foeAbout, foeName, quadrantName } from '../i18n/names';
import { useT } from '../i18n/use-i18n';
import { AtticScene } from '../pixel/AtticScene';
import { Sheet } from '../pixel/Sheet';
import { frameOf, PLACES } from '../pixel/places/places';
import { battleColors } from '../skins/campaign-colors';
import { motionReduced } from '../platform/motion';
import { useSkin } from '../skins/skin-context';
import { openingTalk } from '../story/lines';
import { useCues } from '../story/use-cues';
import { Board } from '../ui/board';
import { FxCanvas } from '../ui/fx-canvas';
import type { Move } from '@ttt/shared/domain';

export type BattleFeedback = 'move' | 'combo' | 'hit' | 'hurt' | 'strike' | 'technique' | 'invalid' | 'won' | 'lost';

export interface BattleScreenProps {
  readonly enemy: EnemyId;
  /** Lacaio e miniboss são borrões do chefe da ilha (SPEC-023 §2.3). */
  readonly rank?: FoeRank;
  /** Tinta da campanha: a cor das suas peças. */
  readonly ink?: Ink;
  /** "Etapa 2 de 3", à mostra até o primeiro lance. */
  readonly stageName?: string;
  readonly loadout: BattleLoadout;
  readonly config?: BattleConfig;
  /** Materiais desta luta: já estão na `config`; aqui, só para mostrar. */
  readonly supplies?: readonly SupplyId[];
  readonly gold: number;
  readonly seed: number;
  readonly ai: AiPort;
  readonly inputMode: MobileInputMode;
  readonly onBack: () => void;
  /** Luta encerrada: chega antes de a animação final terminar. */
  readonly onEnd: (battle: BattleState) => void;
  /** Conteúdo da janela de fim: renda e próximo passo. */
  readonly result: ReactNode;
  readonly onFeedback?: (event: BattleFeedback, pitch?: number) => void;
  readonly engine?: BattleEngine;
  readonly pace?: number;
  /** Já enfrentou este chefe: ele não se apresenta de novo. */
  readonly known?: boolean;
  /** Escolhe a frase de abertura dos borrões. */
  readonly tale?: number;
  /** A primeira luta de todas. */
  readonly first?: boolean;
  readonly saved?: readonly BattleAction[];
  readonly onAct?: (actions: readonly BattleAction[]) => void;
  readonly epilogue?: ReactNode;
  /** O chefe se apresenta com a tarja (a bancada de cenas dispensa). */
  readonly entrance?: boolean;
}

/** Fração da vida do chefe que faz um golpe ser dos grandes. */
const BIG_HIT = 0.35;

export function BattleScreen({ enemy, rank = 'boss', ink = 1, stageName, loadout, config, supplies = [], gold, seed, ai, inputMode, onBack, onEnd, result, onFeedback, engine = battleEngine, pace, known = false, tale = seed, first = false, saved, onAct, epilogue, entrance = true }: BattleScreenProps) {
  const t = useT();
  const skin = useSkin();
  const session = useBattle({ loadout, config, purse: gold, seed, ai, engine, pace, brief: rank === 'minion', saved, onAct });
  const { battle, myTurn, mine, boss, step, frame, foe, playing, scene, phase } = session;
  const colors = battleColors(skin, ink, enemy, rank);
  const stage = useRef<HTMLDivElement>(null);
  const screen = useScreenFocus<HTMLElement>();
  const [help, setHelp] = useState(false);
  const [entering, setEntering] = useState(() => entrance && rank === 'boss' && (saved ?? []).length === 0 && pace !== 0 && !motionReduced());
  const [scars, setScars] = useState<readonly Scar[]>([]);
  const [picking, setPicking] = useState<Picking | null>(null);

  const name = foeName(t, enemy, rank);
  const opening = openingTalk(t, { enemy, rank, known, first, seed: tale });
  const cue = useCues(session, enemy, rank);
  const voice = 0.55 + (ENEMY_IDS.indexOf(enemy) % 5) * 0.14;
  const [aimed, setAimed] = useState<Move | null>(null);
  const [missed, setMissed] = useState({ step: -1, n: 0, taken: false });
  const owned = TECHNIQUE_IDS.filter((id) => loadout.techniques[id].uses > 0);

  useEffect(() => announce(...opening.map((l) => l.text)), []);

  useEffect(() => {
    if (battle.status !== 'fighting') onEnd(battle);
  }, [battle.status]);

  useBattleSounds(session, pace, onFeedback);

  const use = picking === null ? null : techniqueUse(picking);
  const preview = use === null ? null : engine.previewTechnique(battle, use);
  const forecast = myTurn && picking === null ? forecastOf(engine, battle, aimed) : null;
  const lit = new Set((forecast?.hits ?? []).flatMap((h) => h.steps.map((s) => s.source)));
  const plan = shownPlan(battle, engine.strikePlan(battle));
  const targets = picking === null && !playing && session.closing === null ? targetsOf(plan) : [];
  useBattleAnnouncements(session, name, plan);
  // O botão usado para mirar some com o painel: o foco volta ao tabuleiro.
  useEffect(() => {
    if (picking === null && focusLost() && stage.current !== null) focusPlay(stage.current);
  }, [picking === null]);
  useEscape(screen, () => (picking === null ? onBack() : setPicking(null)));
  const hits = playing ? [] : hitsIn(mine);
  // A frase vem depois da cena: antes dela, contaria o golpe que ainda não caiu.
  const news = scene === null ? bossNews(t, boss, name) : [];
  const moment = { battle, mine, boss, scoring: playing };
  const lost = boss.reduce((n, e) => n + (e.type === 'playerHit' ? e.amount : 0), 0);
  const stolen = boss.reduce((n, e) => n + (e.type === 'goldStolen' ? e.amount : 0), 0);
  const velha = battle.events.find((e) => e.type === 'velha');
  /** A Borracha fere também no lance do chefe, que não passa pela sequência do golpe. */
  const erased = hitsIn(boss);
  const big = frame !== null && frame.hit.damage >= battle.config.bossLife * BIG_HIT;
  /** Durante o preparo do poder, a tela ainda mostra a posição de antes. */
  const astray = missed.step === step && myTurn && picking === null;
  const shown = scene !== null && phase !== 'act' ? scene.before : (session.closing ?? preview ?? (foe?.landed === true ? foe.game : battle.game));
  const coming = scene !== null && phase !== 'act' && (scene.id === 'lock' || scene.id === 'blank') && scene.use !== null && 'board' in scene.use ? scene.use.board : null;
  /** O que a cena está vivendo: move a luz e os retratos. */
  const mood = frame?.landed === true && big ? 'big' : playing ? undefined : lost > 0 ? 'hurt' : boss.some((e) => e.type === 'strike') ? 'strike' : undefined;
  /** Tabuleiro à mostra: o encerrado fica até o jogador continuar. */
  const shownBoard = battle.boardNumber - (session.closing === null ? 0 : 1);

  const threat = targets.length === 0 ? null : threatOf(plan);

  const pick = (board: number) => setPicking((p) => (p === null ? p : pickBoard(p, board)));
  /** O toque duplo em "Continuar a luta" cairia no tabuleiro novo. */
  const fresh = useFreshTap(session.interlude ? 'pause' : 'fight');
  /** Mirando, qualquer toque no tabuleiro escolhe o quadrante em vez de jogar. */
  const aim = (event: MouseEvent<HTMLElement>) => {
    if (fresh(event)) return event.stopPropagation();
    if (playing || foe !== null) {
      event.stopPropagation();
      session.skip();
      return;
    }
    if (picking === null) return;
    event.stopPropagation();
    const board = (event.target as Element).closest<HTMLElement>('.ttt-quadrant')?.dataset.board;
    if (board !== undefined) pick(Number(board));
  };
  const confirm = () => {
    if (use === null || preview === null) return;
    setPicking(null);
    session.technique(use);
  };

  return (
    <section ref={screen} tabIndex={-1} data-screen className="battle px-ui" data-enemy={enemy} data-moment={mood} data-testid="battle-screen" aria-label={name}>
      <AtticScene scene="desk" place={PLACES[enemy]} />
      <BossBar battle={battle} enemy={name} about={foeAbout(t, enemy, rank, battle.config.quirk)} sprite={FOE_SPRITES[rank][enemy]} pose={enemyPose(moment, frame?.landed === true)} plan={plan} life={session.shownBossLife} boardNumber={shownBoard} frame={frame} piece={<PieceBadge mark="O" name={name} colors={colors} turn={foe !== null || (!myTurn && !playing && !session.interlude)} />} onBack={onBack} onHelp={() => setHelp(true)} />

      <div
        ref={stage}
        className={`board-stage battle__board${!playing && news.length > 0 ? ' board-stage--shake' : ''}`}
        data-testid="battle-board"
        data-notebook={skin === 'classic' ? 'true' : undefined}
        data-strike={targets[0]}
        data-strike-b={targets[1]}
        data-strike-kind={targets.length > 0 ? plan?.id : undefined}
        data-velha={velha === undefined ? undefined : 'true'}
        data-soon={battle.strikeIn === 1 ? 'true' : undefined}
        data-scene={scene?.id}
        data-missed={astray ? (missed.n % 2 === 0 ? 'a' : 'b') : undefined}
        data-aiming={picking === null ? undefined : 'true'}
        data-pick-a={picking?.boards[0]}
        data-pick-b={picking?.boards[1]}
        style={{ ...colors, ...frameOf(enemy) }}
        onClickCapture={aim}
      >
        {/* Sem skin escolhida, a luta é no papel do caderno, com peças de pixel. */}
        <Sheet lightKey={shownBoard}>
          <Board
            key={shownBoard}
            state={shown}
            inputMode={picking === null ? inputMode : 'direct'}
            disabled={!myTurn}
            lastMove={picking !== null ? null : foe?.landed === true ? foe.move : session.lastMove}
            threat={threat}
            hazards={session.closing === null ? hazardsOf(battle, coming) : []}
            onAim={setAimed}
            hintMode={myTurn && picking === null ? 'play' : 'none'}
            onPlay={session.play}
            onInvalidMove={(move) => { onFeedback?.('invalid'); setMissed((m) => ({ step, n: m.n + 1, taken: (battle.game.activeBoard ?? move.board) === move.board && (((battle.game.x[move.board]! | battle.game.o[move.board]!) >> move.cell) & 1) === 1 })); }}
          />
        </Sheet>
        {/* No celular não sobra mesa: dois enfeites do lugar moram na moldura. */}
        {[1, 3].map((i) => <PixelSprite key={i} sprite={PLACES[enemy].decor[i]!} pose="item" className="battle__charm" />)}
        <Forecast {...(forecast ?? NO_OUTLOOK)} />
        <ScarLayer scars={scars} boardKey={shownBoard} />
        <FxCanvas
          burstKey={frame?.landed === true ? session.mineStep * 10_000 + frame.dealt : 0}
          boardIndex={frame?.hit.board ?? null}
          color="var(--piece-x)"
          intensity={battle.status === 'won' || frame?.hit.kind === 'execution' ? 'victory' : 'quadrant'}
        />
        {!playing && news.length > 0 ? (
          <div key={step} className="boss-callout" aria-hidden="true">
            {news.map((text) => (
              <p key={text}>{text}</p>
            ))}
          </div>
        ) : null}
      </div>

      <PlayerBar key={lost > 0 && !playing ? step : 0} battle={{ ...battle, playerLife: session.shownPlayerLife, purse: session.shownPurse }} supplies={supplies} pose={heroPose(moment)} frame={frame} lost={playing ? 0 : lost} stolen={playing ? 0 : stolen} piece={<PieceBadge mark="X" name={t('common.you')} colors={colors} turn={myTurn} />} lit={lit} />
      <Safe step={step}>
        <FoeActor foe={foe} enemy={enemy} boss={rank === 'boss'} sprite={FOE_SPRITES[rank][enemy]} pace={pace ?? 1} />
        <BattleFx bossLife={battle.config.bossLife} session={session} stage={stage} game={shown} boardKey={shownBoard} enemy={enemy} rank={rank} sprite={FOE_SPRITES[rank][enemy]} pace={pace ?? 1} quiet={picking !== null} onScar={(kind, u, v, r) => setScars((all) => addScar(all, { kind, u, v, r, seed: battle.game.moveCount + 1 }))} />
      </Safe>
      {frame !== null ? <HitCallout frame={frame} big={big} /> : null}

      <div className="battle__panel" data-testid="battle-panel">
        {session.aiError ? (
          <div className="battle__error" role="alert">
            {t('battle.aiError')}
            <button type="button" className="secondary-btn" data-testid="ai-retry" onClick={session.retryAi}>{t('common.retry')}</button>
          </div>
        ) : picking !== null ? (
          <TechniquePicker
            picking={picking}
            legal={use === null ? null : preview !== null}
            onPick={pick}
            onConfirm={confirm}
            onCancel={() => setPicking(null)}
          />
        ) : (
          <>
            <News battle={battle} plan={plan} name={name} stageName={step === 0 ? stageName : undefined} opening={step === 0 && !entering ? opening : []} cue={cue} sprite={FOE_SPRITES[rank][enemy]} voice={voice} hits={hits} hitsKey={battle.boardNumber * 1_000 + session.stats.damage} news={news} erased={erased} playing={playing} myTurn={myTurn} astray={!astray ? null : missed.taken ? t('hint.taken') : battle.game.activeBoard === null ? t('hint.free') : t('hint.playIn', { quadrant: quadrantName(t, battle.game.activeBoard) })} intro={step === 0} />
            <TechniqueBar battle={battle} owned={owned} enabled={myTurn} onChoose={(id) => setPicking({ id, boards: [] })} />
          </>
        )}
      </div>

      <Coach moment={`${battle.boardNumber}-${battle.game.moveCount}`} limit={step === 0 ? 4 : 1} lessons={myTurn && !help && !entering && picking === null ? battleLessons({ ...session, zoom: inputMode === 'zoom-two-step' }) : []} style={colors} />
      {help ? <BattleHelp battle={battle} enemy={enemy} rank={rank} supplies={supplies} owned={owned} style={colors} onClose={() => setHelp(false)} /> : null}
      {entering ? <Entrance enemy={enemy} pace={pace ?? 1} style={colors} onDone={() => setEntering(false)} /> : null}
      <BattleDialog session={session} enemy={name} result={result} epilogue={epilogue} />
    </section>
  );
}
