/**
 * Tela inicial minimalista (SPEC-005 R5.5): escolha de modo, dificuldade e lado.
 */

import { COPY } from '../copy/pt-br';
import type { Difficulty } from '@ttt/shared/ai/difficulty';
import type { LocalStats, MatchMode, ThemeId } from '@ttt/shared/contracts';
import type { Player } from '@ttt/shared/domain';
import { Mark } from '../ui/marks';

export interface HomeScreenProps {
  readonly mode: MatchMode;
  readonly difficulty: Difficulty;
  readonly humanPlayer: Player;
  readonly theme: ThemeId;
  readonly soundEnabled: boolean;
  readonly stats: LocalStats;
  readonly onModeChange: (mode: MatchMode) => void;
  readonly onDifficultyChange: (difficulty: Difficulty) => void;
  readonly onHumanPlayerChange: (player: Player) => void;
  readonly onStart: () => void;
  readonly onOpenTutorial: () => void;
  readonly onOpenSettings: () => void;
  readonly onToggleTheme: () => void;
  readonly onToggleSound: () => void;
}

const DIFFICULTIES: readonly { readonly id: Difficulty; readonly label: string }[] = [
  { id: 'iniciante', label: 'Iniciante' },
  { id: 'casual', label: 'Casual' },
  { id: 'competitivo', label: 'Difícil' },
  { id: 'mestre', label: 'Mestre' },
];

export function HomeScreen({
  mode,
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
  onToggleTheme,
  onToggleSound,
}: HomeScreenProps) {
  return (
    <section className="home" data-testid="home-screen">
      <div className="home__topbar">
        <span className="home__badge" data-testid="home-stats">
          {COPY.home.stats(stats.wins, stats.currentStreak)}
        </span>
        <div className="home__actions-top">
          <button
            type="button"
            className="icon-btn"
            data-testid="toggle-sound"
            aria-label={soundEnabled ? 'Silenciar som' : 'Ativar som'}
            onClick={onToggleSound}
          >
            {soundEnabled ? 'Som: On' : 'Som: Off'}
          </button>
          <button
            type="button"
            className="icon-btn"
            data-testid="toggle-theme"
            aria-label="Alternar tema claro e escuro"
            onClick={onToggleTheme}
          >
            {theme === 'light' ? 'Escuro' : 'Claro'}
          </button>
          <button type="button" className="icon-btn" data-testid="open-settings" onClick={onOpenSettings}>
            Ajustes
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
        <p className="home__subtitle">Cada jogada envia seu oponente para o próximo quadrante.</p>
      </div>

      <div className="home__card">
        <div>
          <div className="home__field-label">Modo de jogo</div>
          <div className="segmented" role="group" aria-label="Modo de jogo">
            <button
              type="button"
              className="segmented__item"
              data-testid="mode-vs-ai"
              aria-pressed={mode === 'vs-ai'}
              onClick={() => onModeChange('vs-ai')}
            >
              Contra IA
            </button>
            <button
              type="button"
              className="segmented__item"
              data-testid="mode-local-2p"
              aria-pressed={mode === 'local-2p'}
              onClick={() => onModeChange('local-2p')}
            >
              2 Jogadores
            </button>
          </div>
        </div>

        {mode === 'vs-ai' ? (
          <>
            <div>
              <div className="home__field-label">Dificuldade</div>
              <div className="segmented" role="group" aria-label="Dificuldade">
                {DIFFICULTIES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="segmented__item"
                    data-testid={`diff-${item.id}`}
                    aria-pressed={difficulty === item.id}
                    onClick={() => onDifficultyChange(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="home__field-label">Você joga com</div>
              <div className="segmented" role="group" aria-label="Escolha de símbolo">
                <button
                  type="button"
                  className="segmented__item"
                  data-testid="side-x"
                  aria-pressed={humanPlayer === 1}
                  onClick={() => onHumanPlayerChange(1)}
                >
                  X (começa)
                </button>
                <button
                  type="button"
                  className="segmented__item"
                  data-testid="side-o"
                  aria-pressed={humanPlayer === 2}
                  onClick={() => onHumanPlayerChange(2)}
                >
                  O (2º turno)
                </button>
              </div>
            </div>
          </>
        ) : null}

        <button type="button" className="primary-btn" data-testid="start-game" onClick={onStart}>
          Jogar partida
        </button>
      </div>

      <div className="home__footer">
        <button type="button" className="secondary-btn" data-testid="open-tutorial" onClick={onOpenTutorial}>
          Como jogar
        </button>
      </div>
    </section>
  );
}
