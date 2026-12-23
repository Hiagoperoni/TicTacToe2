// @vitest-environment jsdom
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { RunState, ShopCard } from '@ttt/shared/contracts';
import { simpleLoadout } from '@ttt/shared/battle';
import { runEngine } from '@ttt/shared/run';
import { Shop } from '../../src/run/Shop';

afterEach(cleanup);
const at = (id: string) => screen.getByTestId(id) as HTMLButtonElement;
const offer = (card: ShopCard, price: number) => ({ card, price, sold: false });

function open(patch: Partial<RunState>) {
  function Host() {
    const [run, setRun] = useState<RunState>({ ...runEngine.start(1), stage: 'shop', fight: 2, gold: 8, ...patch });
    return <Shop run={run} onAct={(f) => setRun(f(run))} onBack={() => undefined} />;
  }
  render(<Host />);
}

describe('SPEC-015 I10–I11: loja', () => {
  it('saldo, juros de agora e quanto falta mudam com a compra', () => {
    open({ offers: [offer({ kind: 'technique', id: 'swap' }, 4)] });
    expect(at('gold').textContent).toBe('8');
    expect(at('interest').textContent).toBe('Guardando isto, você ganha +1 de juros na próxima vitória. Faltam 2 para o próximo +1.');
    fireEvent.click(at('offer-0'));
    expect(at('gold').textContent).toBe('4');
    expect(at('interest').textContent).toContain('ainda não ganha juros');
    expect([at('offer-0').disabled, at('offer-0').textContent]).toEqual([true, expect.stringMatching(/seus\. 1 uso por luta.*Comprada/)]);
    expect(at('shop-techniques').textContent).toBe('Permuta: 1 uso por luta');
  });

  it('a melhoria mostra antes e depois; carta travada diz por quê', () => {
    open({
      gold: 5,
      loadout: simpleLoadout(['esquadro', 'brasa', 'cicatriz'], 0),
      spent: { esquadro: 5 },
      offers: [offer({ kind: 'upgrade', id: 'esquadro', to: 2 }, 4), offer({ kind: 'relic', id: 'cantoneira' }, 5), offer({ kind: 'upgrade', id: 'brasa', to: 2 }, 6)],
    });
    expect(at('offer-0').textContent).toMatch(/Esquadro II.*\+4 Mult.*\+6 Mult/);
    expect(at('offer-1').textContent).toContain('Espaços cheios');
    expect(at('offer-2').textContent).toContain('Falta 1 de ouro');
    fireEvent.click(at('sell-esquadro'));
    expect(at('gold').textContent).toBe('7');
    expect(at('offer-0').textContent).toContain('Sem efeito agora');
    expect(at('offer-1').disabled).toBe(false);
  });

  it('reordena, troca cartas e anuncia a próxima luta', () => {
    open({ loadout: simpleLoadout(['esquadro', 'brasa'], 0) });
    fireEvent.click(screen.getByLabelText('Mover Brasa para antes'));
    expect(at('shop-relics').textContent).toMatch(/Brasa.*Esquadro/);
    const label = () => [at('gold').textContent, at('reroll').textContent];
    expect(label()).toEqual(['8', 'Trocar cartas · grátis']);
    fireEvent.click(at('reroll'));
    expect([...label(), screen.getAllByTestId(/^offer-/).length]).toEqual(['8', 'Trocar cartas · 1', 5]);
    fireEvent.click(at('reroll'));
    expect(label()).toEqual(['7', 'Trocar cartas · 2']);
    expect(at('shop').textContent).toContain('Próxima luta: O Agiota');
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

  it('SPEC-018: nas páginas em branco, a loja anuncia o inimigo sorteado', () => {
    open({ fight: 5 });
    expect(at('shop').textContent).toMatch(/Próxima luta: O (Moinho|Agiota|Apressado)/);
  });
});
