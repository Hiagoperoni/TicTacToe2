// @vitest-environment jsdom
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { RunState } from '@ttt/shared/contracts';
import { NO_SHEETS, simpleLoadout } from '@ttt/shared/battle';
import { Announcer } from '../../src/a11y/announcer';
import { Shop } from '../../src/run/Shop';
import { offer, shopping } from './kit';

afterEach(cleanup);
/** O que o leitor de tela já ouviu. */
const heard = (): string => {
  const { container, unmount } = render(<Announcer />);
  const text = container.textContent ?? '';
  unmount();
  return text;
};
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
    expect(at('interest').textContent).toBe('Guardando isto, você ganha +1 de juros ao vencer o chefe. Faltam 2 para o próximo +1.');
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
    expect(at('offer-0').textContent).toMatch(/Folha Dupla II.*\+4 Mult.*\+8 Mult/);
    expect(at('shop-sheets').textContent).toContain('Folha Dupla: Trinca dupla: +4 Mult');
    fireEvent.click(at('offer-0'));
    fireEvent.click(at('offer-1'));
    expect([at('shop-sheets').textContent, at('run-life').dataset.life, at('gold').textContent]).toEqual([expect.stringContaining('Folha Dupla II: Trinca dupla: +8 Mult'), '3', '12']);
  });
});

describe('SPEC-024 I5: aviso de combo afiado', () => {
  const strong = { relics: [{ id: 'cantoneira', level: 3 }, { id: 'regua', level: 3 }], techniques: simpleLoadout([], 0).techniques } as const;

  it('aparece e é anunciado só com o combo afiado', () => {
    open({});
    expect(screen.queryByTestId('shop-combo')).toBeNull();
    cleanup();
    open({ loadout: strong });
    expect(at('shop-combo').textContent).toBe('Combo afiado! Você já bate forte, então a loja traz outras ideias.');
    expect(heard()).toMatch(/outras ideias\.$/);
  });

  it('comprar a carta que afia o combo não muda o aviso; trocar as cartas, sim', () => {
    open({ gold: 60, offers: [offer({ kind: 'relic', id: 'cantoneira' }, 1), offer({ kind: 'relic', id: 'regua' }, 1), offer({ kind: 'relic', id: 'lupa' }, 1), offer({ kind: 'sheet', id: 'straight', to: 1 }, 1), offer({ kind: 'sheet', id: 'diagonal', to: 1 }, 1)] });
    for (const i of [0, 1, 2, 3, 4]) fireEvent.click(at(`offer-${i}`));
    expect(screen.queryByTestId('shop-combo')).toBeNull();
    fireEvent.click(at('reroll'));
    expect(at('shop-combo')).toBeTruthy();
  });
});
