// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { App } from '../../src/App';
import { LANGUAGES } from '../../src/i18n/languages';
import { setLanguage } from '../../src/i18n/store';
import { FakeAi } from '../../src/mocks/fake-ai';
import { SettingsModal } from '../../src/screens/SettingsModal';
import { DEFAULT_PREFERENCES } from '@ttt/shared/contracts';

beforeEach(() => localStorage.clear());
afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await setLanguage('pt-BR');
});
const at = (id: string) => screen.getByTestId(id);
const choose = (value: string) => fireEvent.change(at('language-select'), { target: { value } });
const html = document.documentElement;

describe('SPEC-016 I6–I7: troca de língua', () => {
  it('no meio da luta muda os textos e mantém a jogada', async () => {
    render(<App locked={[]} ai={new FakeAi()} />);
    fireEvent.click(at('campaign-card'));
    fireEvent.click(at('path-go'));
    fireEvent.click(at('path-go'));
    fireEvent.click(document.querySelector('.battle .ttt-cell[data-playable="true"]')!);
    await waitFor(() => expect(document.querySelectorAll('.battle [data-last-move="true"]')).toHaveLength(1));
    const glyphs = () => document.querySelectorAll('.battle .ttt-cell__glyph--played').length;
    const before = glyphs();
    await act(async () => void (await setLanguage('de')));
    expect(at('battle-screen').textContent).toContain('Der Klecks');
    expect([glyphs(), html.lang, html.dir]).toEqual([before, 'de', 'ltr']);
  });

  it('pelos Ajustes: grava, espelha a tela e deixa tabuleiro e contas como estão', async () => {
    render(<App locked={[]} ai={new FakeAi()} />);
    fireEvent.click(at('open-settings'));
    expect(screen.queryByTestId('language-review')).toBeNull();
    choose('ar');
    await waitFor(() => expect(html.dir).toBe('rtl'));
    expect(at('language-review').textContent).not.toBe('');
    expect(JSON.parse(localStorage.getItem('ttt2:prefs:v1')!).language).toBe('ar');
    fireEvent.click(at('close-settings'));
    fireEvent.click(at('campaign-card'));
    fireEvent.click(at('path-go'));
    fireEvent.click(at('path-go'));
    expect(document.querySelector('.battle .ttt-board')!.getAttribute('dir')).toBe('ltr');
    fireEvent.click(at('battle-help-open'));
    expect(at('battle-help').textContent).toContain('\u206630×2\u2069');
  });

  it('sem rede: avisa, fica na língua atual e não grava a escolha', async () => {
    const fr = LANGUAGES.find((l) => l.code === 'fr')!;
    vi.spyOn(fr, 'load').mockRejectedValue(new Error('offline'));
    const onUpdate = vi.fn();
    render(<SettingsModal prefs={{ ...DEFAULT_PREFERENCES, language: 'pt-BR' }} onUpdate={onUpdate} onClose={() => undefined} />);
    choose('fr');
    await waitFor(() => expect(at('language-failed').textContent).toContain('Não deu para baixar'));
    expect([html.lang, onUpdate.mock.calls.length]).toEqual(['pt-BR', 0]);
  });
});
