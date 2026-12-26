// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { DEFAULT_PREFERENCES, PIECE_COLOR_IDS, SKIN_IDS } from '@ttt/shared/contracts';
import { createWebPreferences } from '../../src/platform/web-preferences';
import { HomeScreen } from '../../src/screens/HomeScreen';
import { SettingsModal } from '../../src/screens/SettingsModal';
import { SkinsModal } from '../../src/screens/SkinsModal';
import { ownsPieceColor, ownsSkin, UNLOCK_ALL } from '../../src/skins/entitlements';
import { pieceTint, tintVars } from '../../src/skins/piece-colors';
import { SkinProvider, SkinScope } from '../../src/skins/skin-context';
import { SkinFrame } from '../../src/skins/skin-frame';

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.documentElement.removeAttribute('style');
  delete document.documentElement.dataset.skin;
});

describe('cor de peça × skin (SPEC-013 §3)', () => {
  it('default devolve a cor nativa da skin (sem tinta)', () => {
    for (const skin of SKIN_IDS) expect(pieceTint(skin, 'default')).toBeNull();
  });

  it('a mesma cor comprada vira um material diferente em cada skin', () => {
    const tints = SKIN_IDS.map((skin) => pieceTint(skin, 'green'));
    expect(tints[0]).toBe('#2f9e55');
    expect(new Set(tints).size).toBe(SKIN_IDS.length);
    expect(pieceTint('wood', 'green')).toContain('#2f9e55');
  });

  it('tintVars sempre traz as 4 chaves; X e O independentes', () => {
    const vars = tintVars('paper', { x: 'green', o: 'default' });
    expect(Object.keys(vars).sort()).toEqual(['--tint-o', '--tint-o-soft', '--tint-x', '--tint-x-soft']);
    expect(vars['--tint-o']).toBe('initial');
    expect(vars['--tint-x']).not.toBe('initial');
  });

  it('o SkinProvider põe a tinta no html e remove quando volta ao padrão', () => {
    const { rerender } = render(<SkinProvider skin="wood" colors={{ x: 'gold', o: 'default' }}><span /></SkinProvider>);
    const style = document.documentElement.style;
    expect(style.getPropertyValue('--tint-x')).toContain('#c9a227');
    expect(style.getPropertyValue('--tint-o')).toBe('');
    rerender(<SkinProvider skin="wood" colors={{ x: 'default', o: 'default' }}><span /></SkinProvider>);
    expect(style.getPropertyValue('--tint-x')).toBe('');
  });

  it('preferência salva as cores; valor inválido volta a default campo a campo', () => {
    const port = createWebPreferences();
    port.savePreferences({ ...DEFAULT_PREFERENCES, pieceColors: { x: 'purple', o: 'teal' } });
    expect(port.loadPreferences().pieceColors).toEqual({ x: 'purple', o: 'teal' });
    localStorage.setItem('ttt2:prefs:v1', JSON.stringify({ ...DEFAULT_PREFERENCES, pieceColors: { x: 'neon', o: 'teal' } }));
    expect(port.loadPreferences().pieceColors).toEqual({ x: 'default', o: 'teal' });
  });
});

describe('posse (SPEC-013 §4)', () => {
  it('fase de teste: tudo liberado', () => {
    expect(UNLOCK_ALL).toBe(true);
    expect(SKIN_IDS.every(ownsSkin)).toBe(true);
    expect(PIECE_COLOR_IDS.every((c) => ownsPieceColor('x', c) && ownsPieceColor('o', c))).toBe(true);
  });
});

describe('Skins/Temas (SPEC-013 A2)', () => {
  const noop = () => undefined;

  it('a Home tem o botão exclusivo "Skins/Temas"', () => {
    const onOpenSkins = vi.fn();
    const { getByTestId } = render(
      <HomeScreen
        mode="menu"
        timeControl="blitz"
        onTimeControlChange={noop}
        onQuickMatch={noop}
        onInvite={noop}
        difficulty="casual"
        humanPlayer={1}
        theme="light"
        soundEnabled
        stats={{ wins: 0, losses: 0, draws: 0, currentStreak: 0, bestStreak: 0 }}
        onModeChange={noop}
        onDifficultyChange={noop}
        onHumanPlayerChange={noop}
        onStart={noop}
        onOpenTutorial={noop}
        onOpenSettings={noop}
        onOpenSkins={onOpenSkins}
        onToggleTheme={noop}
        onToggleSound={noop}
      />,
    );
    const btn = getByTestId('open-skins');
    expect(btn.textContent).toBe('Skins/Temas');
    fireEvent.click(btn);
    expect(onOpenSkins).toHaveBeenCalled();
  });

  it('os Ajustes têm atalho para Skins/Temas (sem o seletor embutido)', () => {
    const onOpenSkins = vi.fn();
    const { getByTestId, queryByTestId } = render(
      <SettingsModal prefs={DEFAULT_PREFERENCES} onUpdate={noop} onClose={noop} onOpenSkins={onOpenSkins} />,
    );
    expect(queryByTestId('skin-wood')).toBeNull();
    fireEvent.click(getByTestId('settings-open-skins'));
    expect(onOpenSkins).toHaveBeenCalled();
  });

  it('4 skins com prévia na própria skin; escolher salva a skin', () => {
    const onUpdate = vi.fn();
    const { getByTestId } = render(<SkinsModal prefs={DEFAULT_PREFERENCES} onUpdate={onUpdate} onClose={noop} />);
    for (const skin of SKIN_IDS) {
      const card = getByTestId(`skin-${skin}`);
      expect(card.getAttribute('aria-checked')).toBe(skin === 'classic' ? 'true' : 'false');
      expect(card.querySelector(`.skin-preview[data-skin="${skin}"] svg[data-mark-skin="${skin === 'classic' ? 'pixel' : skin}"]`)).not.toBeNull();
    }
    fireEvent.click(getByTestId('skin-paper'));
    expect(onUpdate).toHaveBeenCalledWith({ skin: 'paper' });
  });

  it('cor do X e do O em menus separados; escolher muda só aquele símbolo', () => {
    const onUpdate = vi.fn();
    const prefs = { ...DEFAULT_PREFERENCES, skin: 'wood' as const, pieceColors: { x: 'default' as const, o: 'gold' as const } };
    const { getByTestId } = render(<SkinsModal prefs={prefs} onUpdate={onUpdate} onClose={noop} />);
    for (const c of PIECE_COLOR_IDS) {
      expect(getByTestId(`color-x-${c}`)).toBeTruthy();
      expect(getByTestId(`color-o-${c}`)).toBeTruthy();
    }
    expect(getByTestId('color-o-gold').getAttribute('aria-checked')).toBe('true');
    const swatch = getByTestId('color-x-green').querySelector('.skin-preview') as HTMLElement;
    expect(swatch.dataset.skin).toBe('wood');
    expect(swatch.style.getPropertyValue('--tint-x')).toContain('#2f9e55');
    fireEvent.click(getByTestId('color-x-green'));
    expect(onUpdate).toHaveBeenCalledWith({ pieceColors: { x: 'green', o: 'gold' } });
  });
});

describe('moldura por skin (SPEC-013 A4)', () => {
  it.each([
    ['wood', 'skin-frame__branch'],
    ['paper', 'skin-frame__rings'],
    ['pixel', 'skin-frame__px'],
  ] as const)('%s tem ornamento próprio', (skin, cls) => {
    const { getByTestId } = render(<SkinScope skin={skin}><SkinFrame /></SkinScope>);
    const frame = getByTestId('skin-frame');
    expect(frame.dataset.frame).toBe(skin);
    expect(frame.querySelector(`.${cls}`)).not.toBeNull();
  });

  it('clássica não tem moldura', () => {
    const { queryByTestId } = render(<SkinScope skin="classic"><SkinFrame /></SkinScope>);
    expect(queryByTestId('skin-frame')).toBeNull();
  });
});
