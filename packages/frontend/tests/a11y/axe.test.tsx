// @vitest-environment jsdom
import axe from 'axe-core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { App } from '../../src/App';
import { FakeAi } from '../../src/mocks/fake-ai';
import { fakeVersusAi } from '../../src/mocks/fake-versus';
import { RankChange } from '../../src/ranked/RankChange';
import { NEW_PROFILE, settle } from '@ttt/shared/ranked';
import { saveRun } from '../../src/run/run-storage';
import { NO_SHEETS } from '@ttt/shared/battle';
import { runEngine } from '@ttt/shared/run';
import { offer, shopping } from '../run/kit';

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
    render(<App locked={[]} ai={new FakeAi()} />);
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
    render(<App locked={[]} ai={new FakeAi()} />);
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
    expect(screen.getByTestId('map')).toBeTruthy();
    expect(await violations()).toEqual([]);
    click('map-about');
    expect(await violations()).toEqual([]);
    click('map-boss-close');
    click('path-go');
    expect(await violations()).toEqual([]);
    click('battle-help-open');
    expect(await violations()).toEqual([]);
  }, 30_000);

  it('SPEC-032 e SPEC-034: partida com poderes, ranqueada e cena dos pontos', async () => {
    render(<App locked={[]} ai={new FakeAi()} versusAi={fakeVersusAi} />);
    click('open-classic');
    click('rules-powers');
    click('start-game');
    expect(screen.getByTestId('versus-screen')).toBeTruthy();
    expect(await violations()).toEqual([]);
    cleanup();
    render(<App locked={[]} ai={new FakeAi()} />);
    click('open-online');
    click('open-ranked');
    expect(await violations()).toEqual([]);
    cleanup();
    render(<RankChange change={settle(NEW_PROFILE, { points: 1_500, deviation: 80 }, 'win', 1)} onClose={() => undefined} />);
    expect(await violations()).toEqual([]);
  }, 30_000);

  it('SPEC-023: a escolha da ilha', async () => {
    const run = runEngine.start(3);
    saveRun({ ...run, place: { ...run.place, stage: 1, island: null } });
    render(<App locked={[]} ai={new FakeAi()} />);
    click('campaign-card');
    click('choice-0');
    expect(screen.getByTestId('boss-card')).toBeTruthy();
    expect(await violations()).toEqual([]);
  }, 30_000);

  it('loja', async () => {
    const run = shopping({ gold: 12, stalls: ['novelty', 'care'], life: 2, sheets: { ...NO_SHEETS, double: 2 }, offers: [offer({ kind: 'relic', id: 'brasa' }, 5), offer({ kind: 'technique', id: 'swap' }, 20), offer({ kind: 'heal' }, 4, 'care')] });
    saveRun({ ...run, loadout: { ...run.loadout, relics: [{ id: 'esquadro', level: 1 }] } });
    render(<App locked={[]} ai={new FakeAi()} />);
    click('campaign-card');
    click('path-go');
    expect(screen.getByTestId('shop')).toBeTruthy();
    expect(await violations()).toEqual([]);
  }, 30_000);
});
