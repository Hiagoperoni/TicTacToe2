/** Entrada da campanha (SPEC-014 A4): cartão da Home, rota e camada preparação → luta. */

import { useCallback, useState } from 'react';
import type { AiPort, HapticEvent, HapticsPort, MobileInputMode, RelicId } from '@ttt/shared/contracts';
import type { SoundEvent } from '../audio/recipes';
import type { SynthController } from '../audio/synth';
import { BATTLE_COPY as B } from '../copy/battle';
import { BattleScreen, type BattleFeedback } from '../screens/BattleScreen';
import { randomSeed } from '../session/use-ai-port';
import { Loadout } from './Loadout';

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
  return (
    <button type="button" className="daily-card campaign-card" data-testid="campaign-card" onClick={onOpen}>
      <span className="daily-card__text">
        <strong>{B.card.title}</strong>
        <span>{B.card.tag}</span>
      </span>
      <span className="daily-card__meta">{B.card.text}</span>
      <span className="daily-card__cta">{B.card.cta}</span>
    </button>
  );
}

const FEEDBACK: Readonly<Record<BattleFeedback, readonly [SoundEvent, HapticEvent]>> = {
  move: ['impact', 'confirm'],
  hit: ['quadrantWin', 'quadrantWin'],
  hurt: ['alert', 'error'],
  strike: ['alert', 'confirm'],
  technique: ['select', 'confirm'],
  invalid: ['error', 'error'],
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
  const [relics, setRelics] = useState<readonly RelicId[]>([]);
  /** Semente da luta em curso; `null` = preparação. */
  const [seed, setSeed] = useState<number | null>(null);

  const feedback = useCallback(
    (event: BattleFeedback) => {
      const [sound, haptic] = FEEDBACK[event];
      synth.play(sound);
      haptics.trigger(haptic);
    },
    [synth, haptics],
  );
  const fight = (chosen: readonly RelicId[]) => {
    void synth.resume();
    setRelics(chosen);
    setSeed(randomSeed());
  };

  return (
    <div className="puzzle-layer">
      {seed === null ? (
        <Loadout initial={relics} onBack={onClose} onStart={fight} />
      ) : (
        <BattleScreen
          key={seed}
          relics={relics}
          seed={seed}
          ai={ai}
          inputMode={inputMode}
          onBack={() => setSeed(null)}
          onAgain={() => fight(relics)}
          onChange={() => setSeed(null)}
          onFeedback={feedback}
        />
      )}
    </div>
  );
}
