/**
 * Entrypoint do Worker (SPEC-004 B7). O runtime só aceita handlers e classes como
 * exports deste módulo: a lógica testável fica em `worker.ts`.
 */

import { createWorker } from './worker';

export { RoomDO } from './adapters/durable-object';
export { LobbyDO } from './adapters/lobby-durable-object';

const worker = createWorker({ now: () => Date.now() });

/** Só o handler `fetch`: o runtime rejeita propriedades que não são handlers. */
export default { fetch: worker.fetch };
