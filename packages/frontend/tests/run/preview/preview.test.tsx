// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import type { RunState } from '@ttt/shared/contracts';
import { simpleLoadout } from '@ttt/shared/battle';
import { Shop } from '../../../src/run/Shop';
import { offer, shopping } from '../kit';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
const at = (id: string) => screen.getByTestId(id) as HTMLButtonElement;

function open(patch: Partial<RunState>) {
  function Host() {
    const [run, setRun] = useState<RunState>(shopping({ stalls: ['novelty'], ...patch }));
    return <Shop run={run} onAct={(f) => setRun(f(run))} onBack={() => undefined} />;
  }
  render(<Host />);
}

describe('SPEC-030 §2.2: janela da prévia', () => {
  it('abre pela carta, compara sem e com, e compra dali', () => {
    open({ gold: 9, offers: [offer({ kind: 'relic', id: 'regua' }, 4)] });
    fireEvent.click(at('preview-0'));
    expect(at('gold').textContent).toBe('9');
    expect(at('preview-compare').textContent).toBe('Sem30 de danoCom50 de dano');
    expect(screen.queryByTestId('preview-own')).toBeNull();
    fireEvent.click(at('preview-buy'));
    expect(screen.queryByTestId('preview')).toBeNull();
    expect([at('gold').textContent, at('offer-0').disabled]).toEqual(['5', true]);
  });

  it('toca em ciclo, pausa, e mostra o ganho com os poderes do jogador', () => {
    open({ gold: 1, loadout: simpleLoadout(['cantoneira'], 0), offers: [offer({ kind: 'relic', id: 'regua' }, 4)] });
    at('preview-0').focus();
    fireEvent.click(at('preview-0'));
    expect(at('preview-own').textContent).toContain('60 de dano');
    expect(at('preview-own').textContent).toContain('100 de dano');
    expect([at('preview-buy').disabled, at('preview-buy').textContent]).toEqual([true, 'Faltam 3 de ouro']);
    const placed = () => at('preview-stage').querySelectorAll('.ttt-cell__glyph .ttt-mark').length;
    const first = placed();
    act(() => void vi.advanceTimersByTime(900));
    expect(placed()).toBeGreaterThan(first);
    fireEvent.click(at('preview-toggle'));
    const paused = at('preview-stage').innerHTML;
    act(() => void vi.advanceTimersByTime(20_000));
    expect(at('preview-stage').innerHTML).toBe(paused);
    fireEvent.click(at('preview-close'));
    expect(document.activeElement).toBe(at('preview-0'));
  });
});
