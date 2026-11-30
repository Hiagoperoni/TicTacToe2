import { describe, expect, it, vi } from 'vitest';
import { createInitialState } from '@ttt/shared/domain';
import type { AiRequest, AiResponse } from '@ttt/shared/contracts';
import { WorkerAi, type WorkerLike } from '../../src/session/worker-ai';

function fakeWorkerFactory() {
  const workers: Array<WorkerLike & { terminate: ReturnType<typeof vi.fn>; posted: AiRequest[] }> = [];
  const createWorker = () => {
    const posted: AiRequest[] = [];
    const worker = {
      posted,
      onmessage: null as ((event: MessageEvent<AiResponse>) => void) | null,
      onerror: null as ((event: ErrorEvent) => void) | null,
      terminate: vi.fn(),
      postMessage: (msg: AiRequest) => {
        posted.push(msg);
        queueMicrotask(() => {
          worker.onmessage?.({
            data: { id: msg.id, move: { board: 4, cell: 4 }, iterations: 10, elapsedMs: 1 },
          } as MessageEvent<AiResponse>);
        });
      },
    };
    workers.push(worker);
    return worker;
  };
  return { workers, createWorker };
}

describe('WorkerAi (SPEC-005 A1)', () => {
  it('isola requisições por instância e chama terminate() no dispose()', async () => {
    const { workers, createWorker } = fakeWorkerFactory();
    const a = new WorkerAi({ minDelayMs: 0, createWorker });
    const b = new WorkerAi({ minDelayMs: 0, createWorker });

    const state = createInitialState();
    const [ra, rb] = await Promise.all([
      a.request({ id: 1, state, difficulty: 'casual', seed: 1 }),
      b.request({ id: 1, state, difficulty: 'casual', seed: 2 }),
    ]);

    expect(ra.move).toEqual({ board: 4, cell: 4 });
    expect(rb.move).toEqual({ board: 4, cell: 4 });
    expect(workers[0].posted).toHaveLength(1);
    expect(workers[1].posted).toHaveLength(1);

    a.dispose();
    expect(workers[0].terminate).toHaveBeenCalledTimes(1);
    expect(workers[1].terminate).not.toHaveBeenCalled();
    await expect(a.request({ id: 2, state, difficulty: 'casual', seed: 3 })).rejects.toThrow();
    b.dispose();
  });
});
