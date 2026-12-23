/** Divide um trabalho de simulação em processos: o script chama a si mesmo com uma parte dos casos. */

import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';

/** `SHARDS=5` no ambiente poupa memória. */
const MAX_SHARDS = Number(process.env.SHARDS ?? 12);

/** `jobs` só roda no processo principal; nos outros, a função não volta. */
export async function inShards<Job, Done>(script: string, jobs: () => readonly Job[], play: (job: Job) => Done): Promise<readonly Done[]> {
  if (process.send !== undefined && process.env.JOBS_SHARD !== undefined) {
    process.send((JSON.parse(process.env.JOBS_SHARD) as Job[]).map(play), () => process.exit(0));
    return new Promise(() => undefined);
  }
  const all = jobs();
  const shards = Math.max(1, Math.min(MAX_SHARDS, availableParallelism() - 2, all.length));
  const parts = await Promise.all(
    Array.from({ length: shards }, (_, k) => new Promise<Done[]>((resolve, reject) => {
      const child = fork(fileURLToPath(script), process.argv.slice(2), { env: { ...process.env, JOBS_SHARD: JSON.stringify(all.filter((_, i) => i % shards === k)) } });
      child.once('message', (r) => resolve(r as Done[]));
      child.once('error', reject);
      child.once('exit', (code) => (code === 0 ? undefined : reject(new Error(`processo terminou com ${code}`))));
    })),
  );
  return parts.flat();
}
