import { describe, expect, it } from 'vitest';
import { ENEMY_SPRITES } from '../../src/characters/enemies';
import { apressadoAt } from '../../src/characters/remade';
import { beamOf, pageLight, LIGHT_TINTS } from '../../src/pixel/lights';
import { orbOf } from '../../src/pixel/heavens';
import { NOON, lowSun, skyAt, slantOf, themeAt } from '../../src/pixel/sky';

const at = (hour: number, minute = 0) => skyAt(new Date(2026, 5, 10, hour, minute));

describe('SPEC-030 §2.9: o céu na hora do aparelho', () => {
  it('sol das 6 às 18, lua das 18 às 6, do nascer ao pôr', () => {
    expect([6, 12, 18, 0, 3].map((h) => at(h).at)).toEqual([0, 0.5, 0, 0.5, 0.75]);
    expect(at(17, 59).at).toBeGreaterThan(0.99);
    expect([at(6, 30), at(12), at(17, 30)].map(lowSun)).toEqual([true, false, true]);
  });

  it('cruza a janela da esquerda para a direita, mais alto no meio', () => {
    const [rise, top, set] = [orbOf({ ...NOON, at: 0 }, 24), orbOf(NOON, 24), orbOf({ ...NOON, at: 1 }, 24)];
    expect(rise[0]).toBeLessThan(0);
    expect(set[0]).toBeGreaterThan(0);
    expect([Math.abs(top[0]), top[1] < rise[1] && top[1] < set[1]]).toEqual([0, true]);
  });

  it('a luz deita para longe do astro, e o caderno recebe luz a qualquer hora', () => {
    const slants = [0, 0.25, 0.5, 0.75, 1].map((t) => slantOf({ ...NOON, at: t }));
    expect(slants).toEqual([...slants].sort((a, b) => b - a));
    expect(beamOf('desk', 427, 267).slant).toBeCloseTo(-0.65);
    for (const t of [0, 0.5, 1]) for (const scene of ['attic', 'desk'] as const) {
      const lit = pageLight({ x: 60, y: 66, width: 324, height: 160 }, scene, { width: 427, height: 267 }, 'day', { ...NOON, at: t });
      expect(lit.filter((c) => c === LIGHT_TINTS.day.ray).length, `${scene} ${t}`).toBeGreaterThan(500);
    }
  });

  it('a fase da lua é a do dia', () => {
    // Cheia em 3 de janeiro de 2026 e nova em 18 de janeiro de 2026 (UTC).
    expect(skyAt(new Date(Date.UTC(2026, 0, 3, 10))).moon).toBeCloseTo(0.5, 1);
    const fresh = skyAt(new Date(Date.UTC(2026, 0, 18, 20))).moon;
    expect(Math.min(fresh, 1 - fresh)).toBeLessThan(0.05);
  });

  it('aparência "Pela hora" segue o relógio; as outras ficam como foram escolhidas', () => {
    const [noon, night] = [new Date(2026, 5, 10, 12), new Date(2026, 5, 10, 22)];
    expect([themeAt('auto', noon), themeAt('auto', night), themeAt('light', night), themeAt('dark', noon)]).toEqual(['light', 'dark', 'light', 'dark']);
  });
});

describe('SPEC-030 §2.9: os ponteiros do Apressado', () => {
  it('mudam de minuto em minuto e o desenho é o mesmo dentro do minuto', () => {
    const [a, b, c] = [new Date(2026, 1, 1, 3, 0, 5), new Date(2026, 1, 1, 3, 0, 50), new Date(2026, 1, 1, 9, 45)];
    const first = apressadoAt(a);
    expect(apressadoAt(b)).toBe(first);
    expect(apressadoAt(c).poses.idle).not.toEqual(first.poses.idle);
  });
  it('as três poses continuam com 24×24', () => {
    for (const pose of ['idle', 'hit', 'cast'] as const) expect(ENEMY_SPRITES.apressado.poses[pose].map((r) => r.length)).toEqual(Array(24).fill(24));
  });
});
