/**
 * `AiPort` real via Web Worker (SPEC-003 A7 / SPEC-005 A1): estado → jogada
 * fora da thread principal, com `Map` isolado por instância, `dispose()` e
 * atraso mínimo humanizado para o jogador acompanhar a jogada da IA.
 */

import type { AiPort, AiRequest, AiResponse } from '@ttt/shared/contracts';

export interface WorkerLike {
  readonly postMessage: (message: AiRequest) => void;
  readonly terminate?: () => void;
  onmessage: ((event: MessageEvent<AiResponse>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
}

export interface WorkerAiOptions {
  readonly minDelayMs?: number;
  readonly createWorker?: () => WorkerLike;
}

interface PendingRequest {
  readonly resolve: (response: AiResponse) => void;
  readonly reject: (error: Error) => void;
}

const DEFAULT_MIN_DELAY_MS = 280;

function defaultCreateWorker(): WorkerLike {
  return new Worker(new URL('../worker/ai.worker.ts', import.meta.url), { type: 'module' });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class WorkerAi implements AiPort {
  private readonly worker: WorkerLike;
  private readonly pending = new Map<number, PendingRequest>();
  private readonly minDelayMs: number;
  private disposed = false;

  constructor(options: WorkerAiOptions = {}) {
    this.minDelayMs = options.minDelayMs ?? DEFAULT_MIN_DELAY_MS;
    this.worker = (options.createWorker ?? defaultCreateWorker)();

    this.worker.onmessage = (event) => {
      const item = this.pending.get(event.data.id);
      if (item === undefined) return;
      this.pending.delete(event.data.id);
      item.resolve(event.data);
    };

    this.worker.onerror = (event) => {
      const error = new Error(`ai.worker error: ${event.message || 'falha inesperada'}`);
      for (const item of this.pending.values()) item.reject(error);
      this.pending.clear();
    };
  }

  readonly request: AiPort['request'] = async (request) => {
    if (this.disposed) throw new Error('WorkerAi encerrado');
    const startedAt = Date.now();
    const response = await new Promise<AiResponse>((resolve, reject) => {
      this.pending.set(request.id, { resolve, reject });
      this.worker.postMessage(request);
    });
    const remaining = this.minDelayMs - (Date.now() - startedAt);
    if (remaining > 0 && !this.disposed) await sleep(remaining);
    if (this.disposed) throw new Error('WorkerAi encerrado');
    return response;
  };

  readonly dispose = (): void => {
    if (this.disposed) return;
    this.disposed = true;
    const error = new Error('WorkerAi encerrado');
    for (const item of this.pending.values()) item.reject(error);
    this.pending.clear();
    this.worker.onmessage = null;
    this.worker.onerror = null;
    this.worker.terminate?.();
  };
}
