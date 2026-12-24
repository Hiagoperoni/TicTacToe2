import { describe, expect, it } from 'vitest';
import type { StrikeKind, TechniqueId } from '@ttt/shared/contracts';
import { BATTLE_CONFIG, battleEngine as engine, techniquesWith } from '@ttt/shared/battle';
import { applyStrike, planStrike, trackClosed } from '@ttt/shared/battle/strike';
import { applyTechnique, boardOrigins, cellOrigins } from '@ttt/shared/battle/techniques';
import { bitCount } from '@ttt/shared/domain';
import { TOP, fightAt, mask, position } from './helpers';

const plan = (kind: StrikeKind, x: Record<number, number>, o: Record<number, number> = {}, last: TechniqueId | null = null) =>
  planStrike({ game: position({ x, o }), lastTechnique: last, closed: [], envelope: null }, kind);

describe('SPEC-027 §2.1: poderes que mudam o jogo', () => {
  it('Giro completa uma trinca que o giro de 90° nunca completaria', () => {
    const g = applyTechnique(position({ x: { 4: mask(0, 1, 5) }, active: 4 }), { id: 'rotate', board: 4 })!;
    expect(g.x[4]).toBe(mask(1, 2, 8));
    const line = applyTechnique(position({ x: { 4: mask(3, 0, 1) }, active: 4 }), { id: 'rotate', board: 4 })!;
    expect([line.x[4], line.macroX, line.activeBoard]).toEqual([TOP, 1 << 4, null]);
  });

  it('Queda leva cada peça ao fundo da coluna, sem trocar a ordem', () => {
    const g = applyTechnique(position({ x: { 2: mask(0, 4) }, o: { 2: mask(3, 8) } }), { id: 'gravity', board: 2 })!;
    expect([g.x[2], g.o[2]]).toEqual([mask(3, 7), mask(6, 8)]);
  });

  it('Bagunça muda a posição, guarda as peças e repete o mesmo sorteio', () => {
    for (let x = 1; x < 512; x += 7) {
      if (bitCount(x) > 3 || [7, 56, 448, 73, 146, 292, 273, 84].some((l) => (x & l) === l)) continue;
      const start = position({ x: { 5: x } });
      const g = applyTechnique(start, { id: 'shuffle', board: 5 })!;
      expect([bitCount(g.x[5]!), g.x[5] === x]).toEqual([bitCount(x), false]);
      expect(applyTechnique(start, { id: 'shuffle', board: 5 })!.x[5]).toBe(g.x[5]);
    }
  });

  it('Carrossel anda os oito quadrantes de fora com o dono, e o centro fica', () => {
    const g = applyTechnique(position({ x: { 0: TOP, 4: 1 }, o: { 3: TOP } }), { id: 'carousel' })!;
    expect([g.macroX, g.macroO, g.x[4]]).toEqual([1 << 1, 1 << 0, 1]);
    expect(trackClosed([0], g, { id: 'carousel' })).toEqual([1]);
  });

  it('Rasgo só reabre quadrante fechado, em branco', () => {
    const start = position({ x: { 1: 1 }, o: { 0: TOP } });
    const g = applyTechnique(start, { id: 'tear', board: 0 })!;
    expect([g.macroO, g.o[0]]).toEqual([0, 0]);
    expect(applyTechnique(start, { id: 'tear', board: 1 })).toBeNull();
  });

  it('Atalho troca só o destino, para um quadrante aberto', () => {
    const start = position({ x: { 0: TOP }, active: 3 });
    expect(applyTechnique(start, { id: 'detour', board: 7 })).toMatchObject({ activeBoard: 7, x: start.x });
    expect([0, 3, 9].map((board) => applyTechnique(start, { id: 'detour', board }))).toEqual([null, null, null]);
    expect(applyTechnique(position({ x: { 1: 1 } }), { id: 'detour', board: 7 })).toBeNull();
  });

  it('as origens contam de onde a tela anima cada peça', () => {
    const game = position({ x: { 4: mask(0, 8) }, o: { 4: mask(4) } });
    for (const id of ['rotate', 'gravity', 'shuffle'] as const) {
      const [from, after] = [cellOrigins(game, { id, board: 4 })!, applyTechnique(game, { id, board: 4 })!];
      expect(from.reduce((m, f, to) => m | (((game.x[4]! >> f) & 1) << to), 0)).toBe(after.x[4]);
    }
    expect(boardOrigins({ id: 'swap', a: 2, b: 6 })).toEqual([0, 1, 6, 3, 4, 5, 2, 7, 8]);
  });
});

describe('SPEC-027 §2.1: fechar com um poder vale como fechar', () => {
  it('causa dano, soma corrente e a corrente não cai no lance seguinte', () => {
    const start = fightAt({ x: { 4: mask(3, 0, 1) }, active: 4 });
    const used = engine.useTechnique(start, { id: 'rotate', board: 4 });
    expect([used.events.map((e) => e.type), used.bossLife, used.chain]).toEqual([['techniqueUsed', 'bossHit'], start.bossLife - 30, 1]);
    const after = engine.playMove(used, { board: 0, cell: 0 });
    expect([after.chain, after.techniqueClosed]).toEqual([1, false]);
  });

  it('se a peça que anda fecha para o inimigo, quem paga é o jogador', () => {
    const start = fightAt({ x: { 0: 1 }, o: { 4: mask(3, 0, 1) }, active: 4 });
    const used = engine.useTechnique(start, { id: 'rotate', board: 4 });
    expect([used.playerLife, used.game.macroO]).toEqual([start.playerLife - 1, 1 << 4]);
  });
});

describe('SPEC-027 §2.2: golpes', () => {
  it('Moinho gira o quadrante em que mais atrapalha', () => {
    expect(plan('rotate', { 2: mask(0, 4), 6: mask(1, 2) })).toEqual({ id: 'rotate', board: 2 });
  });

  it('Moinho gira o tabuleiro inteiro quando isso desfaz a linha de dois', () => {
    // Dois cantos em linha viram dois lados sem linha; dois vizinhos seguiriam em linha.
    expect(plan('rotate', { 0: TOP, 2: TOP, 7: 1 })).toEqual({ id: 'carousel' });
    expect(plan('rotate', { 0: TOP, 1: TOP, 7: 1 })).toEqual({ id: 'rotate', board: 7 });
  });

  it.each<StrikeKind>(['rotate', 'shuffle'])('%s nunca completa trinca nem linha', (kind) => {
    for (let a = 0; a < 9; a++) for (let b = a + 1; b < 9; b++) {
      const game = position({ x: { 3: mask(a, b), 0: TOP }, o: { 1: TOP, 3: ((1 << ((a + 4) % 9)) & ~mask(a, b)) } });
      const use = planStrike({ game, lastTechnique: null, closed: [0], envelope: null }, kind);
      if (use === null) continue;
      const after = applyStrike(game, use);
      expect([bitCount(after.macroX), bitCount(after.macroO), after.status]).toEqual([1, 1, 'in_progress']);
    }
  });

  it('o Espelho devolve os poderes novos', () => {
    const x = { 0: TOP, 3: mask(0, 4) };
    expect(plan('echo', x, {}, 'gravity')).toMatchObject({ id: 'gravity', board: 3 });
    expect(plan('echo', x, {}, 'carousel')).toEqual({ id: 'carousel' });
    expect(plan('echo', x, {}, 'detour')).toEqual({ id: 'redirect', board: 1 });
    expect(planStrike({ game: position({ x }), lastTechnique: 'tear', closed: [0], envelope: null }, 'echo')).toEqual({ id: 'erase', board: 0 });
  });

  it('o Aprendiz espalha peças de verdade', () => {
    const config = { ...BATTLE_CONFIG, phases: [{ strike: 'shuffle' as const, strikeEvery: 4, difficulty: 'casual' as const }] };
    const b = fightAt({ x: { 3: mask(0, 1) }, active: 7, player: 2 }, { config, strikeIn: 1, techniques: techniquesWith(0) });
    const after = engine.bossMove(b, { board: 7, cell: 5 });
    expect([after.events[0]?.type, after.game.x[3] === mask(0, 1), after.strikeIn]).toEqual(['strike', false, 4]);
  });
});
