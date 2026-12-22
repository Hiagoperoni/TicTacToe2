/**
 * Camadas de tela cheia sobre a tela atual (SPEC-009/010/014): campanha, puzzle, replay (acima,
 * para "Ver solução" funcionar de dentro do puzzle) e o aviso flutuante. Fora do
 * App para mantê-lo abaixo do limite de linhas.
 */

import type { AiPort, HapticsPort, MobileInputMode } from '@ttt/shared/contracts';
import { solutionRecord } from '@ttt/shared/puzzles';
import type { SynthController } from '../audio/synth';
import { CampaignLayer, type CampaignRoute } from '../battle/Campaign';
import { COPY } from '../copy/pt-br';
import type { PuzzleRoute } from '../puzzles/use-puzzle-route';
import type { ReplayRoute } from '../replay/use-replay-route';
import { PuzzleScreen, type PuzzleFeedback } from '../screens/PuzzleScreen';
import { ReplayScreen } from '../screens/ReplayScreen';

export interface LayersProps {
  readonly replay: ReplayRoute;
  readonly puzzles: PuzzleRoute;
  readonly campaign: CampaignRoute;
  readonly ai: AiPort;
  readonly inputMode: MobileInputMode;
  readonly synth: SynthController;
  readonly haptics: HapticsPort;
}

export function Layers({ replay, puzzles, campaign, ai, inputMode, synth, haptics }: LayersProps) {
  const session = puzzles.session;
  const feedback = (event: PuzzleFeedback) => {
    if (event === 'move' || event === 'reply') return (synth.play('impact'), haptics.trigger('confirm'));
    if (event === 'solved') return (synth.play('gameOverWin'), haptics.trigger('victory'));
    return (synth.play('error'), haptics.trigger('error'));
  };
  return (
    <>
      {campaign.active ? <CampaignLayer ai={ai} inputMode={inputMode} synth={synth} haptics={haptics} onClose={campaign.close} /> : null}
      {session !== null ? (
        <div className="puzzle-layer">
          <PuzzleScreen
            key={puzzles.openCount}
            puzzle={session.puzzle}
            title={session.kind === 'daily' ? COPY.puzzles.daily : COPY.puzzles.training}
            inputMode={inputMode}
            onBack={puzzles.close}
            onFinish={puzzles.finish}
            onNext={session.kind === 'training' ? puzzles.next : undefined}
            onSolution={() => replay.open(solutionRecord(session.puzzle, { x: 'X', o: 'O' }))}
            onFeedback={feedback}
          />
        </div>
      ) : null}
      {replay.record !== null ? (
        <div className="replay-layer">
          <ReplayScreen key={replay.openCount} record={replay.record} shareEnv={replay.shareEnv} onShare={replay.share} onCopyPgn={replay.copyPgn} onBack={replay.close} />
        </div>
      ) : null}
      {replay.notice !== null ? (
        <p className="app-toast" role="status" data-testid="app-toast">
          {replay.notice}
        </p>
      ) : null}
    </>
  );
}
