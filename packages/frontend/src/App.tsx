/**
 * App raiz (SPEC-005): orquestra Home, Partida,
 * WorkerAi real, Web Audio, hápticos, tema Claro/Escuro e estatísticas locais.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Difficulty } from '@ttt/shared/ai/difficulty';
import type { AiPort, HapticsPort, MatchMode, PreferencesPort, UserPreferences, VersusAiPort } from '@ttt/shared/contracts';
import { DEFAULT_TIME_CONTROL, type TimeControlId } from '@ttt/shared/contracts';
import type { Move, Player } from '@ttt/shared/domain';
import { LeaveDialog } from './app/LeaveDialog';
import { useAppliedPrefs } from './app/use-applied-prefs';
import { InviteDialogs, useInviteGuard } from './app/InviteGuard';
import { useLeave } from './app/use-leave';
import { createSynth } from './audio/synth';
import { CampaignCard, useCampaignRoute } from './battle/Campaign';
import { safeStorage } from './platform/safe-storage';
import { createPlatform } from './platform/create-platform';
import { LOCKED_MODES, type LockableMode } from './home/LockedItem';
import { GameScreen } from './screens/GameScreen';
import { HomeScreen, type HomePage } from './screens/HomeScreen';
import { OnlineFlow } from './online/OnlineFlow';
import { useOnlineApp, useRoomLive, type InviteOpener } from './online/use-online-app';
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
import { trained } from './lessons/lesson-book';
import { useMatchMoments } from './session/use-match-moments';
import { useGameSession } from './session/use-game-session';
import { randomSeed, useAiPort } from './session/use-ai-port';
import { RankedCard } from './ranked/RankedLayer';
import { useRankedApp } from './ranked/use-ranked-app';
import { useVersusRoute } from './versus/VersusLayer';
import { useIsCompactViewport } from './ui/interaction/viewport';

const DEVICE = safeStorage('localStorage');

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
  const [showTutorial, setShowTutorial] = useState<false | 'read' | 'train'>(false);
  const [showSettings, setShowSettings] = useState<OpenDialog>(false);
  const openSettings = useCallback(() => setShowSettings('settings'), []);
  const [shaking, setShaking] = useState(false);

  const { snapshot, play, undo, reset, error } = useGameSession({
    ai: aiPort,
    mode: setupMode,
    difficulty: setupDifficulty,
    humanPlayer: setupSide,
    seed: randomSeed(),
  });

  const invalidRef = useRef<() => void>(() => undefined);
  const showOnline = useCallback(() => setScreen('online'), []);
  const guard = useRef<InviteOpener>((_valid, enter) => enter());
  const online = useOnlineApp({ synth, haptics, onInvalid: () => invalidRef.current(), showOnline, guard });
  const ranked = useRankedApp(online);
  const replay = useReplayRoute();
  const puzzles = usePuzzleRoute(DEVICE);
  const campaign = useCampaignRoute();
  const versus = useVersusRoute(prefsPort, props.versusAi);

  const isCompact = useIsCompactViewport();
  const effectiveInputMode = isCompact ? prefs.mobileInputMode : 'direct';
  const moments = useMatchMoments({ snapshot, active: screen === 'game', synth, haptics, record: recordStats });
  const leave = useLeave(screen === 'game' && snapshot.state.status === 'in_progress' && snapshot.state.moveCount > 0);
  const liveOnline = useRoomLive(online.flow) && screen === 'online';
  const invited = useInviteGuard((screen === 'game' && snapshot.state.status === 'in_progress' && snapshot.state.moveCount > 0) || (versus.match !== null && versus.live) || liveOnline, () => (setShowSettings(false), setShowTutorial(false)));
  // Convite aberto por cima de outra coisa: pergunta, fecha o que estava aberto e só então entra (SPEC-036 §6).
  guard.current = (valid, enter) =>
    invited.open(valid, () => {
      // A derrota conta, mas a cena dela não cobre a sala nova com o relógio correndo.
      if (liveOnline) ranked.route.settle('loss');
      ranked.route.cancel();
      ranked.route.dismiss();
      for (const layer of [replay, puzzles, campaign, versus, ranked.route]) layer.close();
      setShowSettings(false);
      setShowTutorial(false);
      enter();
    });
  const goHome = useCallback(() => setScreen('home'), []);
  /** Já saiu da entrada uma vez: na volta, ela recebe o foco. */
  const away = useRef(false);
  if (screen !== 'home') away.current = true;

  useEffect(() => {
    return platform.onHardwareBack(() => {
      if (invited.asking) return (invited.stay(), true);
      if (showSettings !== false) return (setShowSettings(false), true);
      if (replay.record !== null) return (replay.close(), true);
      if (campaign.active) return (campaign.close(), true);
      if (ranked.back()) return true;
      if (versus.match !== null) return (versus.back.current(), true);
      if (puzzles.session !== null) return (puzzles.close(), true);
      if (showTutorial) return (setShowTutorial(false), true);
      if (leave.asking) return (leave.stay(), true);
      if (screen === 'game') return (leave.ask(goHome), true);
      if (screen === 'online') online.flow.cancel();
      if (screen !== 'home') {
        setScreen('home');
        return true;
      }
      return special !== 'menu' && (setSpecial('menu'), true);
    });
  }, [platform, showTutorial, showSettings, screen, special, online.flow, replay.record, replay.close, puzzles.session, puzzles.close, campaign.active, campaign.close, versus.match, versus.back, leave.asking, leave.ask, invited.asking, ranked.route.active, ranked.route.change]);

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

  const startNewMatch = useCallback(() => {
    void synth.resume();
    if (setupMode === 'vs-ai' && versus.rules === 'powers') return versus.start({ difficulty: setupDifficulty, humanPlayer: setupSide });
    moments.begin();
    reset({ mode: setupMode, difficulty: setupDifficulty, humanPlayer: setupSide, seed: randomSeed() });
    setScreen('game');
  }, [reset, setupMode, setupDifficulty, setupSide, synth, versus.rules, versus.start, moments.begin]);

  const handlePlay = useCallback(
    (move: Move) => {
      void synth.resume();
      play(move); // o som é de `useMatchMoments`: peça ou quadrante fechado, um só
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
          hideLocked={platform.isNative}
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
          onOpenTutorial={() => setShowTutorial('read')}
          onTrain={trained() ? undefined : () => setShowTutorial('train')}
          returning={away.current}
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
          fxBurst={moments.burst}
          onPlay={handlePlay}
          onSelect={handleSelect}
          onInvalidMove={handleInvalidMove}
          onUndo={undo}
          onReset={() => leave.ask(startNewMatch)}
          onBackHome={() => leave.ask(goHome)}
          onOpenSettings={openSettings}
        />
      )}

      {showTutorial !== false ? <TutorialModal train={showTutorial === 'train'} onClose={() => setShowTutorial(false)} /> : null}
      {leave.asking ? <LeaveDialog onStay={leave.stay} onLeave={leave.go} /> : null}
      {screen === 'game' && moments.showResult ? (
        <ResultModal
          snapshot={snapshot}
          stats={stats}
          onRematch={startNewMatch}
          onMenu={goHome}
          onInspect={moments.inspect}
          onReplay={() => replay.open(recordFromLocal(snapshot, dayOf(new Date())))}
        />
      ) : null}
      <OpenSettings.Provider value={openSettings}>
        <Layers replay={replay} puzzles={puzzles} campaign={campaign} versus={versus} ranked={ranked} ai={aiPort} inputMode={effectiveInputMode} hitPace={prefs.hitPace} synth={synth} haptics={haptics} />
      </OpenSettings.Provider>
      {invited.asking ? <div className="app-dialogs"><InviteDialogs guard={invited} counts={liveOnline} /></div> : null}
      <Dialogs open={showSettings} prefs={prefs} onUpdate={updatePrefs} onOpen={setShowSettings} />
    </div>
    </SkinProvider>
  );
}
