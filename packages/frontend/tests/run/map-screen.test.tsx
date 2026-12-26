// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { MapView, RunState } from '@ttt/shared/contracts';
import { runEngine } from '@ttt/shared/run';
import { MAPS } from '../../src/mocks/map';
import { drawMapArt, layoutOf } from '../../src/pixel/map-art';
import { MapScreen } from '../../src/run/MapScreen';
import { placed, versus } from './kit';

afterEach(cleanup);
const at = (id: string) => screen.getByTestId(id) as HTMLButtonElement;
const text = (id: string) => at(id).textContent;

function open(view: MapView | undefined, run: RunState = runEngine.start(1)) {
  const on = { onBack: vi.fn(), onChoose: vi.fn(), onResume: vi.fn(), onClose: vi.fn() };
  render(<MapScreen run={run} {...(view === undefined ? {} : { view })} {...on} />);
  return on;
}

describe('SPEC-023 A3: tela do mapa', () => {
  it('duas ilhas: a ficha do chefe aparece ao escolher, com vida, dica e o risco', () => {
    const on = open(MAPS.islands);
    expect([at('path-go').disabled, text('path-go'), screen.queryByTestId('boss-card')]).toEqual([true, 'Escolha uma ilha', null]);
    fireEvent.click(at('choice-1'));
    expect(text('boss-card')).toMatch(/A Traça324 de vida.*come uma peça.*Dica: .*20% a mais de vida.*6 de ouro a mais/);
    fireEvent.click(at('path-go'));
    expect(on.onChoose).toHaveBeenCalledWith(1);
  });

  it('ilha fechada diz qual chefe vencer', () => {
    open(MAPS.locked);
    expect(text('map-locked')).toBe('Ilha fechada: O Autor. Vença este chefe para abrir: O Espelho.');
  });

  it('desvio: cada opção diz o que oferece antes do toque', () => {
    open(MAPS.fork);
    expect(text('map-way')).toContain('Faltam 3 pontos até o chefe');
    expect(at('choice-0').getAttribute('aria-label')).toBe('Opção 1 de 2. O Borrão. 140 de vida. Prêmio: 4 de ouro. Deixa cair: Cola. +1 de vida ao vencer');
    expect(at('choice-1').getAttribute('aria-label')).toBe('Opção 2 de 2. Loja. Cuidado: cura e materiais. Velha: folhas que fortalecem a Velha');
  });

  it('setas trocam de opção e Enter na marcada segue em frente', () => {
    const on = open(MAPS.fork);
    fireEvent.keyDown(at('choice-0'), { key: 'ArrowRight' });
    expect([at('choice-1').getAttribute('aria-checked'), document.activeElement]).toEqual(['true', at('choice-1')]);
    fireEvent.keyDown(at('choice-1'), { key: 'Enter' });
    expect(on.onChoose).toHaveBeenCalledWith(1);
  });

  it('com luta em curso, oferece voltar a ela', () => {
    const on = open(undefined, placed(runEngine.start(1), 0, 0));
    expect(screen.queryByTestId('choice-0')).toBeNull();
    fireEvent.click(at('path-go'));
    expect([text('path-go'), on.onResume.mock.calls.length]).toEqual(['Voltar à luta', 1]);
  });

  it('campanha vencida: encerrar ou virar a página', () => {
    const on = open(undefined, { ...versus('espelho'), stage: 'turn' });
    fireEvent.click(at('path-finish'));
    expect([text('path-go'), on.onClose.mock.calls.length]).toEqual(['Virar a página', 1]);
  });
});

describe('SPEC-023 A3: desenho', () => {
  it.each(Object.entries(MAPS))('%s: tudo cabe na folha, no celular e no PC', (_, view) => {
    for (const [width, height] of [[170, 150], [226, 186], [270, 120]] as const) {
      const { choices, boss, hidden, past } = layoutOf(view, false, width, height);
      expect(choices).toHaveLength(view.choices.length);
      for (const p of [...choices, ...hidden, ...past, ...(boss === null ? [] : [boss])]) {
        expect([p.x > 8, p.x < width - 8, p.y > 8, p.y < height - 8]).toEqual([true, true, true, true]);
      }
      if (choices.length === 2) expect(Math.hypot(choices[0]!.x - choices[1]!.x, choices[0]!.y - choices[1]!.y)).toBeGreaterThan(28);
      expect(drawMapArt({ view, resting: false, chosen: 0 }, width, height).width).toBe(width);
    }
  });
});
