/** Entrada da campanha (SPEC-014 A4 · SPEC-015 A3): ação principal da entrada, rota e camada da run. */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { STAGE_COUNT, type AiPort, type Branch, type HapticEvent, type HapticsPort, type MobileInputMode } from '@ttt/shared/contracts';
import { progressEngine } from '@ttt/shared/progress';
import { nodeOf, pageOf, runEngine } from '@ttt/shared/run';
import type { SoundEvent } from '../audio/recipes';
import type { SynthController } from '../audio/synth';
import { ENEMY_SPRITES } from '../characters/enemies';
import { HERO } from '../characters/hero';
import { PixelSprite } from '../characters/PixelSprite';
import { Dialog } from '../a11y/Dialog';
import { Layer } from '../a11y/Layer';
import { unlockName } from '../i18n/names';
import { useT } from '../i18n/use-i18n';
import { PosterArt } from '../pixel/PosterArt';
import { Lessons, useLessonBook } from '../lessons/lesson-book';
import { MapScreen } from '../run/MapScreen';
import { Reward } from '../run/Reward';
import { RunEnd } from '../run/RunEnd';
import { RunPath } from '../run/RunPath';
import { loadProgress } from '../run/progress-storage';
import { loadRun } from '../run/run-storage';
import { Shop, type ShopFeedback } from '../run/Shop';
import type { Choice } from '../run/NotebookPicker';
import { useRun } from '../run/use-run';
import { BattleScreen, type BattleFeedback } from '../screens/BattleScreen';
import { Intro } from '../story/Intro';
import { Epilogue } from '../story/Epilogue';
import { taleSeed } from '../story/lines';
import { endingTold, hasFaced, introSeen, markEndingTold, markFaced, markIntroSeen } from '../story/story-storage';
import { isEnding } from '../pixel/epilogue-art';
import { loadBattle, saveBattle } from '../run/battle-storage';
import { randomSeed } from '../session/use-ai-port';

export interface CampaignRoute {
  readonly active: boolean;
  readonly open: () => void;
  readonly close: () => void;
}

export function useCampaignRoute(): CampaignRoute {
  const [active, setActive] = useState(false);
  return { active, open: useCallback(() => setActive(true), []), close: useCallback(() => setActive(false), []) };
}

export function CampaignCard({ onOpen }: { readonly onOpen: () => void }) {
  const t = useT();
  // Lido a cada render: a Home é redesenhada quando a campanha fecha.
  const saved = loadRun();
  const page = saved === null ? 0 : pageOf(saved);
  const progress = loadProgress();
  const next = progressEngine.pending(progress)[0];
  const text =
    saved === null ? (progress.pagesRead > 0 && next !== undefined ? t('progress.next', { n: next.missing, name: unlockName(t, next.unlock) }) : t('run.text')) : saved.stage === 'turn' ? t('run.won') : page > 0 ? t('run.pageSaved', { n: page, gold: saved.gold }) : t('run.saved', { stage: saved.place.stage + 1, total: STAGE_COUNT, gold: saved.gold });
  return (
    <button type="button" className="menu-item menu-item--gold menu-hero" data-testid="campaign-card" onClick={onOpen}>
      <PosterArt />
      <PixelSprite sprite={HERO} pose="happy" />
      <span className="menu-hero__text">
        <strong className="menu-item__title">{t('run.title')}</strong>
        <span className="menu-item__meta">{text}</span>
        {saved === null ? null : <b className="menu-hero__go">{t('run.resume')}</b>}
      </span>
      <PixelSprite sprite={ENEMY_SPRITES[(saved === null ? null : runEngine.view(saved).boss) ?? 'autor']} pose="idle" />
    </button>
  );
}

const FEEDBACK: Readonly<Record<BattleFeedback | ShopFeedback, readonly [SoundEvent, HapticEvent]>> = {
  move: ['impact', 'confirm'],
  combo: ['select', 'confirm'],
  hit: ['quadrantWin', 'quadrantWin'],
  hurt: ['alert', 'error'],
  strike: ['alert', 'confirm'],
  technique: ['select', 'confirm'],
  invalid: ['error', 'error'],
  buy: ['quadrantWin', 'quadrantWin'],
  change: ['select', 'confirm'],
  won: ['gameOverWin', 'victory'],
  lost: ['gameOverLose', 'error'],
};

export interface CampaignLayerProps {
  readonly ai: AiPort;
  readonly inputMode: MobileInputMode;
  /** Ritmo da sequência do golpe: 2 = lento. */
  readonly pace?: number;
  readonly synth: SynthController;
  readonly haptics: HapticsPort;
  readonly onClose: () => void;
}

export function CampaignLayer({ ai, inputMode, pace, synth, haptics, onClose }: CampaignLayerProps) {
  const t = useT();
  const session = useRun();
  const { run, settled } = session;
  const book = useLessonBook();
  /** Fora do mapa: lutando ou na loja, conforme a run. */
  const [playing, setPlaying] = useState(false);
  /** Só antes da primeira campanha: quem retoma uma run vai direto ao jogo. */
  const [intro, setIntro] = useState(() => run === null && !introSeen());

  const feedback = useCallback(
    (event: BattleFeedback | ShopFeedback, pitch = 1) => {
      const [sound, haptic] = FEEDBACK[event];
      synth.play(sound, pitch);
      haptics.trigger(haptic);
    },
    [synth, haptics],
  );
  /** Aplica a escolha do mapa e segue para a luta ou a loja, se for o caso. */
  const choose = (choice: Branch) => {
    void synth.resume();
    session.act((r) => runEngine.choose(r, choice));
    setPlaying(true);
  };
  const start = (choice: Choice) => {
    void synth.resume();
    session.start(randomSeed(), choice);
  };
  const [told, setTold] = useState(false);
  /** A página nova volta a ter fala de queda: a já contada era a do final. */
  const turnPage = () => {
    setTold(false);
    session.turnPage();
  };
  const resume = () => {
    void synth.resume();
    if (run?.stage === 'turn') turnPage();
    setPlaying(true);
  };
  const endIntro = () => {
    // A primeira de todas só tem um caderno e uma tinta: não há o que escolher.
    const first = !introSeen() && session.progress.pagesRead === 0;
    markIntroSeen();
    setIntro(false);
    if (first) start({ notebook: 'velho', ink: 1 });
  };
  /** Luta vencida e já guardada: o mapa mostra o caminho andado, não a luta outra vez. */
  const toMap = () => {
    if (settled?.stage === 'map') session.advance();
    setPlaying(false);
  };
  /** Run encerrada: volta à escolha de caderno e tinta. */
  const newRun = () => {
    setTold(false);
    session.close();
    toMap();
  };
  /** Outra vez, com o mesmo caderno e a mesma tinta. */
  const again = () => {
    if (run === null) return;
    setTold(false);
    start({ notebook: run.notebook, ink: run.ink });
    toMap();
  };
  const node = run === null ? null : nodeOf(run);
  const seed = run === null ? 0 : runEngine.battleSeed(run);
  /** Lido uma vez por luta: a marca de enfrentado é gravada logo em seguida. */
  const known = useMemo(() => {
    if (!playing || node?.kind !== 'fight' || node.rank !== 'boss') return false;
    return hasFaced(node.enemy);
  }, [playing, seed, run?.stage]);
  useEffect(() => {
    if (playing && node?.kind === 'fight' && node.rank === 'boss') markFaced(node.enemy);
  }, [playing, seed, run?.stage]);
  const saved = useMemo(() => loadBattle(seed), [seed, playing]);
  /** Fechou o jogo no meio do final: ele volta no mapa. */
  const pending = settled === null && run?.stage === 'turn' && node?.kind === 'fight' && isEnding(node.enemy) && pageOf(run) === 0 && !told && !endingTold(run.seed) ? node.enemy : null;
  const endTale = () => {
    if (run !== null) markEndingTold(run.seed);
    setTold(true);
  };
  const ending = settled?.stage === 'turn' && !told && node?.kind === 'fight' && isEnding(node.enemy) && pageOf(settled) === 0 ? node.enemy : null;
  const result =
    settled === null ? null : settled.stage === 'map' && run !== null ? (
      <Reward fought={run} settled={settled} progress={session.progress} gains={session.gains} onMap={session.advance} />
    ) : (
      <RunEnd told={told} foe={node?.kind === 'fight' ? node : { enemy: 'aprendiz', rank: 'minion' }} memory={session.gains.memory} settled={settled} progress={session.progress} ink={session.gains.ink} onTurn={turnPage} onNewRun={newRun} onAgain={again} onHome={onClose} />
    );

  return (
    <Lessons.Provider value={book}>
    <Layer className="puzzle-layer">
      {run === null ? (
        <>
          <RunPath progress={session.progress} onBack={onClose} onStart={start} onStory={() => setIntro(true)} />
          {intro ? <Intro onDone={endIntro} /> : null}
        </>
      ) : !playing || node === null || run.stage === 'turn' ? (
        <>
          <MapScreen run={run} onBack={onClose} onChoose={choose} onResume={resume} onClose={newRun} />
          {pending === null ? null : <Dialog labelledBy="battle-dialog-title" testId="pending-ending"><div className="modal-card battle-dialog battle-dialog--won"><Epilogue boss={pending} onDone={endTale} /></div></Dialog>}
        </>
      ) : node.kind === 'shop' ? (
        <Shop run={run} onAct={session.act} onBack={toMap} onFeedback={feedback} />
      ) : (
        <BattleScreen
          key={`${run.seed}-${run.place.stage}-${run.place.island}-${run.place.trail.length}`}
          enemy={node.enemy}
          rank={node.rank}
          ink={run.ink}
          stageName={pageOf(run) > 0 ? t('run.page', { n: pageOf(run) }) : t('run.step', { stage: run.place.stage + 1, total: STAGE_COUNT })}
          loadout={run.loadout}
          config={runEngine.battleConfig(run)}
          supplies={run.supplies}
          gold={run.gold}
          seed={seed}
          tale={taleSeed(run)}
          known={known}
          first={session.progress.pagesRead === 0 && run.place.stage === 0 && run.place.trail.length <= 1}
          saved={saved}
          onAct={(actions) => saveBattle(seed, actions)}
          epilogue={ending === null ? undefined : <Epilogue boss={ending} onDone={endTale} />}
          ai={ai}
          inputMode={inputMode}
          pace={pace}
          onBack={toMap}
          onEnd={session.finishFight}
          result={result}
          onFeedback={feedback}
        />
      )}
    </Layer>
    </Lessons.Provider>
  );
}
