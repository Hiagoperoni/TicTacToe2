// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { BattleEngine, SkinId } from '@ttt/shared/contracts';
import { BattleScreen } from '../../src/screens/BattleScreen';
import { SkinScope } from '../../src/skins/skin-context';
import { LOADOUT, PAIR, engineAt, manualAi } from './kit';

afterEach(cleanup);

function view(engine: BattleEngine, skin: SkinId = 'classic', pace = 0) {
  const props = { onBack: vi.fn(), onEnd: vi.fn(), onFeedback: vi.fn() };
  render(
    <SkinScope skin={skin}>
      <BattleScreen enemy="espelho" loadout={LOADOUT} gold={7} result={null} seed={1} ai={manualAi().ai} inputMode="direct" engine={engine} pace={pace} {...props} />
    </SkinScope>,
  );
}

describe('SPEC-022 etapa 3: a luta na mesa', () => {
  it('sem skin escolhida, joga no papel do caderno', () => {
    view(engineAt({ 4: PAIR }, {}, 4));
    expect(screen.getByTestId('battle-board').dataset.notebook).toBe('true');
  });

  it('skin escolhida mantém a própria superfície', () => {
    view(engineAt({ 4: PAIR }, {}, 4), 'wood');
    expect(screen.getByTestId('battle-board').dataset.notebook).toBeUndefined();
  });

  it('a vida aparece em corações cheios e vazios, com o número em texto', () => {
    view(engineAt({ 4: PAIR }, {}, 4, { playerLife: 3 }));
    const life = screen.getByTestId('player-life');
    expect(life.querySelectorAll('.me__heart')).toHaveLength(4);
    expect(life.textContent).toBe('3');
  });

  it('o botão ao lado da foto conta os turnos e explica o que o chefe faz', () => {
    view(engineAt({ 4: PAIR }, {}, 4, { strikeIn: 3 }));
    const about = screen.getByTestId('boss-about');
    expect(about.textContent).toBe('!3');
    expect(about.getAttribute('aria-label')).toBe(screen.getByTestId('strike').textContent);
    fireEvent.focus(about);
    expect(screen.getByTestId('tip').textContent).toContain('O Espelho');
    expect(screen.getByTestId('tip').textContent).toContain(about.getAttribute('aria-label')!);
  });

  it('a conta do golpe fica fora do tabuleiro, sem tapar as peças', () => {
    view(engineAt({ 4: PAIR }, {}, 4), 'classic', 1);
    fireEvent.click(document.querySelector('.ttt-cell[data-board="4"][data-cell="2"]')!);
    expect(screen.getByTestId('callout').closest('[data-testid="battle-board"]')).toBeNull();
  });
});
