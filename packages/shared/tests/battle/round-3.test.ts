/** Falhas achadas pelos testadores na terceira rodada (SPEC-030 §2.9). */
import { describe, expect, it } from 'vitest';
import { battleEngine } from '@ttt/shared/battle';
import { MARKS, planStrike } from '@ttt/shared/battle/strike';
import { bossWith, fightAt, mask, position } from './helpers';

const two = mask(0, 1);

describe('SPEC-030: a segunda página responde de verdade', () => {
  it('fechar justamente o quadrante marcado não deixa a resposta sair no vazio', () => {
    const config = { ...bossWith('rotate'), bossLife: 40, secondPage: true };
    const b = battleEngine.playMove(fightAt({ x: { 0: two, 4: two }, active: 0 }, { config, bossLife: 40, envelope: 0, strikeIn: 2 }), { board: 0, cell: 2 });
    expect([b.turned, b.strikeIn, b.envelope]).toEqual([true, 1, 4]);
    expect(battleEngine.strikePlan(b)).toMatchObject({ id: 'rotate', board: 4 });
  });
});

describe('SPEC-030: o Bicho Ruim refaz só o que perdeu', () => {
  it('ao virar a página, a sobra do golpe não conta como vida perdida', () => {
    const config = { ...bossWith('redo'), bossLife: 40, secondPage: true };
    const b = battleEngine.playMove(fightAt({ x: { 0: two }, active: 0 }, { config, bossLife: 30 }), { board: 0, cell: 2 });
    expect([b.turned, b.bossLife, b.lastDamage]).toEqual([true, 10, 20]);
  });
});

describe('SPEC-030: o alvo anunciado não muda', () => {
  it('o Espelho trava o alvo, mesmo copiando tranca e explosão', () => {
    expect(MARKS.echo).toBe(2);
    const game = position({ x: { 2: mask(0), 4: mask(0, 1) } });
    for (const lastTechnique of ['invert', 'lock', 'bomb'] as const)
      expect(planStrike({ game, lastTechnique, closed: [], envelope: 2 }, 'echo')).toMatchObject({ board: 2 });
  });

  it('mexer no marcado completaria uma trinca: o golpe erra, e não pula para outro', () => {
    let missed = 0;
    for (const kind of ['rotate', 'shuffle'] as const) {
      for (let x = 1; x < 512; x++) {
        const game = position({ x: { 2: x, 4: two } });
        if (game.macroX !== 0) continue;
        const plan = planStrike({ game, lastTechnique: null, closed: [], envelope: 2 }, kind);
        if (plan === null) missed++;
        else expect(plan).toMatchObject({ board: 2 });
      }
    }
    expect(missed).toBeGreaterThan(0);
  });

  it('a Bagunça dá o mesmo resultado em qualquer lance: o aviso e o golpe concordam', () => {
    for (let x = 1; x < 512; x++) {
      const game = position({ x: { 2: x } });
      if (game.macroX !== 0) continue;
      const at = (moveCount: number) => planStrike({ game: { ...game, moveCount }, lastTechnique: null, closed: [], envelope: 2 }, 'shuffle');
      expect(at(41)).toEqual(at(20));
    }
  });

  it('o chefe que fecha o próprio alvo marca outro na hora, e é nesse que bate', () => {
    for (const strike of ['shuffle', 'rotate', 'invert'] as const) {
      const start = fightAt({ x: { 4: mask(0), 2: mask(3) }, o: { 0: two }, player: 2, active: 0 }, { config: bossWith(strike), strikeIn: 2, envelope: 0 });
      const shut = battleEngine.bossMove(start, { board: 0, cell: 2 });
      const mark = shut.envelope;
      expect([shut.strikeIn, mark === null || mark === 0]).toEqual([1, false]);
      const elsewhere = battleEngine.playMove({ ...shut, game: { ...shut.game, activeBoard: null } }, { board: 7, cell: 6 });
      expect(battleEngine.strikePlan(elsewhere)).toMatchObject({ board: mark });
    }
  });

  it('o golpe que erra diz se o alvo ainda estava aberto', () => {
    const config = bossWith('rotate');
    const miss = (x: number) => {
      const b = battleEngine.bossMove(fightAt({ x: { 2: x }, player: 2, active: 5 }, { config, strikeIn: 1, envelope: 2 }), { board: 5, cell: 8 });
      return b.events.find((e) => e.type === 'strike');
    };
    // Girar esta posição fecharia a coluna do meio.
    const stuck = Array.from({ length: 511 }, (_, i) => i + 1).find((x) => position({ x: { 2: x } }).macroX === 0 && planStrike({ game: position({ x: { 2: x } }), lastTechnique: null, closed: [], envelope: 2 }, 'rotate') === null)!;
    expect(miss(stuck)).toMatchObject({ use: null, open: true });
    expect(miss(mask(0, 1, 2))).not.toHaveProperty('open');
  });

  it('fechado por você, o golpe erra; fechado pelo próprio chefe, ele mira outro', () => {
    const won = mask(0, 1, 2);
    const at = (p: Parameters<typeof position>[0]) => planStrike({ game: position(p), lastTechnique: null, closed: [], envelope: 2 }, 'invert');
    expect(at({ x: { 2: won, 4: two } })).toBeNull();
    expect(at({ x: { 4: two }, o: { 2: won } })).toEqual({ id: 'invert', board: 4 });
  });
});

describe('SPEC-030: a conta do dano', () => {
  it('a casca grossa não usa o nome do poder do Troféu', () => {
    const config = { ...bossWith('none'), quirk: 'shell' as const };
    const b = battleEngine.playMove(fightAt({ x: { 0: two }, active: 0 }, { config, shine: true }), { board: 0, cell: 2 });
    const hit = b.events.find((e) => e.type === 'bossHit');
    expect(hit?.type === 'bossHit' ? hit.hit.steps.map((s) => s.source) : []).toContain('shell');
  });
});
