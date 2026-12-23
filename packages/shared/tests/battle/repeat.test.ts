import { describe, expect, it } from 'vitest';
import type { BattleState } from '@ttt/shared/contracts';
import { BATTLE_CONFIG, battleEngine as engine } from '@ttt/shared/battle';
import { TOP, fightAt, mask } from './helpers';

const config = { ...BATTLE_CONFIG, repeatDivisor: 2 };
const close = (patch: Partial<BattleState>, cells = mask(0, 1), last = 2, relics: Parameters<typeof fightAt>[2] = []) =>
  engine.playMove(fightAt({ x: { 4: cells }, active: 4 }, { config, ...patch }, relics), { board: 4, cell: last });
const hit = (b: BattleState) => {
  const event = b.events.find((e) => e.type === 'bossHit');
  if (event?.type !== 'bossHit') throw new Error('sem golpe');
  return event.hit;
};

describe('SPEC-019 I3: a Professora', () => {
  it('repetir o jeito corta a Força pela metade; variar, não', () => {
    expect([close({}), close({ lastKind: 'diagonal' }), close({ lastKind: 'straight' })].map((b) => hit(b).damage)).toEqual([30, 30, 15]);
    expect(hit(close({ lastKind: 'straight' })).steps.map((s) => s.source)).toEqual(['base', 'repeat']);
    expect(hit(close({ lastKind: 'diagonal' }, mask(0, 4), 8)).damage).toBe(30);
  });

  it('o corte é o último passo, depois das relíquias, e fica em número inteiro', () => {
    const { steps, damage } = hit(close({ lastKind: 'straight', playerLife: 3, config: { ...config, repeatDivisor: 3 } }, mask(0, 1), 2, ['cicatriz', 'miolo']));
    expect(steps.map((s) => [s.source, s.force, s.mult])).toEqual([['base', 30, 1], ['cicatriz', 40, 1], ['miolo', 40, 2], ['repeat', 14, 2]]);
    expect(damage).toBe(28);
  });

  it('guarda o último jeito entre golpes e tabuleiros; turno sem fechar não apaga', () => {
    const b = close({});
    expect([b.lastKind, engine.playMove(fightAt({ active: 3 }, { config, lastKind: 'diagonal' }), { board: 3, cell: 0 }).lastKind]).toEqual(['straight', 'diagonal']);
  });

  it('a Execução nunca é cortada e não conta como jeito', () => {
    const start = fightAt({ x: { 0: TOP, 1: TOP, 2: mask(0, 1) }, active: 2 }, { config, bossLife: 5_000, lastKind: 'straight' });
    const b = engine.playMove(start, { board: 2, cell: 2 });
    const hits = b.events.flatMap((e) => (e.type === 'bossHit' ? [e.hit] : []));
    expect(hits.map((h) => [h.kind, h.steps.some((s) => s.source === 'repeat')])).toEqual([['straight', true], ['execution', false]]);
    expect(b.lastKind).toBe('straight');
  });

  it('nas outras lutas, repetir não muda nada', () => {
    expect(hit(close({ config: BATTLE_CONFIG, lastKind: 'straight' })).damage).toBe(30);
  });
});
