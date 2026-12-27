/**
 * `AiPort` real via Web Worker (SPEC-003 A7 / SPEC-005 A1): estado → jogada
 * fora da thread principal, com `Map` isolado por instância, `dispose()` e
 * atraso mínimo humanizado para o jogador acompanhar a jogada da IA.
 */

import type { AiRequest, AiResponse } from '@ttt/shared/contracts';

interface WithId {
  readonly id: number;
}

export interface WorkerLike<Req extends WithId = AiRequest, Res extends WithId = AiResponse> {
  readonly postMessage: (message: Req) => void;
  readonly terminate?: () => void;
  onmessage: ((event: MessageEvent<Res>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
}

export interface WorkerAiOptions<Req extends WithId = AiRequest, Res extends WithId = AiResponse> {
  readonly minDelayMs?: number;
  readonly createWorker?: () => WorkerLike<Req, Res>;
}

interface PendingRequest<Res> {
  readonly resolve: (response: Res) => void;
  readonly reject: (error: Error) => void;
}

const DEFAULT_MIN_DELAY_MS = 280;

function defaultCreateWorker(): WorkerLike {
  return new Worker(new URL('../worker/ai.worker.ts', import.meta.url), { type: 'module' });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** `Req` e `Res` mudam na partida com poderes (SPEC-032 A1); sem eles, é a porta clássica. */
export class WorkerAi<Req extends WithId = AiRequest, Res extends WithId = AiResponse> {
  private readonly worker: WorkerLike<Req, Res>;
  private readonly pending = new Map<number, PendingRequest<Res>>();
  private readonly minDelayMs: number;
  private disposed = false;

  constructor(options: WorkerAiOptions<Req, Res> = {}) {
    this.minDelayMs = options.minDelayMs ?? DEFAULT_MIN_DELAY_MS;
    this.worker = (options.createWorker ?? (defaultCreateWorker as unknown as () => WorkerLike<Req, Res>))();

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

  readonly request = async (request: Req): Promise<Res> => {
    if (this.disposed) throw new Error('WorkerAi encerrado');
    const startedAt = Date.now();
    const response = await new Promise<Res>((resolve, reject) => {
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
