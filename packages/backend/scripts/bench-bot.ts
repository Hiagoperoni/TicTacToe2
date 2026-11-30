/**
 * Bench do Ghost Bot (SPEC-008 B1 · ADR-010): CPU por jogada do `createMctsBrain`
 * em posições variadas. Meta: p95 bem abaixo dos 10 ms de CPU do plano Free.
 * Uso: npx tsx packages/backend/scripts/bench-bot.ts
 */

import { createRng } from '@ttt/shared/ai/rng';
import { applyMove, createInitialState, legalMoves, type GameState } from '@ttt/shared/domain';
import { createMctsBrain } from '../src/bot/brain';
import { GHOST_BOT_CONFIG } from '../src/bot/config';

const brain = createMctsBrain();
const rng = createRng(7);
const samples: number[] = [];
for (let game = 0; game < 20; game += 1) {
  let state: GameState = createInitialState();
  while (state.status === 'in_progress') {
    const t = performance.now();
    const move = brain(state, rng.nextInt(2 ** 31) + 1);
    samples.push(performance.now() - t);
    state = applyMove(state, move);
    const reply = legalMoves(state);
    if (state.status === 'in_progress' && reply.length > 0) state = applyMove(state, reply[rng.nextInt(reply.length)]!);
  }
}
samples.sort((a, b) => a - b);
const at = (q: number) => samples[Math.min(samples.length - 1, Math.floor(q * samples.length))]!.toFixed(2);
console.log(`ghost bot iterations=${GHOST_BOT_CONFIG.iterations} rollout=${GHOST_BOT_CONFIG.rollout} jogadas=${samples.length}`);
console.log(`p50=${at(0.5)}ms p95=${at(0.95)}ms p99=${at(0.99)}ms max=${at(1)}ms`);
