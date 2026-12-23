// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FINISH_IDS, RELIC_IDS, SUPPLY_IDS, TECHNIQUE_IDS, type BattleState, type OwnedRelic, type RunState, type ShopCard } from '@ttt/shared/contracts';
import { runEngine } from '@ttt/shared/run';
import { ENVELOPE } from '../../src/items/envelope';
import { ITEM_ART } from '../../src/items/ItemIcon';
import { Shop } from '../../src/run/Shop';
import { BattleScreen } from '../../src/screens/BattleScreen';
import { LOADOUT, PAIR, engineAt, manualAi } from '../battle/kit';

afterEach(cleanup);
const css = readFileSync('packages/frontend/src/styles/characters.css', 'utf8');
const text = (id: string) => screen.getByTestId(id).textContent;
const offer = (card: ShopCard) => ({ card, price: 3, sold: false });

describe('SPEC-020 I6: desenhos', () => {
  it('todo item tem um desenho próprio', () => {
    expect(new Set(Object.keys(ITEM_ART))).toEqual(new Set([...RELIC_IDS, ...FINISH_IDS, ...SUPPLY_IDS, ...TECHNIQUE_IDS]));
    expect(new Set(Object.values(ITEM_ART).map((s) => s.poses.item.join('\n'))).size).toBe(Object.keys(ITEM_ART).length);
  });

  it.each([...Object.entries(ITEM_ART), ['envelope', ENVELOPE] as const])('%s: 16×16, só com cores da paleta', (_, sprite) => {
    const rows = sprite.poses.item;
    expect(rows.map((r) => r.length)).toEqual(Array(16).fill(16));
    for (const color of Object.values(sprite.palette)) expect(css).toContain(`${color.slice(4, -1)}:`);
    for (const c of new Set(rows.join('').replaceAll('.', ''))) expect(sprite.palette[c], c).toBeDefined();
  });
});

describe('SPEC-020 I7: loja', () => {
  const relics: OwnedRelic[] = [{ id: 'esquadro', level: 1, finish: 'vegetal' }, { id: 'regua', level: 2, finish: 'verniz' }];
  const open = (patch: Partial<RunState>) => {
    const run = { ...runEngine.start(1), stage: 'shop' as const, fight: 2, gold: 9, ...patch };
    render(<Shop run={{ ...run, loadout: { ...run.loadout, relics } }} onAct={vi.fn()} onBack={vi.fn()} />);
  };

  it('a carta diz tipo, nome, efeito e onde o acabamento vai, com desenho', () => {
    open({ offers: [offer({ kind: 'finish', id: 'purpurina', relic: 'esquadro' }), offer({ kind: 'supply', id: 'mataborrao' })] });
    expect([text('kind-0'), text('kind-1')]).toEqual(['Acabamento', 'Material']);
    expect(text('offer-0')).toContain('Purpurina+1 Mult em todo golpe. Vai em: Esquadro');
    expect(text('offer-1')).toContain('Mata-borrãoPróxima luta: o primeiro golpe especial demora 5 turnos a mais');
    for (const id of ['offer-0', 'offer-1']) expect(screen.getByTestId(id).querySelector('.pixel-sprite')).not.toBeNull();
  });

  it('mostra o acabamento, o espaço que o Papel Vegetal libera e os materiais guardados', () => {
    open({ offers: [], supplies: ['cafe', 'cola'] });
    expect(text('shop')).toContain('Relíquias 1 de 3');
    expect(screen.getByTestId('shop-relics').children).toHaveLength(4);
    expect(text('shop-relics')).toMatch(/Papel Vegetal: A relíquia não ocupa espaço.*Régua II\+35 de Força|Régua IIFechou com trinca reta: \+35 de ForçaVerniz: \+10 de Força em todo golpe/);
    expect(text('shop-supplies')).toBe('Para a próxima lutaCafé: +1 de vidaCola: começa com 2 Velhas guardadas');
  });
});

describe('SPEC-021 I7: materiais na luta', () => {
  it('cada material comprado aparece no painel e explica o que faz', () => {
    render(<BattleScreen enemy="aprendiz" loadout={LOADOUT} supplies={['cola', 'rascunho']} gold={3} result={null} seed={1} ai={manualAi().ai} inputMode="direct" pace={0} onBack={vi.fn()} onEnd={vi.fn()} />);
    fireEvent.focus(screen.getByTestId('my-rascunho'));
    expect(text('tip')).toBe('Folha de Rascunhoo inimigo começa com 15% a menos de vidaMaterial: vale só nesta luta.');
    fireEvent.click(screen.getByTestId('battle-help-open'));
    expect(text('battle-help')).toContain('Cola: começa com 2 Velhas guardadas');
  });
});

describe('SPEC-020 I8: luta', () => {
  const fight = (relics: OwnedRelic[], patch: Partial<BattleState> = {}) => {
    const ai = manualAi();
    render(<BattleScreen enemy="aprendiz" loadout={{ ...LOADOUT, relics }} gold={3} result={null} seed={1} ai={ai.ai} inputMode="direct" engine={engineAt({ 4: PAIR }, {}, 4, patch)} pace={0} onBack={vi.fn()} onEnd={vi.fn()} />);
  };

  it('a relíquia é um botão com desenho, nome para o leitor de tela e dica com o acabamento', () => {
    fight([{ id: 'fita', level: 2, finish: 'verniz' }]);
    const button = screen.getByTestId('my-fita');
    expect([button.getAttribute('aria-label'), button.querySelectorAll('.pixel-sprite').length, text('shield')]).toEqual(['Fita Adesiva II', 2, '4']);
    fireEvent.mouseEnter(button.closest('.tip-host')!);
    expect(text('tip')).toContain('Verniz: +10 de Força em todo golpe');
  });

  it('dois acabamentos iguais aparecem como dois passos na conta', () => {
    fight([{ id: 'regua', level: 1, finish: 'verniz' }, { id: 'esquadro', level: 1, finish: 'verniz' }]);
    fireEvent.click(document.querySelector('.ttt-cell[data-board="4"][data-cell="2"]')!);
    expect(text('score-hit')).toMatch(/Trinca reta.*Régua \+20 Força.*Verniz \+10 Força.*Verniz \+10 Força/);
  });
});

it('SPEC-020 I8: o dano que a Fita segurou é boa notícia', async () => {
  const ai = manualAi();
  render(<BattleScreen enemy="aprendiz" loadout={{ ...LOADOUT, relics: [{ id: 'fita', level: 1 }] }} gold={3} result={null} seed={1} ai={ai.ai} inputMode="direct" engine={engineAt({}, { 8: PAIR }, 4)} pace={0} onBack={vi.fn()} onEnd={vi.fn()} />);
  fireEvent.click(document.querySelector('.ttt-cell[data-board="4"][data-cell="8"]')!);
  await waitFor(() => expect(ai.request).toHaveBeenCalled());
  await act(async () => ai.reply({ board: 8, cell: 2 }));
  expect([document.querySelector('.battle__good')?.textContent, screen.getByTestId('player-life').dataset.life, text('shield')]).toEqual(['A Fita Adesiva segurou 1 de dano', '4', '2']);
});
