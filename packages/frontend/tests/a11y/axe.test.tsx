// @vitest-environment jsdom
import axe from 'axe-core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { App } from '../../src/App';
import { FakeAi } from '../../src/mocks/fake-ai';
import { saveRun } from '../../src/run/run-storage';
import { runEngine } from '@ttt/shared/run';

beforeEach(() => localStorage.clear());
afterEach(cleanup);
const click = (id: string) => fireEvent.click(screen.getByTestId(id));

/** jsdom não calcula cor nem posição: o contraste tem teste próprio. */
async function violations(): Promise<string[]> {
  const result = await axe.run(document.body, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } });
  return result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html.slice(0, 160)).join(' | ')}`);
}

describe('SPEC-016 I11: estrutura acessível', () => {
  it('Home, ajustes, skins e tutorial', async () => {
    render(<App ai={new FakeAi()} />);
    expect(await violations()).toEqual([]);
    click('open-settings');
    expect(await violations()).toEqual([]);
    click('settings-open-skins');
    expect(await violations()).toEqual([]);
    click('close-skins');
    click('open-tutorial');
    expect(await violations()).toEqual([]);
  }, 30_000);

  it('partida, percurso, luta e "como funciona"', async () => {
    render(<App ai={new FakeAi()} />);
    click('open-classic');
    expect(await violations()).toEqual([]);
    click('start-game');
    expect(await violations()).toEqual([]);
    click('back-home');
    click('home-menu');
    click('campaign-card');
    expect(await violations()).toEqual([]);
    click('story-skip');
    expect(await violations()).toEqual([]);
    click('path-go');
    expect(await violations()).toEqual([]);
    click('battle-help-open');
    expect(await violations()).toEqual([]);
  }, 30_000);

  it('loja', async () => {
    const start = runEngine.start(3);
    saveRun({ ...start, stage: 'shop', gold: 12, offers: [{ card: { kind: 'relic', id: 'brasa' }, price: 5, sold: false }, { card: { kind: 'technique', id: 'swap' }, price: 20, sold: false }], loadout: { ...start.loadout, relics: [{ id: 'esquadro', level: 1 }] } });
    render(<App ai={new FakeAi()} />);
    click('campaign-card');
    click('path-go');
    expect(screen.getByTestId('shop')).toBeTruthy();
    expect(await violations()).toEqual([]);
  }, 30_000);
});
