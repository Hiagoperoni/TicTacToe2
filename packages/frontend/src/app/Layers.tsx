/**
 * Camadas de tela cheia sobre a tela atual (SPEC-009/010/014): campanha, puzzle, replay (acima,
 * para "Ver solução" funcionar de dentro do puzzle) e o aviso flutuante. Fora do
 * App para mantê-lo abaixo do limite de linhas.
 */

import type { AiPort, HapticsPort, HitPace, MobileInputMode } from '@ttt/shared/contracts';
import { solutionRecord } from '@ttt/shared/puzzles';
import type { SynthController } from '../audio/synth';
import { CampaignLayer, type CampaignRoute } from '../battle/Campaign';
import { Announcer } from '../a11y/announcer';
import { Layer } from '../a11y/Layer';
import { useT } from '../i18n/use-i18n';
import { dailyStreak } from '../puzzles/progress';
import { dailyText, shareDaily } from '../puzzles/share-daily';
import type { PuzzleRoute } from '../puzzles/use-puzzle-route';
import type { ReplayRoute } from '../replay/use-replay-route';
import { PuzzleScreen, type PuzzleFeedback } from '../screens/PuzzleScreen';
import { ReplayScreen } from '../screens/ReplayScreen';
import { RankChange } from '../ranked/RankChange';
import { RankedLayer } from '../ranked/RankedLayer';
import type { RankedApp } from '../ranked/use-ranked-app';
import { VersusLayer, type VersusRoute } from '../versus/VersusLayer';

export interface LayersProps {
  readonly replay: ReplayRoute;
  readonly puzzles: PuzzleRoute;
  readonly campaign: CampaignRoute;
  readonly versus: VersusRoute;
  readonly ranked: RankedApp;
  readonly ai: AiPort;
  readonly inputMode: MobileInputMode;
  readonly hitPace: HitPace;
  readonly synth: SynthController;
  readonly haptics: HapticsPort;
}

const PACE: Readonly<Record<HitPace, number>> = { slow: 2, normal: 1, fast: 0.6, fastest: 0.3 };

export function Layers({ replay, puzzles, campaign, versus, ranked, ai, inputMode, hitPace, synth, haptics }: LayersProps) {
  const t = useT();
  const session = puzzles.session;
  // O dia é o da sessão: depois da meia-noite, o de hoje já é outro desafio.
  const outcome = session?.kind === 'daily' ? puzzles.progress.daily[session.day] : undefined;
  const streak = session?.kind === 'daily' ? dailyStreak(puzzles.progress, session.day) : 0;
  const shared = session?.kind === 'daily' ? dailyText(t, session.day, outcome ?? 'failed', streak) : '';
  const feedback = (event: PuzzleFeedback) => {
    if (event === 'move' || event === 'reply') return (synth.play('impact'), haptics.trigger('confirm'));
    if (event === 'solved') return (synth.play('gameOverWin'), haptics.trigger('victory'));
    return (synth.play('error'), haptics.trigger('error'));
  };
  return (
    <>
      {campaign.active ? <CampaignLayer pace={PACE[hitPace]} ai={ai} inputMode={inputMode} synth={synth} haptics={haptics} onClose={campaign.close} /> : null}
      {versus.match !== null ? <VersusLayer route={versus} match={versus.match} inputMode={inputMode} synth={synth} haptics={haptics} onReplay={replay.open} /> : null}
      {ranked.route.active ? <RankedLayer route={ranked.route} onPlay={ranked.onPlay} /> : null}
      {ranked.route.change === null ? null : <RankChange change={ranked.route.change} onClose={ranked.route.dismiss} onMoved={(up) => synth.play(up ? 'quadrantWin' : 'alert')} />}
      {session !== null ? (
        <Layer className="puzzle-layer">
          <PuzzleScreen
            key={puzzles.openCount}
            puzzle={session.puzzle}
            daily={session.kind === 'daily' && outcome === undefined}
            title={session.kind === 'daily' ? t('puzzles.daily') : t('puzzles.training')}
            inputMode={inputMode}
            onBack={puzzles.close}
            onFinish={puzzles.finish}
            streak={streak}
            shareText={shared}
            onShare={session.kind === 'daily' ? () => shareDaily(replay.shareEnv, shared) : undefined}
            onNext={session.kind === 'training' ? puzzles.next : undefined}
            onSolution={() => replay.open(solutionRecord(session.puzzle, { x: 'X', o: 'O' }), true)}
            onFeedback={feedback}
          />
        </Layer>
      ) : null}
      {replay.record !== null ? (
        <Layer className="replay-layer">
          <ReplayScreen key={replay.openCount} record={replay.record} fromStart={replay.fromStart} shareEnv={replay.shareEnv} onShare={replay.share} onCopyPgn={replay.copyPgn} onBack={replay.close} />
        </Layer>
      ) : null}
      <Announcer />
      {replay.notice !== null ? (
        <p className="app-toast" role="status" data-live data-testid="app-toast">
          {replay.notice}
        </p>
      ) : null}
    </>
  );
}
