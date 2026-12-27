// @vitest-environment jsdom
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { RunState } from '@ttt/shared/contracts';
import { simpleLoadout } from '@ttt/shared/battle';
import { Announcer } from '../../src/a11y/announcer';
import { offer, shopping } from '../run/kit';
import { Shop } from '../../src/run/Shop';
import { BattleScreen } from '../../src/screens/BattleScreen';
import { LOADOUT, PAIR, engineAt, manualAi } from '../battle/kit';

afterEach(cleanup);
/** Só as frases novas desde a última leitura. */
function reader() {
  let last: Element | null = screen.getByTestId('announcer').lastElementChild;
  return () => {
    const all = Array.from(screen.getByTestId('announcer').children);
    const fresh = all.slice(last === null ? 0 : all.indexOf(last) + 1);
    last = all[all.length - 1] ?? null;
    return fresh.map((p) => p.textContent);
  };
}

describe('SPEC-016 I9: anúncios', () => {
  it('luta: lance, dano, lance do chefe, golpe e aviso do próximo, uma vez cada', async () => {
    const ai = manualAi();
    render(
      <>
        <Announcer />
        <BattleScreen enemy="espelho" loadout={LOADOUT} gold={0} seed={1} ai={ai.ai} inputMode="direct" engine={engineAt({ 4: PAIR, 3: 0b1 }, {}, 4, { strikeIn: 2 })} pace={0} onBack={() => undefined} onEnd={() => undefined} result={null} />
      </>,
    );
    const said = reader();
    const cell = (b: number, c: number) => document.querySelector(`.ttt-cell[data-board="${b}"][data-cell="${c}"]`)!;
    fireEvent.click(cell(4, 2));
    const mine = said();
    expect(mine).toHaveLength(3);
    expect(mine[0]).toBe('Você: quadrante 5, célula 3.');
    expect(mine[1]).toBe('Você fechou o quadrante central.');
    expect(mine[2]).toMatch(/^\d+ de dano\. Vida do inimigo: \d+\.$/);
    await waitFor(() => expect(ai.request).toHaveBeenCalled());
    await act(async () => ai.reply({ board: 2, cell: 0 }));
    expect(said()).toEqual(['O Espelho: quadrante 3, célula 1.', expect.stringMatching(/^Inverte em 1 turno · alvo: /)]);
    // Redesenhar não repete.
    fireEvent.click(screen.getByTestId('battle-help-open'));
    expect(said()).toEqual([]);
  });

  it('loja: compra, venda, troca e nova ordem, com o saldo novo', () => {
    function Host() {
      const [run, setRun] = useState<RunState>({
        ...shopping(), gold: 20, stalls: ['novelty'], loadout: simpleLoadout(['esquadro', 'cicatriz'], 0),
        offers: [offer({ kind: 'relic', id: 'brasa' }, 5)],
      });
      return <><Announcer /><Shop run={run} onAct={(f) => setRun(f(run))} onBack={() => undefined} /></>;
    }
    render(<Host />);
    const said = reader();
    fireEvent.click(screen.getByTestId('offer-0'));
    fireEvent.click(screen.getByLabelText('Mover Brasa para antes'));
    fireEvent.click(screen.getByTestId('sell-brasa'));
    fireEvent.click(screen.getByTestId('sell-brasa'));
    fireEvent.click(screen.getByTestId('reroll'));
    expect(said()).toEqual([
      'Comprada: Brasa. Ouro: 15.',
      'Ordem das relíquias: Esquadro, Brasa, Cicatriz.',
      expect.stringMatching(/^Vendida: Brasa\. Ouro: \d+\.$/),
      expect.stringMatching(/^Cartas novas à venda\. Ouro: \d+\.$/),
    ]);
  });
});
