/**
 * App raiz (SPEC-005): orquestra Home, Partida,
 * WorkerAi real, Web Audio, hápticos, tema Claro/Escuro e estatísticas locais.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Difficulty } from '@ttt/shared/ai/difficulty';
import type { AiPort, HapticsPort, MatchMode, PreferencesPort, UserPreferences, VersusAiPort } from '@ttt/shared/contracts';
import { DEFAULT_TIME_CONTROL, type TimeControlId } from '@ttt/shared/contracts';
import type { Move, Player } from '@ttt/shared/domain';
import { useAppliedPrefs } from './app/use-applied-prefs';
import { createSynth } from './audio/synth';
import { CampaignCard, useCampaignRoute } from './battle/Campaign';
import { createPlatform } from './platform/create-platform';
import { LOCKED_MODES, type LockableMode } from './home/LockedItem';
import { GameScreen, type GameScreenProps } from './screens/GameScreen';
import { HomeScreen, type HomePage } from './screens/HomeScreen';
import { OnlineFlow } from './online/OnlineFlow';
import { useOnlineApp } from './online/use-online-app';
import { useLocalStats } from './session/use-local-stats';
import { ResultModal } from './screens/ResultModal';
import { Dialogs, type OpenDialog } from './app/Dialogs';
import { Layers } from './app/Layers';
import { OpenSettings } from './app/SettingsButton';
import { DailyCard, TrainingPanel } from './puzzles/PuzzleHome';
import { usePuzzleRoute } from './puzzles/use-puzzle-route';
import { dayOf, recordFromLocal } from './replay/match-record';
import { useReplayRoute } from './replay/use-replay-route';
import { SkinProvider } from './skins/skin-context';
import { TutorialModal } from './screens/TutorialModal';
import { useGameSession } from './session/use-game-session';
import { randomSeed, useAiPort } from './session/use-ai-port';
import { RankedCard } from './ranked/RankedLayer';
import { useRankedApp } from './ranked/use-ranked-app';
import { useVersusRoute } from './versus/VersusLayer';
import { useIsCompactViewport } from './ui/interaction/viewport';

export interface AppProps {
  readonly ai?: AiPort;
  readonly versusAi?: VersusAiPort;
  readonly preferences?: PreferencesPort;
  readonly haptics?: HapticsPort;
  readonly locked?: readonly LockableMode[];
}

export function App(props: AppProps = {}) {
  const hapticsEnabledRef = useRef(true);
  const platform = useMemo(() => createPlatform(() => hapticsEnabledRef.current), []);
  const prefsPort = useMemo(() => props.preferences ?? platform.preferences, [props.preferences, platform]);
  const [prefs, setPrefs] = useState<UserPreferences>(() => prefsPort.loadPreferences());
  const { stats, record: recordStats } = useLocalStats(prefsPort);

  hapticsEnabledRef.current = prefs.hapticsEnabled;
  const haptics = useMemo(() => props.haptics ?? platform.haptics, [props.haptics, platform]);

  const synth = useMemo(() => createSynth({ initialMuted: !prefs.soundEnabled }), []);
  const theme = useAppliedPrefs(prefs, synth, platform.syncSystemTheme);
  const aiPort = useAiPort(props.ai);

  const [screen, setScreen] = useState<'home' | 'game' | 'online'>('home');
  const [setupMode, setSetupMode] = useState<MatchMode>('vs-ai');
  const [special, setSpecial] = useState<Exclude<HomePage, MatchMode> | null>('menu');
  const [timeControl, setTimeControl] = useState<TimeControlId>(DEFAULT_TIME_CONTROL);
  const [setupDifficulty, setSetupDifficulty] = useState<Difficulty>(prefs.defaultDifficulty);
  const [setupSide, setSetupSide] = useState<Player>(1);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showSettings, setShowSettings] = useState<OpenDialog>(false);
  const openSettings = useCallback(() => setShowSettings('settings'), []);
  const [resultDismissed, setResultDismissed] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [fxBurst, setFxBurst] = useState<GameScreenProps['fxBurst']>({ key: 0, board: null, color: 'var(--piece-x)', intensity: 'quadrant' });

  const { snapshot, play, undo, reset, error } = useGameSession({
    ai: aiPort,
    mode: setupMode,
    difficulty: setupDifficulty,
    humanPlayer: setupSide,
    seed: randomSeed(),
  });

  const invalidRef = useRef<() => void>(() => undefined);
  const showOnline = useCallback(() => setScreen('online'), []);
  const online = useOnlineApp({ synth, haptics, onInvalid: () => invalidRef.current(), showOnline });
  const ranked = useRankedApp(online);
  const replay = useReplayRoute();
  const puzzles = usePuzzleRoute(window.localStorage);
  const campaign = useCampaignRoute();
  const versus = useVersusRoute(prefsPort, props.versusAi);

  const isCompact = useIsCompactViewport();
  const effectiveInputMode = isCompact ? prefs.mobileInputMode : 'direct';
  const recordedGameRef = useRef<boolean>(false);

  useEffect(() => {
    return platform.onHardwareBack(() => {
      if (showSettings !== false) return (setShowSettings(false), true);
      if (replay.record !== null) return (replay.close(), true);
      if (campaign.active) return (campaign.close(), true);
      if (ranked.back()) return true;
      if (versus.match !== null) return (versus.close(), true);
      if (puzzles.session !== null) return (puzzles.close(), true);
      if (showTutorial) return (setShowTutorial(false), true);
      if (screen === 'online') online.flow.cancel();
      if (screen !== 'home') {
        setScreen('home');
        return true;
      }
      return special !== 'menu' && (setSpecial('menu'), true);
    });
  }, [platform, showTutorial, showSettings, screen, special, online.flow, replay.record, replay.close, puzzles.session, puzzles.close, campaign.active, campaign.close, versus.match, versus.close, ranked.route.active, ranked.route.change]);

  const updatePrefs = useCallback(
    (patch: Partial<UserPreferences>) => {
      setPrefs((prev) => {
        const next = { ...prev, ...patch };
        prefsPort.savePreferences(next);
        return next;
      });
    },
    [prefsPort],
  );

  const triggerShake = useCallback(() => {
    setShaking(true);
  }, []);

  useEffect(() => {
    if (!shaking) return;
    const timer = setTimeout(() => setShaking(false), 340);
    return () => clearTimeout(timer);
  }, [shaking]);

  useEffect(() => {
    if (error !== null) triggerShake();
  }, [error, triggerShake]);

  useEffect(() => {
    if (snapshot.lastCapturedBoard !== null && snapshot.state.status === 'in_progress') {
      synth.play('quadrantWin');
      haptics.trigger('quadrantWin');
      const winnerColor = snapshot.state.player === 2 ? 'var(--piece-x)' : 'var(--piece-o)';
      setFxBurst((prev) => ({ key: prev.key + 1, board: snapshot.lastCapturedBoard, color: winnerColor, intensity: 'quadrant' }));
    }
  }, [snapshot.lastCapturedBoard, snapshot.state.moveCount, snapshot.state.player, snapshot.state.status, synth, haptics]);

  useEffect(() => {
    if (snapshot.state.status === 'in_progress') {
      recordedGameRef.current = false;
      setShowResult(false);
      return;
    }
    if (screen !== 'game') return;

    const won =
      snapshot.mode === 'local-2p' || snapshot.state.winner === snapshot.humanPlayer;
    if (snapshot.state.status !== 'draw') {
      synth.play(won ? 'gameOverWin' : 'gameOverLose');
      haptics.trigger(won ? 'victory' : 'error');
      const winColor = snapshot.state.winner === 1 ? 'var(--piece-x)' : 'var(--piece-o)';
      setFxBurst((prev) => ({ key: prev.key + 1, board: null, color: winColor, intensity: 'victory' }));
    }

    if (snapshot.mode === 'vs-ai' && !recordedGameRef.current) {
      recordedGameRef.current = true;
      const isDraw = snapshot.state.status === 'draw';
      recordStats(isDraw ? 'draw' : snapshot.state.winner === snapshot.humanPlayer ? 'win' : 'loss');
    }

    const timer = setTimeout(() => setShowResult(true), 340);
    return () => clearTimeout(timer);
  }, [snapshot.state.status, snapshot.state.winner, snapshot.mode, snapshot.humanPlayer, screen, synth, haptics, recordStats]);

  const startNewMatch = useCallback(() => {
    void synth.resume();
    if (setupMode === 'vs-ai' && versus.rules === 'powers') return versus.start({ difficulty: setupDifficulty, humanPlayer: setupSide });
    setResultDismissed(false);
    setShowResult(false);
    recordedGameRef.current = false;
    reset({ mode: setupMode, difficulty: setupDifficulty, humanPlayer: setupSide, seed: randomSeed() });
    setScreen('game');
  }, [reset, setupMode, setupDifficulty, setupSide, synth, versus.rules, versus.start]);

  const handlePlay = useCallback(
    (move: Move) => {
      void synth.resume();
      play(move);
      synth.play('impact');
      haptics.trigger('confirm');
    },
    [play, synth, haptics],
  );

  const handleSelect = useCallback(() => {
    void synth.resume();
    synth.play('select');
    haptics.trigger('tap');
  }, [synth, haptics]);

  const handleInvalidMove = useCallback(() => {
    triggerShake();
    synth.play('error');
    haptics.trigger('error');
  }, [triggerShake, synth, haptics]);
  invalidRef.current = handleInvalidMove;

  const changeHomeMode = (page: HomePage) => {
    const match = page === 'vs-ai' || page === 'local-2p';
    setSpecial(match ? null : page);
    if (match) setSetupMode(page);
  };

  return (
    <SkinProvider skin={prefs.skin} colors={prefs.pieceColors}>
    <div className="app-shell" data-testid="app">
      {screen === 'home' ? (
        <HomeScreen
          mode={special ?? setupMode}
          locked={props.locked ?? LOCKED_MODES}
          campaign={<CampaignCard onOpen={campaign.open} />}
          daily={<DailyCard status={puzzles.dailyStatus} streak={puzzles.streak} onPlay={puzzles.openDaily} />}
          puzzles={<TrainingPanel level={puzzles.level} progress={puzzles.progress} onLevel={puzzles.setLevel} onTrain={puzzles.openTraining} />}
          ranked={<RankedCard route={ranked.route} />}
          timeControl={timeControl}
          onTimeControlChange={setTimeControl}
          onQuickMatch={() => online.startOnline({ kind: 'quick', timeControl })}
          onInvite={() => online.startOnline({ kind: 'invite-host', timeControl })}
          difficulty={setupDifficulty}
          humanPlayer={setupSide}
          theme={theme}
          soundEnabled={prefs.soundEnabled}
          stats={versus.rules === 'powers' && setupMode === 'vs-ai' ? versus.stats : stats}
          rules={versus.rules}
          onRulesChange={versus.setRules}
          onModeChange={changeHomeMode}
          onDifficultyChange={(d) => {
            setSetupDifficulty(d);
            updatePrefs({ defaultDifficulty: d });
          }}
          onHumanPlayerChange={setSetupSide}
          onStart={startNewMatch}
          onOpenTutorial={() => setShowTutorial(true)}
          onOpenSettings={openSettings}
          onOpenSkins={() => setShowSettings('skins')}
          onToggleTheme={() => updatePrefs({ theme: theme === 'light' ? 'dark' : 'light' })}
          onToggleSound={() => updatePrefs({ soundEnabled: !prefs.soundEnabled })}
        />
      ) : screen === 'online' ? (
        <OnlineFlow
          flow={online.flow}
          inputMode={effectiveInputMode}
          shaking={shaking}
          rank={ranked.badge}
          hold={ranked.route.change !== null}
          onExit={() => (ranked.route.cancel(), setScreen('home'))}
          onPlayAi={() => (ranked.route.cancel(), setSpecial(null), setSetupMode('vs-ai'), setScreen('home'))}
          onFeedback={ranked.onFeedback}
          onReplay={replay.open}
        />
      ) : (
        <GameScreen
          snapshot={snapshot}
          inputMode={effectiveInputMode}
          shaking={shaking}
          fxBurst={fxBurst}
          onPlay={handlePlay}
          onSelect={handleSelect}
          onInvalidMove={handleInvalidMove}
          onUndo={undo}
          onReset={startNewMatch}
          onBackHome={() => setScreen('home')}
          onOpenSettings={openSettings}
        />
      )}

      {showTutorial ? <TutorialModal onClose={() => setShowTutorial(false)} /> : null}
      {screen === 'game' && showResult && !resultDismissed && snapshot.state.status !== 'in_progress' ? (
        <ResultModal
          snapshot={snapshot}
          stats={stats}
          onRematch={startNewMatch}
          onMenu={() => setScreen('home')}
          onInspect={() => setResultDismissed(true)}
          onReplay={() => replay.open(recordFromLocal(snapshot, dayOf(new Date())))}
        />
      ) : null}
      <OpenSettings.Provider value={openSettings}>
        <Layers replay={replay} puzzles={puzzles} campaign={campaign} versus={versus} ranked={ranked} ai={aiPort} inputMode={effectiveInputMode} hitPace={prefs.hitPace} synth={synth} haptics={haptics} />
      </OpenSettings.Provider>
      <Dialogs open={showSettings} prefs={prefs} onUpdate={updatePrefs} onOpen={setShowSettings} />
    </div>
    </SkinProvider>
  );
}
