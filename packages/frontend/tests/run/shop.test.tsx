// @vitest-environment jsdom
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { RunState } from '@ttt/shared/contracts';
import { NO_SHEETS, simpleLoadout } from '@ttt/shared/battle';
import { Shop } from '../../src/run/Shop';
import { offer, shopping } from './kit';

afterEach(cleanup);
const at = (id: string) => screen.getByTestId(id) as HTMLButtonElement;

function open(patch: Partial<RunState>) {
  function Host() {
    const [run, setRun] = useState<RunState>(shopping({ ...(patch.offers === undefined ? {} : { stalls: ['novelty'] }), ...patch }));
    return <Shop run={run} onAct={(f) => setRun(f(run))} onBack={() => undefined} />;
  }
  render(<Host />);
}

describe('SPEC-015 I10–I11: loja', () => {
  it('saldo, juros de agora e quanto falta mudam com a compra', () => {
    open({ offers: [offer({ kind: 'technique', id: 'swap' }, 4)] });
    expect(at('gold').textContent).toBe('8');
    expect(at('interest').textContent).toBe('Guardando isto, você ganha +1 de juros do próximo Grande Borrão ou chefe. Faltam 2 para o próximo +1.');
    fireEvent.click(at('offer-0'));
    expect(at('gold').textContent).toBe('4');
    expect(at('interest').textContent).toContain('ainda não ganha juros');
    expect([at('offer-0').disabled, at('offer-0').textContent]).toEqual([true, expect.stringContaining('Comprada')]);
    expect(at('shop-techniques').textContent).toBe('Permuta: 1 uso por luta');
  });

  it('a melhoria mostra antes e depois; carta travada diz por quê', () => {
    open({
      gold: 5,
      loadout: simpleLoadout(['esquadro', 'brasa', 'cicatriz'], 0),
      spent: { esquadro: 5 },
      offers: [offer({ kind: 'upgrade', id: 'esquadro', to: 2 }, 4), offer({ kind: 'relic', id: 'cantoneira' }, 5), offer({ kind: 'upgrade', id: 'brasa', to: 2 }, 6)],
    });
    expect(at('preview-0').textContent).toMatch(/Esquadro II.*\+4 Mult.*\+6 Mult/);
    expect(at('offer-1').textContent).toContain('Espaços cheios');
    expect(at('offer-2').textContent).toContain('Falta 1 de ouro');
    fireEvent.click(at('sell-esquadro'));
    expect([at('gold').textContent, at('sell-esquadro').textContent]).toEqual(['5', expect.stringContaining('Vender')]);
    fireEvent.click(at('sell-esquadro'));
    expect(at('gold').textContent).toBe('7');
    expect(at('offer-0').textContent).toContain('Sem efeito agora');
    expect(at('offer-1').disabled).toBe(false);
  });

  it('reordena e troca cartas', () => {
    open({ loadout: simpleLoadout(['esquadro', 'brasa'], 0) });
    fireEvent.click(screen.getByLabelText('Mover Brasa para antes'));
    expect(at('shop-relics').textContent).toMatch(/Brasa.*Esquadro/);
    const label = () => [at('gold').textContent, at('reroll').textContent];
    expect(label()).toEqual(['8', 'Trocar cartas · grátis']);
    fireEvent.click(at('reroll'));
    expect([...label(), screen.getAllByTestId(/^offer-/).length]).toEqual(['8', 'Trocar cartas · 1', 5]);
    fireEvent.click(at('reroll'));
    expect(label()).toEqual(['7', 'Trocar cartas · 2']);
  });

  it('SPEC-018: cada caderno muda a loja', () => {
    open({ notebook: 'contas', gold: 60 });
    expect([at('interest').querySelectorAll('i').length, at('interest').textContent]).toEqual([10, expect.stringContaining('+10 de juros')]);
    cleanup();
    open({ notebook: 'rascunho', loadout: simpleLoadout(['esquadro', 'brasa', 'cicatriz'], 0), offers: [offer({ kind: 'relic', id: 'cantoneira' }, 5)] });
    expect([at('offer-0').textContent, screen.queryByTestId('sell-brasa')]).toEqual([expect.stringMatching(/Espaços cheios$/), null]);
    expect(at('shop').textContent).toContain('relíquia não pode ser vendida');
  });

  it('SPEC-022: o tipo da carta se explica sem comprar, até quando ela está travada', () => {
    open({ gold: 0, offers: [offer({ kind: 'relic', id: 'cantoneira' }, 5), offer({ kind: 'technique', id: 'swap' }, 4)] });
    expect([at('kind-0').textContent, at('kind-1').textContent, screen.queryByTestId('tip')]).toEqual(['Relíquia', 'Técnica', null]);
    fireEvent.focus(at('kind-0'));
    expect(at('tip').textContent).toBe('RelíquiaFunciona sozinha em todas as lutas. Ocupa um espaço.');
    fireEvent.click(at('kind-0'));
    expect([at('gold').textContent, at('offer-0').disabled]).toEqual(['0', true]);
    fireEvent.blur(at('kind-0'));
    expect(screen.queryByTestId('tip')).toBeNull();
  });

  it('SPEC-023: duas bancas, cada carta na sua; folha mostra antes e depois; cura uma vez', () => {
    open({
      gold: 20, life: 2, sheets: { ...NO_SHEETS, double: 1 }, stalls: ['plays', 'care'],
      offers: [offer({ kind: 'sheet', id: 'double', to: 2 }, 4, 'plays'), offer({ kind: 'heal' }, 4, 'care')],
    });
    expect([at('stall-plays').contains(at('offer-0')), at('stall-care').contains(at('offer-1'))]).toEqual([true, true]);
    expect(at('preview-0').textContent).toMatch(/Folha Dupla II.*\+1 Mult.*\+2 Mult/);
    expect(at('shop-sheets').textContent).toContain('Folha Dupla: A partir do 2º quadrante fechado no tabuleiro: +1 Mult');
    fireEvent.click(at('offer-0'));
    fireEvent.click(at('offer-1'));
    expect([at('shop-sheets').textContent, at('run-life').dataset.life, at('gold').textContent]).toEqual([expect.stringContaining('Folha Dupla II: A partir do 2º quadrante fechado no tabuleiro: +2 Mult'), '3', '12']);
  });
});

describe('SPEC-030 §2.2: prévia e balcão', () => {
  it('tocar na carta mostra a prévia e não gasta; comprar é outro botão', () => {
    open({ offers: [offer({ kind: 'relic', id: 'cantoneira' }, 5)] });
    fireEvent.click(at('preview-0'));
    expect([at('gold').textContent, at('preview').textContent]).toEqual(['8', expect.stringContaining('Cantoneira')]);
    expect(at('preview-left').textContent).toBe('3');
    fireEvent.click(at('preview-buy'));
    expect([at('gold').textContent, screen.queryByTestId('preview'), at('shop-relics').textContent]).toEqual(['3', null, expect.stringContaining('Cantoneira')]);
  });

  it('Seu Clipe comenta a compra; sem ouro, a troca diz quanto falta', () => {
    open({ gold: 5, rerolls: 1, offers: [offer({ kind: 'relic', id: 'cantoneira' }, 5)] });
    const before = at('counter').textContent;
    fireEvent.click(at('offer-0'));
    expect(at('counter').textContent).not.toBe(before);
    expect([at('reroll').disabled, at('reroll').textContent]).toEqual([true, expect.stringContaining('Falta 1 de ouro')]);
  });
});
