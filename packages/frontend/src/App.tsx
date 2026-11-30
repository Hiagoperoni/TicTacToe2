/**
 * App raiz do Ultimate Tic-Tac-Toe (SPEC-005): orquestra Home, Partida,
 * WorkerAi real, Web Audio, hápticos, tema Claro/Escuro e estatísticas locais.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Difficulty } from '@ttt/shared/ai/difficulty';
import type {
  AiPort,
  HapticsPort,
  LocalStats,
  MatchMode,
  PreferencesPort,
  UserPreferences,
} from '@ttt/shared/contracts';
import type { Move, Player } from '@ttt/shared/domain';
import { createSynth } from './audio/synth';
import { createPlatform } from './platform/create-platform';
import { GameScreen } from './screens/GameScreen';
import { HomeScreen } from './screens/HomeScreen';
import { ResultModal } from './screens/ResultModal';
import { SettingsModal } from './screens/SettingsModal';
import { TutorialModal } from './screens/TutorialModal';
import { useGameSession } from './session/use-game-session';
import { WorkerAi } from './session/worker-ai';
import { useIsCompactViewport } from './ui/interaction/viewport';

export interface AppProps {
  readonly ai?: AiPort;
  readonly preferences?: PreferencesPort;
  readonly haptics?: HapticsPort;
}

function randomSeed(): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] || 1;
  }
  return (Date.now() & 0x7fffffff) || 1;
}

export function App(props: AppProps = {}) {
  const hapticsEnabledRef = useRef(true);
  const platform = useMemo(() => createPlatform(() => hapticsEnabledRef.current), []);
  const prefsPort = useMemo(() => props.preferences ?? platform.preferences, [props.preferences, platform]);
  const [prefs, setPrefs] = useState<UserPreferences>(() => prefsPort.loadPreferences());
  const [stats, setStats] = useState<LocalStats>(() => prefsPort.loadStats());

  hapticsEnabledRef.current = prefs.hapticsEnabled;
  const haptics = useMemo(() => props.haptics ?? platform.haptics, [props.haptics, platform]);

  const synth = useMemo(() => createSynth({ initialMuted: !prefs.soundEnabled }), []);
  useEffect(() => {
    synth.setMuted(!prefs.soundEnabled);
  }, [prefs.soundEnabled, synth]);

  useEffect(() => {
    document.documentElement.dataset.theme = prefs.theme;
    platform.syncSystemTheme(prefs.theme);
  }, [prefs.theme, platform]);

  const workerRef = useRef<WorkerAi | null>(null);
  useEffect(() => {
    if (props.ai !== undefined) return;
    const worker = new WorkerAi();
    workerRef.current = worker;
    return () => {
      worker.dispose();
      if (workerRef.current === worker) workerRef.current = null;
    };
  }, [props.ai]);

  const aiPort = useMemo<AiPort>(
    () =>
      props.ai ?? {
        request: (req) => {
          if (workerRef.current === null) workerRef.current = new WorkerAi();
          return workerRef.current.request(req);
        },
      },
    [props.ai],
  );

  const [screen, setScreen] = useState<'home' | 'game'>('home');
  const [setupMode, setSetupMode] = useState<MatchMode>('vs-ai');
  const [setupDifficulty, setSetupDifficulty] = useState<Difficulty>(prefs.defaultDifficulty);
  const [setupSide, setSetupSide] = useState<Player>(1);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [resultDismissed, setResultDismissed] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [fxBurst, setFxBurst] = useState<{
    readonly key: number;
    readonly board: number | null;
    readonly color: string;
    readonly intensity: 'quadrant' | 'victory';
  }>({ key: 0, board: null, color: '#2563EB', intensity: 'quadrant' });

  const { snapshot, play, undo, reset, error } = useGameSession({
    ai: aiPort,
    mode: setupMode,
    difficulty: setupDifficulty,
    humanPlayer: setupSide,
    seed: randomSeed(),
  });

  const isCompact = useIsCompactViewport();
  const effectiveInputMode = isCompact ? prefs.mobileInputMode : 'direct';
  const recordedGameRef = useRef<boolean>(false);

  useEffect(() => {
    return platform.onHardwareBack(() => {
      if (showTutorial) {
        setShowTutorial(false);
        return true;
      }
      if (showSettings) {
        setShowSettings(false);
        return true;
      }
      if (screen === 'game') {
        setScreen('home');
        return true;
      }
      return false;
    });
  }, [platform, showTutorial, showSettings, screen]);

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
    const timer = setTimeout(() => setShaking(false), 160);
    return () => clearTimeout(timer);
  }, [shaking]);

  useEffect(() => {
    if (error !== null) triggerShake();
  }, [error, triggerShake]);

  useEffect(() => {
    if (snapshot.lastCapturedBoard !== null && snapshot.state.status === 'in_progress') {
      synth.play('quadrantWin');
      haptics.trigger('quadrantWin');
      const winnerColor = snapshot.state.player === 2 ? '#2563EB' : '#E14B32';
      setFxBurst((prev) => ({
        key: prev.key + 1,
        board: snapshot.lastCapturedBoard,
        color: winnerColor,
        intensity: 'quadrant',
      }));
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
      const winColor = snapshot.state.winner === 1 ? '#2563EB' : '#E14B32';
      setFxBurst((prev) => ({ key: prev.key + 1, board: null, color: winColor, intensity: 'victory' }));
    }

    if (snapshot.mode === 'vs-ai' && !recordedGameRef.current) {
      recordedGameRef.current = true;
      setStats((prev) => {
        const isWin = snapshot.state.winner === snapshot.humanPlayer;
        const isDraw = snapshot.state.status === 'draw';
        const nextStreak = isWin ? prev.currentStreak + 1 : isDraw ? prev.currentStreak : 0;
        const next: LocalStats = {
          wins: prev.wins + (isWin ? 1 : 0),
          losses: prev.losses + (!isWin && !isDraw ? 1 : 0),
          draws: prev.draws + (isDraw ? 1 : 0),
          currentStreak: nextStreak,
          bestStreak: Math.max(prev.bestStreak, nextStreak),
        };
        prefsPort.saveStats(next);
        return next;
      });
    }

    const timer = setTimeout(() => setShowResult(true), 340);
    return () => clearTimeout(timer);
  }, [snapshot.state.status, snapshot.state.winner, snapshot.mode, snapshot.humanPlayer, screen, synth, haptics, prefsPort]);

  const startNewMatch = useCallback(() => {
    void synth.resume();
    setResultDismissed(false);
    setShowResult(false);
    recordedGameRef.current = false;
    reset({ mode: setupMode, difficulty: setupDifficulty, humanPlayer: setupSide, seed: randomSeed() });
    setScreen('game');
  }, [reset, setupMode, setupDifficulty, setupSide, synth]);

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

  return (
    <div className="app-shell" data-testid="app">
      {screen === 'home' ? (
        <HomeScreen
          mode={setupMode}
          difficulty={setupDifficulty}
          humanPlayer={setupSide}
          theme={prefs.theme}
          soundEnabled={prefs.soundEnabled}
          stats={stats}
          onModeChange={setSetupMode}
          onDifficultyChange={(d) => {
            setSetupDifficulty(d);
            updatePrefs({ defaultDifficulty: d });
          }}
          onHumanPlayerChange={setSetupSide}
          onStart={startNewMatch}
          onOpenTutorial={() => setShowTutorial(true)}
          onOpenSettings={() => setShowSettings(true)}
          onToggleTheme={() => updatePrefs({ theme: prefs.theme === 'light' ? 'dark' : 'light' })}
          onToggleSound={() => updatePrefs({ soundEnabled: !prefs.soundEnabled })}
        />
      ) : (
        <GameScreen
          snapshot={snapshot}
          inputMode={effectiveInputMode}
          theme={prefs.theme}
          soundEnabled={prefs.soundEnabled}
          shaking={shaking}
          fxBurst={fxBurst}
          onPlay={handlePlay}
          onSelect={handleSelect}
          onInvalidMove={handleInvalidMove}
          onUndo={undo}
          onReset={startNewMatch}
          onBackHome={() => setScreen('home')}
          onToggleTheme={() => updatePrefs({ theme: prefs.theme === 'light' ? 'dark' : 'light' })}
          onToggleSound={() => updatePrefs({ soundEnabled: !prefs.soundEnabled })}
          onOpenSettings={() => setShowSettings(true)}
        />
      )}

      {showTutorial ? <TutorialModal onClose={() => setShowTutorial(false)} /> : null}
      {showSettings ? (
        <SettingsModal prefs={prefs} onUpdate={updatePrefs} onClose={() => setShowSettings(false)} />
      ) : null}
      {screen === 'game' && showResult && !resultDismissed && snapshot.state.status !== 'in_progress' ? (
        <ResultModal
          snapshot={snapshot}
          stats={stats}
          onRematch={startNewMatch}
          onMenu={() => setScreen('home')}
          onInspect={() => setResultDismissed(true)}
        />
      ) : null}
    </div>
  );
}
