// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Loadout } from '../../src/battle/Loadout';

afterEach(cleanup);
const start = () => screen.getByTestId('battle-start') as HTMLButtonElement;
const pick = (id: string) => fireEvent.click(screen.getByTestId(`relic-${id}`));

describe('SPEC-014 I11: preparação', () => {
  it('só começa com 3 relíquias, trava a 4ª e respeita a ordem mudada', () => {
    const onStart = vi.fn();
    render(<Loadout onBack={vi.fn()} onStart={onStart} />);
    expect([start().disabled, start().textContent]).toEqual([true, 'Falta escolher 3 relíquias']);
    ['esquadro', 'cantoneira', 'brasa'].forEach(pick);
    expect((screen.getByTestId('relic-cicatriz') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByLabelText('Mover Brasa para antes'));
    expect(screen.getByTestId('loadout-order').textContent).toMatch(/Esquadro.*Brasa.*Cantoneira/);
    fireEvent.click(start());
    expect(onStart).toHaveBeenCalledWith(['esquadro', 'brasa', 'cantoneira']);
  });

  it('desmarcar libera a vaga', () => {
    render(<Loadout initial={['esquadro', 'cantoneira', 'brasa']} onBack={vi.fn()} onStart={vi.fn()} />);
    pick('cantoneira');
    expect(start().textContent).toBe('Falta escolher 1 relíquia');
    expect((screen.getByTestId('relic-cicatriz') as HTMLButtonElement).disabled).toBe(false);
  });
});
