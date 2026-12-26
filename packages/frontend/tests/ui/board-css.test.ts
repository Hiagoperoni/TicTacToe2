import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const CSS = readFileSync(fileURLToPath(new URL('../../src/styles/board.css', import.meta.url)), 'utf8');

/** Corpo da primeira regra com exatamente este seletor. */
function rule(selector: string): string {
  const start = CSS.indexOf(`${selector} {`);
  expect(start, selector).toBeGreaterThanOrEqual(0);
  return CSS.slice(start, CSS.indexOf('}', start));
}

describe('grade do tabuleiro em terços rígidos (o "#" desenhado em terços precisa casar com a grade)', () => {
  it.each(['.ttt-board__grid', '.ttt-quadrant__grid'])('%s: linhas e colunas minmax(0, 1fr) — uma marca nunca alarga a linha', (selector) => {
    const body = rule(selector);
    expect(body).toMatch(/grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/);
    expect(body).toMatch(/grid-template-rows:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/);
  });

  it('quadrante pode encolher abaixo do conteúdo', () => {
    expect(rule('.ttt-quadrant')).toMatch(/min-height:\s*0/);
  });
});

describe('zoom no quadrante cabe na altura (não invade o relógio abaixo)', () => {
  it('a largura do tabuleiro focado desconta a moldura do topo e da dica', () => {
    const body = rule('.ttt-board--focused');
    expect(body).toMatch(/--focus-chrome:\s*\d+px/);
    expect(body).toMatch(/width:\s*min\(calc\(100cqh - var\(--focus-chrome\)\)/);
  });
});
