/** Rota e camada da partida com poderes (SPEC-032 A3), fora do App como a campanha. */

import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import type { HapticEvent, HapticsPort, LocalStats, MatchRecord, MobileInputMode, PreferencesPort, RuleSet, VersusAiPort } from '@ttt/shared/contracts';
import type { SoundEvent } from '../audio/recipes';
import type { SynthController } from '../audio/synth';
import { Layer } from '../a11y/Layer';
import { LeaveDialog } from '../app/LeaveDialog';
import { useLeave } from '../app/use-leave';
import { RIVAL_OF } from '../home/rivals';
import { dayOf, recordFromVersus } from '../replay/match-record';
import { ResultModal } from '../screens/ResultModal';
import { randomSeed } from '../session/use-ai-port';
import { useLocalStats, type StatsOutcome } from '../session/use-local-stats';
import { useVersus, type VersusMatch } from '../session/use-versus';
import { VersusScreen, type VersusFeedback } from './VersusScreen';

export interface VersusRoute {
  readonly rules: RuleSet;
  readonly setRules: (rules: RuleSet) => void;
  readonly stats: LocalStats;
  readonly record: (outcome: StatsOutcome) => void;
  /** Partida aberta; a semente a identifica. */
  readonly match: VersusMatch | null;
  readonly start: (setup: Omit<VersusMatch, 'seed'>) => void;
  readonly close: () => void;
  /** Há lance feito e a partida não acabou. */
  readonly live: boolean;
  readonly setLive: (live: boolean) => void;
  /** O botão voltar do aparelho: a camada aberta decide se pergunta antes. */
  readonly back: MutableRefObject<() => void>;
  readonly ai?: VersusAiPort;
}

export function useVersusRoute(port: PreferencesPort, ai?: VersusAiPort): VersusRoute {
  const [rules, setRules] = useState<RuleSet>('classic');
  const [match, setMatch] = useState<VersusMatch | null>(null);
  const [live, setLive] = useState(false);
  const { stats, record } = useLocalStats(port, 'powers');
  const start = useCallback((setup: Omit<VersusMatch, 'seed'>) => setMatch({ ...setup, seed: randomSeed() }), []);
  const close = useCallback(() => setMatch(null), []);
  return { rules, setRules, stats, record, match, start, close, live, setLive, back: useRef(close), ai };
}

const FEEDBACK: Readonly<Record<VersusFeedback, readonly [SoundEvent, HapticEvent]>> = { move: ['impact', 'confirm'], select: ['select', 'tap'], power: ['quadrantWin', 'quadrantWin'], closed: ['quadrantWin', 'quadrantWin'], invalid: ['error', 'error'] };

export interface VersusLayerProps {
  readonly route: VersusRoute;
  readonly match: VersusMatch;
  readonly inputMode: MobileInputMode;
  readonly synth: SynthController;
  readonly haptics: HapticsPort;
  readonly onReplay: (record: MatchRecord) => void;
}

function Match({ route, match, inputMode, synth, haptics, onReplay }: VersusLayerProps) {
  const session = useVersus(match, route.ai);
  const snapshot = session.getSnapshot();
  const [ended, setEnded] = useState<'no' | 'shown' | 'hidden'>('no');
  /** Desfazer depois do fim não conta a mesma partida duas vezes. */
  const [counted, setCounted] = useState(false);
  const { game } = snapshot.state;
  const again = () => route.start({ difficulty: match.difficulty, humanPlayer: match.humanPlayer });
  const live = game.status === 'in_progress' && game.moveCount > 0;
  const leave = useLeave(live);
  const { setLive } = route;
  useEffect(() => {
    setLive(live);
    return () => setLive(false);
  }, [live, setLive]);
  const back = () => (leave.asking ? leave.stay() : leave.ask(route.close));
  route.back.current = back;
  const finish = () => {
    setEnded('shown');
    const outcome = game.winner === null ? 'draw' : game.winner === match.humanPlayer ? 'win' : 'loss';
    if (outcome !== 'draw') {
      synth.play(outcome === 'win' ? 'gameOverWin' : 'gameOverLose');
      haptics.trigger(outcome === 'win' ? 'victory' : 'error');
    }
    if (!counted) route.record(outcome);
    setCounted(true);
  };
  return (
    <>
      <VersusScreen
        rival={RIVAL_OF[match.difficulty]}
        snapshot={snapshot}
        inputMode={inputMode}
        onAct={(action) => (void synth.resume(), session.act(action))}
        onUndo={() => (setEnded('no'), session.undo())}
        onRetry={session.retryAi}
        onReset={() => leave.ask(again)}
        onBack={back}
        onOver={finish}
        onFeedback={(event) => (synth.play(FEEDBACK[event][0]), haptics.trigger(FEEDBACK[event][1]))}
      />
      {leave.asking ? <LeaveDialog onStay={leave.stay} onLeave={leave.go} /> : null}
      {ended === 'shown' && game.status !== 'in_progress' ? (
        <ResultModal
          snapshot={{ state: game, mode: 'vs-ai', humanPlayer: match.humanPlayer, difficulty: match.difficulty }}
          stats={route.stats}
          unused={snapshot.state.hands[match.humanPlayer].length}
          onRematch={again}
          onMenu={route.close}
          onInspect={() => setEnded('hidden')}
          onReplay={() => onReplay(recordFromVersus(snapshot, dayOf(new Date())))}
        />
      ) : null}
    </>
  );
}

export function VersusLayer(props: VersusLayerProps) {
  return <Layer className="puzzle-layer"><Match key={props.match.seed} {...props} /></Layer>;
}
