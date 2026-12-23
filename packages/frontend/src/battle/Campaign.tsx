/** Entrada da campanha (SPEC-014 A4 · SPEC-015 A3): cartão da Home, rota e camada da run. */

import { useCallback, useState } from 'react';
import { FIGHT_COUNT, type AiPort, type HapticEvent, type HapticsPort, type MobileInputMode } from '@ttt/shared/contracts';
import { pageOf, runEngine } from '@ttt/shared/run';
import type { SoundEvent } from '../audio/recipes';
import type { SynthController } from '../audio/synth';
import { Layer } from '../a11y/Layer';
import { useT } from '../i18n/use-i18n';
import { Reward } from '../run/Reward';
import { RunEnd } from '../run/RunEnd';
import { RunPath } from '../run/RunPath';
import { loadRun } from '../run/run-storage';
import { Shop, type ShopFeedback } from '../run/Shop';
import type { Choice } from '../run/NotebookPicker';
import { useRun } from '../run/use-run';
import { BattleScreen, type BattleFeedback } from '../screens/BattleScreen';
import { Intro } from '../story/Intro';
import { introSeen, markIntroSeen } from '../story/story-storage';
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
  const next = saved === null ? 1 : saved.fight + (saved.stage === 'fight' ? 0 : 1);
  const text =
    saved === null ? t('run.text', { n: FIGHT_COUNT }) : saved.stage === 'turn' ? t('run.won') : pageOf(next) > 0 ? t('run.pageSaved', { n: pageOf(next), gold: saved.gold }) : saved.stage === 'shop' ? t('run.inShop', { fight: next, gold: saved.gold }) : t('run.saved', { fight: saved.fight, total: FIGHT_COUNT, gold: saved.gold });
  return (
    <button type="button" className="daily-card campaign-card" data-testid="campaign-card" onClick={onOpen}>
      <span className="daily-card__text">
        <strong>{t('run.title')}</strong>
      </span>
      <span className="daily-card__meta">{text}</span>
      <span className="daily-card__cta">{saved === null ? t('run.fight') : t('run.resume')}</span>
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
  /** Fora do percurso: lutando ou na loja, conforme a run. */
  const [playing, setPlaying] = useState(false);
  /** Só antes da primeira campanha: quem retoma uma run vai direto ao jogo. */
  const [intro, setIntro] = useState(() => run === null && !introSeen());

  const feedback = useCallback(
    (event: BattleFeedback | ShopFeedback) => {
      const [sound, haptic] = FEEDBACK[event];
      synth.play(sound);
      haptics.trigger(haptic);
    },
    [synth, haptics],
  );
  /** Sorteada antes de começar, para o percurso mostrar quem vem. */
  const [seed, setSeed] = useState(randomSeed);
  const go = (choice: Choice) => {
    void synth.resume();
    if (run === null) {
      session.start(seed, choice);
      setSeed(randomSeed());
    }
    else if (run.stage === 'turn') session.turnPage();
    setPlaying(true);
  };
  const endIntro = () => {
    markIntroSeen();
    setIntro(false);
  };
  const toPath = () => setPlaying(false);
  /** Run encerrada: volta à escolha de caderno e tinta. */
  const newRun = () => {
    session.close();
    toPath();
  };
  const result =
    settled === null ? null : settled.stage === 'shop' ? (
      <Reward settled={settled} progress={session.progress} gains={session.gains} onShop={session.advance} />
    ) : (
      <RunEnd settled={settled} progress={session.progress} ink={session.gains.ink} onTurn={session.turnPage} onNewRun={newRun} onHome={onClose} />
    );

  return (
    <Layer className="puzzle-layer">
      {run === null || !playing ? (
        <>
          <RunPath run={run} seed={seed} progress={session.progress} onBack={onClose} onGo={go} onClose={session.close} onStory={() => setIntro(true)} />
          {intro ? <Intro onDone={endIntro} /> : null}
        </>
      ) : run.stage === 'shop' ? (
        <Shop run={run} onAct={session.act} onBack={toPath} onFeedback={feedback} />
      ) : (
        <BattleScreen
          key={`${run.seed}-${run.fight}`}
          enemy={runEngine.enemy(run)}
          stageName={pageOf(run.fight) > 0 ? t('run.page', { n: pageOf(run.fight) }) : t('run.step', { fight: run.fight, total: FIGHT_COUNT })}
          loadout={run.loadout}
          config={runEngine.battleConfig(run)}
          supplies={run.supplies}
          gold={run.gold}
          seed={runEngine.battleSeed(run)}
          ai={ai}
          inputMode={inputMode}
          pace={pace}
          onBack={toPath}
          onEnd={session.finishFight}
          result={result}
          onFeedback={feedback}
        />
      )}
    </Layer>
  );
}
