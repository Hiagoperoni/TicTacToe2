// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { DEFAULT_PREFERENCES, SKIN_IDS, type SkinId } from '@ttt/shared/contracts';
import { createWebPreferences } from '../../src/platform/web-preferences';
import { SettingsModal } from '../../src/screens/SettingsModal';
import { paperVariant, spritePath } from '../../src/skins/mark-shapes';
import { SkinProvider, SkinScope } from '../../src/skins/skin-context';
import { MacroStamp, Mark } from '../../src/ui/marks';

afterEach(() => {
  cleanup();
  localStorage.clear();
  delete document.documentElement.dataset.skin;
});

describe('SkinProvider (SPEC-012 A1)', () => {
  it('reflete a skin em html[data-skin] e monta o filtro de grafite uma vez', () => {
    const { rerender, container } = render(<SkinProvider skin="wood"><span /></SkinProvider>);
    expect(document.documentElement.dataset.skin).toBe('wood');
    expect(container.querySelectorAll('#ttt-pencil')).toHaveLength(1);
    rerender(<SkinProvider skin="paper"><span /></SkinProvider>);
    expect(document.documentElement.dataset.skin).toBe('paper');
  });

  it('fora do provider a peça é a clássica', () => {
    const { container } = render(<Mark id="X" />);
    expect(container.querySelector('svg')?.getAttribute('data-mark-skin')).toBe('classic');
  });
});

describe('preferência persistida (SPEC-012 A1)', () => {
  it('lê a skin salva e troca valor inválido pela clássica', () => {
    const port = createWebPreferences();
    port.savePreferences({ ...DEFAULT_PREFERENCES, skin: 'pixel' });
    expect(port.loadPreferences().skin).toBe('pixel');
    localStorage.setItem('ttt2:prefs:v1', JSON.stringify({ ...DEFAULT_PREFERENCES, skin: 'ouro' }));
    expect(port.loadPreferences().skin).toBe('classic');
  });
});

describe('geometria das peças por skin (SPEC-012 A2)', () => {
  it.each(SKIN_IDS)('%s desenha X, O e o carimbo de empate', (skin: SkinId) => {
    const { container } = render(
      <SkinScope skin={skin}>
        <Mark id="X" />
        <Mark id="O" />
        <MacroStamp id="D" />
      </SkinScope>,
    );
    const svgs = container.querySelectorAll('svg');
    expect(svgs).toHaveLength(3);
    svgs.forEach((svg) => {
      expect(svg.getAttribute('data-mark-skin')).toBe(skin);
      expect(svg.classList.contains(`ttt-mark--${skin}`)).toBe(true);
      expect(svg.querySelectorAll('path, rect, circle').length).toBeGreaterThan(0);
    });
  });

  it('madeira e pixel são peças preenchidas (sem traço desenhado por pathLength)', () => {
    for (const skin of ['wood', 'pixel'] as const) {
      const { container, unmount } = render(<SkinScope skin={skin}><Mark id="O" /></SkinScope>);
      expect(container.querySelector('[pathLength]')).toBeNull();
      unmount();
    }
  });

  it('papel: variação determinística pela semente, e as 3 existem', () => {
    expect(paperVariant(0)).toBe(paperVariant(3));
    expect(paperVariant(-1)).toBe(2);
    const paths = [0, 1, 2].map((seed) => {
      const { container, unmount } = render(<SkinScope skin="paper"><Mark id="O" seed={seed} /></SkinScope>);
      const d = container.querySelector('path')?.getAttribute('d');
      unmount();
      return d;
    });
    expect(new Set(paths).size).toBe(3);
  });

  it('papel: o X tem dois traços, o segundo marcado para desenhar depois', () => {
    const { container } = render(<SkinScope skin="paper"><Mark id="X" seed={4} /></SkinScope>);
    expect(container.querySelectorAll('path[data-stroke="2"]').length).toBeGreaterThan(0);
  });

  it('pixel: um quadrado por pixel aceso, alinhado à grade', () => {
    const d = spritePath(['X.', '.X']);
    expect(d.match(/M/g)).toHaveLength(2);
    expect(d).toContain('M1.40 1.40');
  });
});

describe('seletor de skin nos Ajustes (SPEC-012 A6)', () => {
  it('mostra 4 cartões com prévia na própria skin e salva a escolha', () => {
    const onUpdate = vi.fn();
    const { getByTestId } = render(
      <SettingsModal prefs={{ ...DEFAULT_PREFERENCES, skin: 'classic' }} onUpdate={onUpdate} onClose={() => undefined} />,
    );
    for (const skin of SKIN_IDS) {
      const card = getByTestId(`skin-${skin}`);
      expect(card.getAttribute('aria-checked')).toBe(skin === 'classic' ? 'true' : 'false');
      expect(card.querySelector(`.skin-preview[data-skin="${skin}"] svg[data-mark-skin="${skin}"]`)).not.toBeNull();
    }
    fireEvent.click(getByTestId('skin-paper'));
    expect(onUpdate).toHaveBeenCalledWith({ skin: 'paper' });
  });
});
