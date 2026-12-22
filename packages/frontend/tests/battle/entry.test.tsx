// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { App } from '../../src/App';
import { FakeAi } from '../../src/mocks/fake-ai';

afterEach(cleanup);

describe('SPEC-014 A4: entrada pela Home', () => {
  it('abre a preparação, começa a luta, o chefe responde e volta à Home', async () => {
    render(<App ai={new FakeAi()} />);
    fireEvent.click(screen.getByTestId('campaign-card'));
    ['esquadro', 'brasa', 'cicatriz'].forEach((id) => fireEvent.click(screen.getByTestId(`relic-${id}`)));
    fireEvent.click(screen.getByTestId('battle-start'));
    expect(screen.getByTestId('battle-screen')).toBeTruthy();
    const free = Array.from(document.querySelectorAll<HTMLButtonElement>('.battle .ttt-cell[data-playable="true"]'));
    expect(free).toHaveLength(63);
    fireEvent.click(free[0]!);
    await waitFor(() => expect(document.querySelectorAll('.battle .ttt-cell[data-last-move="true"]')).toHaveLength(1));
    fireEvent.click(screen.getByTestId('battle-back'));
    fireEvent.click(screen.getByTestId('loadout-back'));
    expect(screen.queryByTestId('loadout')).toBeNull();
    expect(screen.getByTestId('home-screen')).toBeTruthy();
  });
});
