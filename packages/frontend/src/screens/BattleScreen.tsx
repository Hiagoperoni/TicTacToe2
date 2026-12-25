/**
 * Tela da luta (SPEC-014 A3): chefe em cima, tabuleiro no meio, você embaixo. O painel
 * tem altura fixa para o tabuleiro não mudar de tamanho quando a mensagem muda.
 */

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { battleEngine } from '@ttt/shared/battle';
import {
  TECHNIQUE_IDS,
  type AiPort,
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
import { FoeActor } from '../battle/FoeActor';
import { PieceBadge } from '../battle/PieceBadge';
import { BattleFx } from '../battle/fx/BattleFx';
import { HitCallout } from '../battle/HitCallout';
import { ScoreBreakdown } from '../battle/ScoreBreakdown';
import { hitsIn } from '../battle/sequence';
import { TechniqueBar, TechniquePicker, pickBoard, techniqueUse, type Picking } from '../battle/TechniqueBar';
import { targetsOf } from '../battle/warning';
import { useBattle } from '../battle/use-battle';
import { useBattleAnnouncements } from '../battle/use-battle-announcements';
import { announce } from '../a11y/announcer';
import { focusLost, focusPlay, useScreenFocus } from '../a11y/focus';
import { FOE_SPRITES } from '../characters/blots';
import { enemyPose, heroPose } from '../characters/poses';
import { PixelSprite } from '../characters/PixelSprite';
import { ENVELOPE } from '../items/envelope';
import { ITEM_ART } from '../items/ItemIcon';
import { Coach } from '../lessons/Coach';
import { battleLessons } from '../lessons/lessons';
import { foeAbout, foeName } from '../i18n/names';
import { useT } from '../i18n/use-i18n';
import { AtticScene } from '../pixel/AtticScene';
import { Sheet } from '../pixel/Sheet';
import { battleColors } from '../skins/campaign-colors';
import { motionReduced } from '../platform/motion';
import { useSkin } from '../skins/skin-context';
import { Line } from '../story/Line';
import { Board } from '../ui/board';
import { FxCanvas } from '../ui/fx-canvas';
import type { Threat } from '../ui/quadrant';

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
  readonly onFeedback?: (event: BattleFeedback) => void;
  readonly engine?: BattleEngine;
  readonly pace?: number;
}

/** Fração da vida do chefe que faz um golpe ser dos grandes. */
const BIG_HIT = 0.35;

export function BattleScreen({ enemy, rank = 'boss', ink = 1, stageName, loadout, config, supplies = [], gold, seed, ai, inputMode, onBack, onEnd, result, onFeedback, engine = battleEngine, pace }: BattleScreenProps) {
  const t = useT();
  const skin = useSkin();
  const session = useBattle({ loadout, config, purse: gold, seed, ai, engine, pace, brief: rank === 'minion' });
  const { battle, myTurn, mine, boss, step, frame, foe, playing, scene, phase } = session;
  const colors = battleColors(skin, ink, enemy, rank);
  const stage = useRef<HTMLDivElement>(null);
  const screen = useScreenFocus<HTMLElement>();
  const [help, setHelp] = useState(false);
  const [picking, setPicking] = useState<Picking | null>(null);

  const name = foeName(t, enemy, rank);
  const line = t(`story.before.${rank === 'boss' ? enemy : rank}`);
  const owned = TECHNIQUE_IDS.filter((id) => loadout.techniques[id].uses > 0);

  useEffect(() => announce(line), []);

  useEffect(() => {
    if (battle.status !== 'fighting') onEnd(battle);
  }, [battle.status]);

  useEffect(() => {
    if (frame !== null) onFeedback?.(frame.landed ? 'hit' : 'combo');
  }, [frame]);

  useEffect(() => {
    if (step === 0 || playing) return;
    const has = (type: string) => battle.events.some((e) => e.type === type);
    // Quando há cena, o poder e a vitória já soaram na hora do impacto.
    const heard = pace !== 0 && !motionReduced();
    if (battle.status !== 'fighting') {
      if (!heard || battle.status === 'lost') onFeedback?.(battle.status);
    }
    else if (has('playerHit')) {
      if (!heard) onFeedback?.('hurt'); // senão, já soou no ataque
    }
    else if (has('bossHit')) {
      if (pace === 0) onFeedback?.('hit'); // senão, o som já tocou quando o dano chegou
    }
    else if (heard && (battle.events.some((e) => e.type === 'strike' && (e.use !== null || e.kind === 'rush')) || has('techniqueUsed'))) return;
    else if (has('strike')) onFeedback?.('strike');
    else if (has('techniqueUsed')) onFeedback?.('technique');
    else if (step === session.mineStep || pace === 0) onFeedback?.('move'); // senão, o som já tocou quando a peça caiu
    // `step` identifica a ação; o resto é lido no momento dela.
  }, [step, playing]);

  useEffect(() => {
    if (foe?.landed === true) onFeedback?.('move');
  }, [foe]);

  useEffect(() => {
    if (scene === null || motionReduced()) return;
    if (scene.id === 'defeat') {
      if (phase === 'act') onFeedback?.('won');
    } else if (phase === 'banner') onFeedback?.('technique');
    else if (phase === (scene.use === null ? 'cast' : 'act')) onFeedback?.(scene.id === 'claim' ? 'hurt' : scene.by === 'foe' ? 'strike' : 'move');
  }, [scene, phase]);

  const use = picking === null ? null : techniqueUse(picking);
  const preview = use === null ? null : engine.previewTechnique(battle, use);
  const plan = engine.strikePlan(battle);
  const targets = picking === null && !playing && session.closing === null ? targetsOf(plan) : [];
  useBattleAnnouncements(session, name, plan);
  // O botão usado para mirar some com o painel: o foco volta ao tabuleiro.
  useEffect(() => {
    if (picking === null && focusLost() && stage.current !== null) focusPlay(stage.current);
  }, [picking === null]);
  const hits = playing ? [] : hitsIn(mine);
  // A frase vem depois da cena: antes dela, contaria o golpe que ainda não caiu.
  const news = scene === null ? bossNews(t, boss, name) : [];
  const used = battle.events.find((e) => e.type === 'techniqueUsed');
  const moment = { battle, mine, boss, scoring: playing };
  const lost = boss.reduce((n, e) => n + (e.type === 'playerHit' ? e.amount : 0), 0);
  const stolen = boss.reduce((n, e) => n + (e.type === 'goldStolen' ? e.amount : 0), 0);
  const velha = battle.events.find((e) => e.type === 'velha');
  const blocked = boss.find((e) => e.type === 'blocked');
  /** A Borracha fere também no lance do chefe, que não passa pela sequência do golpe. */
  const erased = hitsIn(boss);
  const big = frame !== null && frame.hit.damage >= battle.config.bossLife * BIG_HIT;
  /** Durante o preparo do poder, a tela ainda mostra a posição de antes. */
  const shown = scene !== null && phase !== 'act' ? scene.before : (session.closing ?? preview ?? (foe?.landed === true ? foe.game : battle.game));
  /** O que a cena está vivendo: move a luz e os retratos. */
  const mood = frame?.landed === true && big ? 'big' : playing ? undefined : lost > 0 ? 'hurt' : boss.some((e) => e.type === 'strike') ? 'strike' : undefined;
  /** Tabuleiro à mostra: o encerrado fica até o jogador continuar. */
  const shownBoard = battle.boardNumber - (session.closing === null ? 0 : 1);

  /** Traça marca a peça; Carteiro e Autor, o quadrante com o desenho do que vão fazer. */
  const threat: Threat | null =
    targets.length === 0 ? null
    : plan?.id === 'nibble' ? plan
    : plan?.id === 'redirect' || plan?.id === 'erase' ? { board: plan.board, icon: <PixelSprite sprite={plan.id === 'redirect' ? ENVELOPE : ITEM_ART.borracha} pose="item" /> }
    : null;

  const pick = (board: number) => setPicking((p) => (p === null ? p : pickBoard(p, board)));
  /** Mirando, qualquer toque no tabuleiro escolhe o quadrante em vez de jogar. */
  const aim = (event: MouseEvent<HTMLElement>) => {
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
      <AtticScene scene="desk" />
      <BossBar battle={battle} enemy={name} about={foeAbout(t, enemy, rank)} sprite={FOE_SPRITES[rank][enemy]} pose={enemyPose(moment, frame?.landed === true)} plan={plan} life={session.shownBossLife} boardNumber={shownBoard} frame={frame} piece={<PieceBadge mark="O" name={name} colors={colors} turn={foe !== null || (!myTurn && !playing && !session.interlude)} />} onBack={onBack} onHelp={() => setHelp(true)} />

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
        data-aiming={picking === null ? undefined : 'true'}
        data-pick-a={picking?.boards[0]}
        data-pick-b={picking?.boards[1]}
        style={colors}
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
            hintMode={myTurn && picking === null ? 'play' : 'none'}
            onPlay={session.play}
            onInvalidMove={() => onFeedback?.('invalid')}
          />
        </Sheet>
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

      <PlayerBar key={lost > 0 && !playing ? step : 0} battle={{ ...battle, playerLife: session.shownPlayerLife }} supplies={supplies} pose={heroPose(moment)} frame={frame} lost={playing ? 0 : lost} stolen={stolen} piece={<PieceBadge mark="X" name={t('common.you')} colors={colors} turn={myTurn} />} />
      <FoeActor foe={foe} enemy={enemy} boss={rank === 'boss'} sprite={FOE_SPRITES[rank][enemy]} pace={pace ?? 1} />
      <BattleFx bossLife={battle.config.bossLife} session={session} stage={stage} game={shown} boardKey={shownBoard} enemy={enemy} rank={rank} sprite={FOE_SPRITES[rank][enemy]} pace={pace ?? 1} quiet={picking !== null} />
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
            <div className="battle__news" data-testid="battle-news">
              {step === 0 && stageName !== undefined ? <p className="battle__stage" data-testid="battle-stage">{stageName}</p> : null}
              {step === 0 ? <p className="battle__sides" data-testid="battle-sides">{t('battle.piece', { who: t('common.you'), mark: 'X' })} · {t('battle.piece', { who: name, mark: 'O' })}</p> : null}
              {step === 0 ? <Line text={line} /> : null}
              {hits.length > 0 ? <ScoreBreakdown key={battle.boardNumber * 1_000 + session.stats.damage} hits={hits} /> : null}
              {news.map((text) => (
                <p key={text} className="battle__bad">{text}</p>
              ))}
              {velha !== undefined && !playing ? <p className="battle__good">{t('battle.velhaGot', { n: velha.gained })}</p> : null}
              {blocked !== undefined ? <p className="battle__good">{t('battle.blocked', { n: blocked.amount })}</p> : null}
              {erased.map((hit) => (
                <p key="borracha" className="battle__good">{t('relic.borracha.name')}: {t('battle.damage', { n: hit.damage })}</p>
              ))}
              {hits.length === 0 && news.length === 0 && velha === undefined && blocked === undefined && erased.length === 0 ? <p>{used !== undefined ? t('battle.used', { technique: t(`technique.${used.use.id}.name`) }) : myTurn ? t('battle.turn') : playing ? t('battle.skip') : t('battle.thinking', { enemy: name })}</p> : null}
            </div>
            <TechniqueBar battle={battle} owned={owned} enabled={myTurn} onChoose={(id) => setPicking({ id, boards: [] })} />
          </>
        )}
      </div>

      <Coach moment={`${battle.boardNumber}-${battle.game.moveCount}`} limit={step === 0 ? 3 : 1} lessons={myTurn && !help && picking === null ? battleLessons(session) : []} style={colors} />
      {help ? <BattleHelp battle={battle} enemy={enemy} rank={rank} supplies={supplies} owned={owned} style={colors} onClose={() => setHelp(false)} /> : null}
      <BattleDialog session={session} enemy={name} result={result} />
    </section>
  );
}
