import { describe, expect, it } from 'vitest';
import type { RelicId } from '@ttt/shared/contracts';
import { BATTLE_CONFIG } from '@ttt/shared/battle';
import { scoreHit, type HitContext } from '@ttt/shared/battle/score';

const ctx = (patch: Partial<HitContext> = {}): HitContext => ({
  kind: 'straight', board: 1, hasDiagonal: false, ambush: false, links: 0, lifeLost: 0, ...patch,
});
const diagonal = { kind: 'diagonal', hasDiagonal: true } as const;
const damage = (c: HitContext, relics: readonly RelicId[] = []): number => scoreHit(c, relics, BATTLE_CONFIG).damage;

describe('SPEC-014 I2: conta Força × Mult', () => {
  it.each<[string, HitContext, readonly RelicId[], number]>([
    ['reta', ctx(), [], 30],
    ['diagonal', ctx(diagonal), [], 60],
    ['dupla', ctx({ kind: 'double' }), [], 180],
    ['diagonal com Esquadro', ctx(diagonal), ['esquadro'], 180],
    ['canto, Esquadro antes', ctx({ ...diagonal, board: 0 }), ['esquadro', 'cantoneira'], 360],
    ['canto, Cantoneira antes', ctx({ ...diagonal, board: 0 }), ['cantoneira', 'esquadro'], 240],
    ['corrente com Brasa', ctx({ links: 1 }), ['brasa'], 120],
    ['Cicatriz com 2 perdidos', ctx({ lifeLost: 2 }), ['cicatriz'], 50],
    ['Execução com um elo', ctx({ kind: 'execution', board: null, links: 1 }), [], 400],
    ['Emboscada', ctx({ ambush: true }), ['emboscada'], 90],
    ['dupla com diagonal e Esquadro', ctx({ kind: 'double', hasDiagonal: true }), ['esquadro'], 420],
  ])('%s', (_name, c, relics, expected) => expect(damage(c, relics)).toBe(expected));

  it('relíquia sem condição não entra nos passos; o dano é o do último passo', () => {
    const hit = scoreHit(ctx({ links: 1, board: 0 }), ['esquadro', 'emboscada', 'cantoneira'], BATTLE_CONFIG);
    expect(hit.steps.map((s) => s.source)).toEqual(['base', 'chain', 'cantoneira']);
    const last = hit.steps[hit.steps.length - 1]!;
    expect(hit.damage).toBe(last.force * last.mult);
  });
});
