import { describe, expect, it } from 'vitest';
import type { TechniqueId } from '@ttt/shared/contracts';
import { BATTLE_CONFIG, battleEngine as engine } from '@ttt/shared/battle';
import { planStrike } from '@ttt/shared/battle/strike';
import { applyTechnique } from '@ttt/shared/battle/techniques';
import { TIED, TOP, fightAt, mask, position } from './helpers';

const config = { ...BATTLE_CONFIG, phases: [{ strike: 'echo' as const, strikeEvery: 4, difficulty: 'casual' as const }] };
const plan = (last: TechniqueId | null, x: Record<number, number>, o: Record<number, number> = {}) => planStrike(position({ x, o }), 'echo', last);

describe('SPEC-017 I3: o Espelho copia a última técnica', () => {
  it('sem nenhuma, inverte; depois, a última usada', () => {
    const x = { 3: mask(0, 1) };
    expect([plan(null, x), plan('invert', x), plan('rotate', x)]).toEqual([
      { id: 'invert', board: 3 }, { id: 'invert', board: 3 }, { id: 'rotate', board: 3 },
    ]);
  });

  it('o plano muda na hora em que o jogador usa outra, e o golpe segue o plano', () => {
    const start = fightAt({ x: { 3: mask(0, 1), 7: 1 }, active: 7 }, { config, strikeIn: 1 });
    expect(engine.strikePlan(start)).toEqual({ id: 'invert', board: 3 });
    const used = engine.useTechnique(start, { id: 'rotate', board: 7 });
    expect([used.lastTechnique, engine.strikePlan(used)]).toEqual(['rotate', { id: 'rotate', board: 3 }]);
    const b = engine.bossMove(engine.playMove(used, { board: 7, cell: 8 }), { board: 8, cell: 0 });
    expect(b.events).toEqual([{ type: 'strike', kind: 'echo', use: { id: 'rotate', board: 3 } }]);
    expect([b.game.x[3], b.strikeIn]).toEqual([mask(2, 5), 4]);
  });
});

describe('SPEC-017 I4: a Permuta do Espelho', () => {
  it('desfaz a linha de dois do jogador', () => {
    const x = { 0: TOP, 1: TOP };
    const use = plan('swap', x)!;
    const after = applyTechnique(position({ x }), use)!;
    // 0 e 1 abrem a linha de cima; separados assim não ameaçam nada.
    const pairs = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]].filter((l) => l.filter((b) => ((after.macroX >> b) & 1) === 1).length === 2);
    expect([use.id, pairs]).toEqual(['swap', []]);
  });

  it('no empate, a que dá mais ao Espelho; depois, a de menor posição', () => {
    // Um quadrante só: nenhuma troca ameaça nada, então vale a primeira que muda algo.
    expect(plan('swap', { 4: TOP })).toEqual({ id: 'swap', a: 0, b: 4 });
    const after = applyTechnique(position({ o: { 0: TOP, 5: TOP } }), plan('swap', {}, { 0: TOP, 5: TOP })!)!;
    expect(after.status).toBe('in_progress');
    const threats = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]].filter((l) => l.filter((b) => ((after.macroO >> b) & 1) === 1).length === 2);
    expect(threats).toHaveLength(1);
  });

  it('nunca completa linha para ninguém', () => {
    const o = { 0: TOP, 1: TOP, 5: TOP };
    const after = applyTechnique(position({ o }), plan('swap', {}, o)!)!;
    expect(after.status).toBe('in_progress');
  });

  it('sem troca possível, falha', () => {
    expect(plan('swap', {})).toBeNull();
    const same = Object.fromEntries(Array.from({ length: 9 }, (_, i) => [i, TIED.x]));
    expect(plan('swap', same)).toBeNull();
  });
});
