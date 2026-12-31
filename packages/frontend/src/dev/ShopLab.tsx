/** Bancada da loja (SPEC-040): `/?lab=loja` mostra as cartas e o botão da prévia, sem precisar chegar lá. */

import { useState } from 'react';
import type { RunState } from '@ttt/shared/contracts';
import { runEngine } from '@ttt/shared/run';
import { Shop } from '../run/Shop';

const cards = [{ kind: 'relic', id: 'cantoneira' }, { kind: 'technique', id: 'swap' }, { kind: 'sheet', id: 'diagonal', to: 1 }, { kind: 'supply', id: 'cafe' }] as const;

export function ShopLab() {
  const [run, setRun] = useState<RunState>(() => ({ ...runEngine.start(1), stage: 'shop', gold: 9, place: { stage: 0, island: { boss: 'moinho', risk: 'calm' }, trail: [0], branch: 0 }, stalls: ['novelty'], offers: cards.map((card, i) => ({ card, price: 4 + i * 3, sold: false, stall: 'novelty' })) }) as unknown as RunState);
  return <Shop run={run} onAct={(f) => setRun(f(run))} onBack={() => undefined} />;
}
