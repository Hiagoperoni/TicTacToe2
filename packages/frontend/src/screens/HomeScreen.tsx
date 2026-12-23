/**
 * Tela inicial minimalista (SPEC-005 R5.5): escolha de modo, dificuldade e lado.
 */

import type { ReactNode } from 'react';
import { useT } from '../i18n/use-i18n';
import { TIME_CONTROL_PACE, timeControlLabel } from '../online/time-control-label';
import type { Difficulty } from '@ttt/shared/ai/difficulty';
import { TIME_CONTROL_IDS, type LocalStats, type MatchMode, type ThemeId, type TimeControlId } from '@ttt/shared/contracts';
import type { Player } from '@ttt/shared/domain';
import { Mark } from '../ui/marks';

/** Modo escolhido na Home: partidas locais, o online (SPEC-008) ou os puzzles (SPEC-010). */
export type HomeMode = MatchMode | 'online' | 'puzzles';

export interface HomeScreenProps {
  readonly mode: HomeMode;
  readonly timeControl: TimeControlId;
  readonly onTimeControlChange: (tc: TimeControlId) => void;
  readonly onQuickMatch: () => void;
  readonly onInvite: () => void;
  readonly difficulty: Difficulty;
  readonly humanPlayer: Player;
  readonly theme: ThemeId;
  readonly soundEnabled: boolean;
  readonly stats: LocalStats;
  readonly onModeChange: (mode: HomeMode) => void;
  readonly onDifficultyChange: (difficulty: Difficulty) => void;
  readonly onHumanPlayerChange: (player: Player) => void;
  readonly onStart: () => void;
  readonly onOpenTutorial: () => void;
  readonly onOpenSettings: () => void;
  /** SPEC-013: botão exclusivo "Skins/Temas". */
  readonly onOpenSkins?: () => void;
  readonly onToggleTheme: () => void;
  readonly onToggleSound: () => void;
  /** SPEC-010: card do Desafio do dia (sempre visível) e painel de treino. */
  readonly daily?: ReactNode;
  readonly puzzles?: ReactNode;
}

const DIFFICULTIES: readonly Difficulty[] = ['iniciante', 'casual', 'competitivo', 'mestre'];

export function HomeScreen({
  mode,
  timeControl,
  onTimeControlChange,
  onQuickMatch,
  onInvite,
  difficulty,
  humanPlayer,
  theme,
  soundEnabled,
  stats,
  onModeChange,
  onDifficultyChange,
  onHumanPlayerChange,
  onStart,
  onOpenTutorial,
  onOpenSettings,
  onOpenSkins,
  onToggleTheme,
  onToggleSound,
  daily,
  puzzles,
}: HomeScreenProps) {
  const t = useT();
  return (
    <section className="home" data-testid="home-screen">
      <div className="home__topbar">
        <span className="home__badge" data-testid="home-stats">
          {t('home.stats', { n: stats.wins, streak: stats.currentStreak })}
        </span>
        <div className="home__actions-top">
          <button
            type="button"
            className="icon-btn"
            data-testid="toggle-sound"
            aria-label={soundEnabled ? t('home.mute') : t('home.unmute')}
            onClick={onToggleSound}
          >
            {soundEnabled ? t('home.soundOn') : t('home.soundOff')}
          </button>
          <button
            type="button"
            className="icon-btn"
            data-testid="toggle-theme"
            aria-label={t('home.toggleTheme')}
            onClick={onToggleTheme}
          >
            {theme === 'light' ? t('home.dark') : t('home.light')}
          </button>
          {onOpenSkins !== undefined ? (
            <button type="button" className="icon-btn icon-btn--skins" data-testid="open-skins" onClick={onOpenSkins}>
              {t('home.skins')}
            </button>
          ) : null}
          <button type="button" className="icon-btn" data-testid="open-settings" onClick={onOpenSettings}>
            {t('hud.settings')}
          </button>
        </div>
      </div>

      <div className="home__hero">
        <div className="home__logo" aria-hidden="true">
          <span className="ttt-cell__glyph--x"><Mark id="X" /></span>
          <span className="ttt-cell__glyph--o"><Mark id="O" /></span>
          <span className="ttt-cell__glyph--o"><Mark id="O" /></span>
          <span className="ttt-cell__glyph--x"><Mark id="X" /></span>
        </div>
        <h1 className="home__title">Ultimate Tic-Tac-Toe</h1>
        <p className="home__subtitle">{t('home.subtitle')}</p>
      </div>

      {daily}

      <div className="home__card">
        <div>
          <div className="home__field-label">{t('home.mode')}</div>
          <div className="segmented" role="group" aria-label={t('home.mode')}>
            <button
              type="button"
              className="segmented__item"
              data-testid="mode-vs-ai"
              aria-pressed={mode === 'vs-ai'}
              onClick={() => onModeChange('vs-ai')}
            >
              {t('home.vsAi')}
            </button>
            <button
              type="button"
              className="segmented__item"
              data-testid="mode-local-2p"
              aria-pressed={mode === 'local-2p'}
              onClick={() => onModeChange('local-2p')}
            >
              {t('home.local2p')}
            </button>
            <button
              type="button"
              className="segmented__item"
              data-testid="mode-online"
              aria-pressed={mode === 'online'}
              onClick={() => onModeChange('online')}
            >
              {t('online.mode')}
            </button>
            <button
              type="button"
              className="segmented__item"
              data-testid="mode-puzzles"
              aria-pressed={mode === 'puzzles'}
              onClick={() => onModeChange('puzzles')}
            >
              {t('puzzles.mode')}
            </button>
          </div>
        </div>

        {mode === 'vs-ai' ? (
          <>
            <div>
              <div className="home__field-label">{t('home.difficulty')}</div>
              <div className="segmented" role="group" aria-label={t('home.difficulty')}>
                {DIFFICULTIES.map((id) => (
                  <button
                    key={id}
                    type="button"
                    className="segmented__item"
                    data-testid={`diff-${id}`}
                    aria-pressed={difficulty === id}
                    onClick={() => onDifficultyChange(id)}
                  >
                    {t(`difficulty.${id}`)}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="home__field-label">{t('home.side')}</div>
              <div className="segmented" role="group" aria-label={t('home.sideChoice')}>
                <button
                  type="button"
                  className="segmented__item"
                  data-testid="side-x"
                  aria-pressed={humanPlayer === 1}
                  onClick={() => onHumanPlayerChange(1)}
                >
                  {t('home.sideX')}
                </button>
                <button
                  type="button"
                  className="segmented__item"
                  data-testid="side-o"
                  aria-pressed={humanPlayer === 2}
                  onClick={() => onHumanPlayerChange(2)}
                >
                  {t('home.sideO')}
                </button>
              </div>
            </div>
          </>
        ) : null}

        {mode === 'online' ? (
          <>
            <div>
              <div className="home__field-label">{t('online.pace')}</div>
              <div className="segmented" role="group" aria-label={t('online.pace')}>
                {TIME_CONTROL_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    className="segmented__item segmented__item--stacked"
                    data-testid={`tc-${id}`}
                    aria-pressed={timeControl === id}
                    aria-label={timeControlLabel(t, id)}
                    onClick={() => onTimeControlChange(id)}
                  >
                    <span>{t(`online.${id}`)}</span>
                    <small>{TIME_CONTROL_PACE[id]}</small>
                  </button>
                ))}
              </div>
            </div>
            <button type="button" className="primary-btn" data-testid="online-quick" onClick={onQuickMatch}>
              {t('online.quick')}
            </button>
            <button type="button" className="secondary-btn" data-testid="online-invite" onClick={onInvite}>
              {t('online.invite')}
            </button>
          </>
        ) : mode === 'puzzles' ? (
          puzzles
        ) : (
          <button type="button" className="primary-btn" data-testid="start-game" onClick={onStart}>
            {t('home.start')}
          </button>
        )}
      </div>

      <div className="home__footer">
        <button type="button" className="secondary-btn" data-testid="open-tutorial" onClick={onOpenTutorial}>
          {t('home.tutorial')}
        </button>
      </div>
    </section>
  );
}
