import { describe, expect, it, vi } from 'vitest';
import type { VersusAction, VersusAiPort, VersusAiRequest, VersusAiResponse } from '@ttt/shared/contracts';
import { legalMoves } from '@ttt/shared/domain';
import { createVersusSession } from '@ttt/shared/versus/session';

const flush = () => new Promise((r) => setTimeout(r, 0));
const plain = ({ state }: VersusAiRequest): readonly VersusAction[] => [...(state.offer === null ? [] : [{ kind: 'choose', option: 0 } as const]), { kind: 'move', move: legalMoves(state.game)[0]! }];
const fake: VersusAiPort = { request: async (r) => ({ id: r.id, actions: plain(r) }) };
const base = { seed: 3, difficulty: 'casual', humanPlayer: 1 } as const;
type S = ReturnType<typeof createVersusSession>;
const move = async (s: S) => { s.act({ kind: 'move', move: legalMoves(s.getSnapshot().state.game)[0]! }); await flush(); };

describe('sessão com poderes', () => {
  it('a IA começa quando a pessoa joga de O', async () => {
    const s = createVersusSession({ ...base, ai: fake, humanPlayer: 2 });
    expect(s.getSnapshot().aiPending).toBe(true);
    await flush();
    expect(s.getSnapshot().state.game.player).toBe(2);
    expect(s.getSnapshot().canUndo).toBe(false);
  });

  it('R12: desfazer volta ao começo do turno, antes da escolha, com as mesmas cartas', async () => {
    const s = createVersusSession({ ...base, ai: fake });
    for (let i = 0; i < 3; i++) await move(s);
    const { offer } = s.getSnapshot().state;
    expect(offer).not.toBeNull();
    s.act({ kind: 'choose', option: 2 });
    await move(s);
    expect(s.getSnapshot().state.hands[1]).toHaveLength(1);
    s.undo();
    expect(s.getSnapshot().state.offer).toEqual(offer);
    expect(s.getSnapshot().state.hands[1]).toHaveLength(0);
    s.act({ kind: 'choose', option: 1 });
    s.undo(); // no meio do turno, desfaz só o que já se fez nele
    expect([s.getSnapshot().state.offer, s.getSnapshot().state.turns[1]]).toEqual([offer, 3]);
    s.undo();
    expect(s.getSnapshot().state.turns[1]).toBe(2);
  });

  it('erro da IA não trava: tentar de novo retoma', async () => {
    const request = vi.fn(fake.request).mockRejectedValueOnce(new Error('caiu'));
    const s = createVersusSession({ ...base, ai: { request } });
    await move(s);
    expect(s.getSnapshot()).toMatchObject({ aiError: 'caiu', aiPending: false });
    s.retryAi();
    await flush();
    expect(s.getSnapshot().state.game.player).toBe(1);
  });

  it('turno ilegal da IA vira erro e não deixa a partida pela metade', async () => {
    const ai: VersusAiPort = { request: async (r) => ({ id: r.id, actions: [...plain(r), { kind: 'choose', option: 0 }] }) };
    const s = createVersusSession({ ...base, ai });
    await move(s);
    expect(s.getSnapshot().aiError).not.toBeNull();
    expect(s.getSnapshot().actions).toHaveLength(1);
  });

  it('resposta que chega depois do fechamento, ou de um pedido antigo, é descartada', async () => {
    const answers: ((r: VersusAiResponse) => void)[] = [];
    const ai: VersusAiPort = { request: () => new Promise((resolve) => void answers.push(resolve)) };
    const s = createVersusSession({ ...base, ai });
    s.act({ kind: 'move', move: { board: 0, cell: 4 } });
    const { state } = s.getSnapshot();
    s.retryAi();
    answers[0]!({ id: 1, actions: [{ kind: 'move', move: { board: 4, cell: 0 } }] });
    await flush();
    expect(s.getSnapshot().state).toBe(state);
    s.dispose();
    answers[1]!({ id: 2, actions: [{ kind: 'move', move: { board: 4, cell: 0 } }] });
    await flush();
    expect(s.getSnapshot().state).toBe(state);
  });

  it('não deixa agir fora da vez', () => {
    const s = createVersusSession({ ...base, ai: { request: () => new Promise(() => undefined) } });
    s.act({ kind: 'move', move: { board: 0, cell: 4 } });
    expect(() => s.act({ kind: 'move', move: { board: 4, cell: 0 } })).toThrow(RangeError);
  });
});
