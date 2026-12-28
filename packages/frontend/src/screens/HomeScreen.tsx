/**
 * Entrada (SPEC-022 §2.1): o caderno aberto sobre a mesa do sótão. A campanha é a ação
 * principal; clássico, online e puzzles abrem a própria página do caderno.
 */

import { Fragment, useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import type { LocalStats, MatchMode, ThemeId } from '@ttt/shared/contracts';
import { HERO } from '../characters/hero';
import { PixelSprite } from '../characters/PixelSprite';
import type { ItemSprite } from '../items/item';
import { MENU_ART } from '../items/menu';
import { LockedItem, type LockableMode } from '../home/LockedItem';
import { MatchSetup, type MatchSetupProps } from '../home/MatchSetup';
import { focusLost } from '../a11y/focus';
import { useT } from '../i18n/use-i18n';
import { AtticScene } from '../pixel/AtticScene';
import { PageLight } from '../pixel/PageLight';
import { Logo } from '../pixel/Logo';
import { loadProgress } from '../run/progress-storage';
import { homeLine } from '../story/lines';

/** Modo escolhido na entrada: partidas locais, o online (SPEC-008) ou os puzzles (SPEC-010). */
export type HomeMode = MatchMode | 'online' | 'puzzles';
/** `menu` = página de abertura do caderno. */
export type HomePage = HomeMode | 'menu';

export interface HomeScreenProps extends Omit<MatchSetupProps, 'mode' | 'onModeChange'> {
  readonly mode: HomePage;
  readonly onModeChange: (mode: HomePage) => void;
  readonly theme: ThemeId;
  readonly soundEnabled: boolean;
  readonly stats: LocalStats;
  readonly onOpenTutorial: () => void;
  /** Voltou de outra tela: o foco não pode ficar solto. */
  readonly returning?: boolean;
  readonly onOpenSettings: () => void;
  /** SPEC-013: botão exclusivo "Skins/Temas". */
  readonly onOpenSkins?: () => void;
  readonly onToggleTheme: () => void;
  readonly onToggleSound: () => void;
  /** Campanha (SPEC-015): a primeira opção. O clássico vem logo depois. */
  readonly campaign?: ReactNode;
  /** Desafio do dia (SPEC-010). */
  readonly daily?: ReactNode;
  /** Modos ainda fechados, com cadeado e "Em breve" (§2.10). */
  readonly locked?: readonly LockableMode[];
  /** No aplicativo, porta trancada nem aparece: as lojas recusam "Em breve" (SPEC-037 S5). */
  readonly hideLocked?: boolean;
}

type Section = 'classic' | 'online' | 'puzzles';
const sectionOf = (mode: HomeMode): Section => (mode === 'online' || mode === 'puzzles' ? mode : 'classic');
const FIRST_MODE = { classic: 'vs-ai', online: 'online', puzzles: 'puzzles' } as const;

const Art = ({ sprite }: { readonly sprite: ItemSprite }) => <PixelSprite sprite={sprite} pose="item" className="menu-item__art" />;

export function HomeScreen({ theme, soundEnabled, stats, onOpenTutorial, onOpenSettings, onOpenSkins, onToggleTheme, onToggleSound, returning = false, campaign, daily, locked = [], hideLocked = false, ...setup }: HomeScreenProps) {
  const t = useT();
  const { mode, onModeChange } = setup;
  // Lido a cada render: a entrada é redesenhada quando a História fecha.
  const story = loadProgress();
  const section = mode === 'menu' ? null : sectionOf(mode);
  const page = useRef<HTMLDivElement>(null);
  const shown = useRef(section);

  useEffect(() => {
    if (returning && focusLost()) page.current?.querySelector<HTMLElement>(section === null ? 'button' : 'h2')?.focus({ preventScroll: true });
  }, []);

  // Ao virar a página, o foco vai para o título dela; na volta, para o botão que a abriu.
  useEffect(() => {
    const before = shown.current;
    shown.current = section;
    if (before === section) return;
    page.current?.querySelector<HTMLElement>(section === null ? `[data-section="${before}"]` : 'h2')?.focus({ preventScroll: true });
  }, [section]);

  const names: Readonly<Record<Section, string>> = { classic: t('home.classic'), online: t('online.mode'), puzzles: t('puzzles.mode') };
  const open = (id: Section, className: string) => locked.includes(id) ? hideLocked ? null : <LockedItem id={id} name={names[id]} sprite={MENU_ART[id]} className={className} /> : (
    <button type="button" className={className} data-section={id} data-testid={`open-${id}`} onClick={() => onModeChange(FIRST_MODE[id])}>
      <Art sprite={MENU_ART[id]} />
      <span>{names[id]}</span>
    </button>
  );
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && section !== null) onModeChange('menu');
  };

  return (
    <main className="home" data-testid="home-screen" onKeyDown={onKeyDown}>
      <AtticScene light={theme === 'light' ? 'day' : 'night'} />
      <div className="home__topbar">
        <button type="button" className="tag" data-testid="toggle-sound" aria-label={`${t(soundEnabled ? 'home.soundOn' : 'home.soundOff')}. ${t(soundEnabled ? 'home.mute' : 'home.unmute')}`} onClick={onToggleSound}>
          {soundEnabled ? t('home.soundOn') : t('home.soundOff')}
        </button>
        <button type="button" className="tag" data-testid="toggle-theme" aria-label={`${t(theme === 'light' ? 'home.light' : 'home.dark')}. ${t('home.toggleTheme')}`} onClick={onToggleTheme}>
          {t(theme === 'light' ? 'home.light' : 'home.dark')}
        </button>
      </div>

      <div className="notebook px-ui">
        <PageLight scene="attic" light={theme === 'light' ? 'day' : 'night'} />
        <div className="notebook__page notebook__page--cover">
          <Logo />
          <p className="home__tagline">{t('home.tagline')}</p>
          <PixelSprite sprite={HERO} pose="calm" className="home__hero" />
          <p className="home__line">{homeLine(t, Math.floor(Date.now() / 3_600_000))}</p>
          {section === 'classic' ? (
            <p className="home__stats" data-testid="home-stats">{setup.rules === 'powers' ? `${t('home.rulesPowers')}: ` : ''}{t('home.stats', { n: stats.wins, streak: stats.currentStreak })}</p>
          ) : story.pagesRead === 0 ? null : (
            <p className="home__stats" data-testid="home-story">{t('home.pages', { n: story.pagesRead })} · {t('home.books', { n: Object.values(story.notebooks).filter((b) => b.bestInk > 0).length })}</p>
          )}
        </div>

        <div ref={page} className="notebook__page notebook__page--menu" data-page={section ?? 'menu'}>
          {mode === 'menu' || section === null ? (
            <>
              {campaign}
              {open('classic', 'menu-item menu-item--single menu-item--classic')}
              {open('online', 'menu-item menu-item--single menu-item--online')}
              <div className="home__row">
                {locked.includes('daily') ? hideLocked ? null : <LockedItem id="daily" name={t('puzzles.daily')} sprite={MENU_ART.daily} className="menu-item menu-item--small" /> : daily}
                {open('puzzles', 'menu-item menu-item--small')}
              </div>
              <div className="home__row">
                {onOpenSkins === undefined ? null : (
                  <button type="button" className="menu-item menu-item--quiet" data-testid="open-skins" onClick={onOpenSkins}>
                    <Art sprite={MENU_ART.skins} />
                    {/* Nome longo quebra depois da barra. */}
                    <span>{t('home.skins').split('/').map((word, i) => <Fragment key={word}>{i > 0 ? <>/<wbr /></> : null}{word}</Fragment>)}</span>
                  </button>
                )}
                <button type="button" className="menu-item menu-item--quiet" data-testid="open-settings" onClick={onOpenSettings}><Art sprite={MENU_ART.settings} /><span>{t('hud.settings')}</span></button>
                <button type="button" className="menu-item menu-item--quiet" data-testid="open-tutorial" onClick={onOpenTutorial}><Art sprite={MENU_ART.tutorial} /><span>{t('home.tutorial')}</span></button>
              </div>
            </>
          ) : (
            <>
              <div className="setup__head">
                <button type="button" className="menu-item menu-item--quiet" data-testid="home-menu" onClick={() => onModeChange('menu')}>
                  <span className="back-arrow" aria-hidden="true">‹</span> {t('common.back')}
                </button>
                <h2 tabIndex={-1}>{names[section]}</h2>
              </div>
              <MatchSetup {...setup} mode={mode} />
            </>
          )}
        </div>
      </div>
    </main>
  );
}
