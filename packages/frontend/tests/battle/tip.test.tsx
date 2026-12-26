// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Tip } from '../../src/battle/Tip';

afterEach(cleanup);
const tip = () => screen.queryByTestId('tip') !== null;

/** jsdom não conhece `pointerType`. */
function touch(target: Element, pointerType = 'touch') {
  const down = new Event('pointerdown', { bubbles: true });
  Object.defineProperty(down, 'pointerType', { value: pointerType });
  fireEvent(target, down);
}
const tap = (target: HTMLElement) => {
  touch(target);
  fireEvent.mouseEnter(target.closest('.tip-host') ?? target);
  target.focus();
  fireEvent.click(target);
};

describe('dica da luta no celular', () => {
  const open = () => {
    render(<><Tip title="Chefe" lines={['Gira 90°']}><button type="button">!</button></Tip><p>fora</p></>);
    return screen.getByText('!');
  };

  it('o primeiro toque abre, o segundo fecha e o terceiro abre de novo', () => {
    const button = open();
    const seen = [1, 2, 3].map(() => {
      tap(button);
      return tip();
    });
    expect(seen).toEqual([true, false, true]);
  });

  it('tocar fora fecha', () => {
    tap(open());
    touch(screen.getByText('fora'));
    expect(tip()).toBe(false);
  });

  it('com o mouse, clicar não esconde a dica que está sob o ponteiro', () => {
    const button = open();
    fireEvent.mouseEnter(button.closest('.tip-host')!);
    touch(button, 'mouse');
    fireEvent.click(button);
    expect(tip()).toBe(true);
  });
});
