/** Entrada da campanha (SPEC-014 A4 · SPEC-015 A3): cartão da Home, rota e camada da run. */

import { useCallback, useState } from 'react';
import { FIGHT_COUNT, type AiPort, type HapticEvent, type HapticsPort, type MobileInputMode } from '@ttt/shared/contracts';
import { runEngine } from '@ttt/shared/run';
import type { SoundEvent } from '../audio/recipes';
import type { SynthController } from '../audio/synth';
import { RUN_COPY as R } from '../copy/run';
import { Reward } from '../run/Reward';
import { RunPath } from '../run/RunPath';
import { loadRun } from '../run/run-storage';
import { Shop, type ShopFeedback } from '../run/Shop';
import { useRun } from '../run/use-run';
import { BattleScreen, type BattleFeedback } from '../screens/BattleScreen';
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
  // Lido a cada render: a Home é redesenhada quando a campanha fecha.
  const saved = loadRun();
  const text =
    saved === null ? R.card.text : saved.stage === 'shop' ? R.card.inShop(saved.fight + 1, saved.gold) : R.card.saved(saved.fight, FIGHT_COUNT, saved.gold);
  return (
    <button type="button" className="daily-card campaign-card" data-testid="campaign-card" onClick={onOpen}>
      <span className="daily-card__text">
        <strong>{R.card.title}</strong>
        <span>{R.card.tag}</span>
      </span>
      <span className="daily-card__meta">{text}</span>
      <span className="daily-card__cta">{saved === null ? R.card.start : R.card.resume}</span>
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
  readonly synth: SynthController;
  readonly haptics: HapticsPort;
  readonly onClose: () => void;
}

export function CampaignLayer({ ai, inputMode, synth, haptics, onClose }: CampaignLayerProps) {
  const session = useRun();
  const { run, settled } = session;
  /** Fora do percurso: lutando ou na loja, conforme a run. */
  const [playing, setPlaying] = useState(false);

  const feedback = useCallback(
    (event: BattleFeedback | ShopFeedback) => {
      const [sound, haptic] = FEEDBACK[event];
      synth.play(sound);
      haptics.trigger(haptic);
    },
    [synth, haptics],
  );
  const newRun = () => session.start(randomSeed());
  const go = () => {
    void synth.resume();
    if (run === null) newRun();
    setPlaying(true);
  };
  const toPath = () => setPlaying(false);

  return (
    <div className="puzzle-layer">
      {run === null || !playing ? (
        <RunPath run={run} onBack={onClose} onGo={go} onAbandon={session.abandon} />
      ) : run.stage === 'shop' ? (
        <Shop run={run} onAct={session.act} onBack={toPath} onFeedback={feedback} />
      ) : (
        <BattleScreen
          key={`${run.seed}-${run.fight}`}
          enemy={runEngine.enemy(run)}
          loadout={run.loadout}
          config={runEngine.battleConfig(run)}
          gold={run.gold}
          seed={runEngine.battleSeed(run)}
          ai={ai}
          inputMode={inputMode}
          onBack={toPath}
          onEnd={session.finishFight}
          result={settled === null ? null : <Reward run={run} settled={settled} onShop={session.advance} onNewRun={newRun} onHome={onClose} />}
          onFeedback={feedback}
        />
      )}
    </div>
  );
}
