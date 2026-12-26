# SPEC-011 — Hash de Zobrist, transposição e IA que lembra entre turnos

Fonte:
- [`base/02`](base/02-especificacao-tecnica-ia.md) §1 (Zobrist de 64 bits em duas
  metades) e §3 (matriz de dificuldade, linha "Reutilização da Árvore");
- [TDD](../tdd/TDD.md) §6 ("invariância do hash de Zobrist");
- [SPEC-002](SPEC-002-mcts.md) (MCTS em arena) e [SPEC-010](SPEC-010-puzzles-e-desafio-diario.md)
  (solver exato);
- **[ADR-013](../adr/ADR-013-zobrist-e-reaproveitamento-da-arvore.md)**: decisões
  desta SPEC.

Status (30/11/2026): **Implementada.**

- Trilha B (B1–B3): hash, tabela, solver com tabela e árvore reaproveitada, com testes
  verdes e o ganho medido (§7.1).
- Trilha A (A1): worker real validado no navegador contra o Mestre: partida completa,
  desfazer e revanche, sem erro no console.

Papel no roadmap: fecha o item "Zobrist + transposição". Deixa o Mestre e o
Competitivo mais fortes com a mesma latência e dá ao solver de puzzles folga de
orçamento. O hash fica pronto para análise pós-jogo e livro de aberturas.

## 0. Crítica do estado atual (jogador que odeia jogo da velha)

| # | Crítica | Severidade |
| :- | :--- | :--- |
| C1 | **O "Mestre" tem amnésia.** A cada lance ele recomeça do zero e pensa 45 ms: cerca de 750 simulações no desktop, menos no celular. A resposta que eu dei já estava na árvore dele um segundo antes, e ele jogou fora. | Alta |
| C2 | **Pensar mais tempo não é saída.** Aumentar o orçamento deixa a resposta lenta e gasta bateria. O ganho tem de vir de não desperdiçar trabalho. | Alta |
| C3 | **A base 02 e o TDD prometem Zobrist e reaproveitamento**, e nada disso existe. É documentação mentindo sobre o produto. | Média |
| C4 | **O solver de puzzles refaz as mesmas posições:** o aprofundamento k = 1..4 e as transposições. O orçamento por lance tem pouca folga para puzzles mais longos no futuro. | Baixa |

## 1. Rastreabilidade

| Requisito | Origem | Critério |
| :- | :--- | :--- |
| R11.1 Hash de Zobrist de 64 bits (hi/lo), incremental em O(1), igual ao completo, chaves geradas por semente | base 02 §1 · TDD §6 · C3 | §3 I1 |
| R11.2 Tabela de transposição de memória fixa, sem objeto por entrada | base 02 §1 | §3 I2 |
| R11.3 Solver com tabela: mesmas respostas, menos nós | C4 · ADR-013 §3 | §3 I3 |
| R11.4 MCTS herda a sub-árvore da posição nova (achada pelo hash), determinístico | base 02 §3 · C1 · ADR-013 §2 | §3 I4 |
| R11.5 Só Competitivo e Mestre herdam; o worker mantém o motor vivo entre lances | base 02 §3 · C2 | §3 I5–I6 |
| R11.6 Ganho medido: o Mestre com reaproveitamento vence o Mestre sem, com o mesmo orçamento | C1 · C2 | §3 I7 |

## 2. Contratos TypeScript

### 2.1 `packages/shared/src/domain/zobrist.ts` (novo, puro)

```ts
export const ZOBRIST_CONFIG = { version: 1, seed: 0x5eed_0b17 } as const;
export interface ZobristHash { readonly hi: number; readonly lo: number } // Uint32 cada
export function hashOf(state: GameState): ZobristHash;                     // O(81)
export function hashAfter(prevHash: ZobristHash, prev: GameState, move: Move, next: GameState): ZobristHash; // O(1)
export const sameHash: (a: ZobristHash, b: ZobristHash) => boolean;
```

### 2.2 `packages/shared/src/ai/` (puro)

```ts
// transposition.ts
export const TT_LIMITS = { minBits: 4, maxBits: 24 } as const;
export class TranspositionTable {
  constructor(bits: number);                       // 2^bits entradas, RangeError fora dos limites
  get(hash: ZobristHash): { readonly a: number; readonly b: number } | null;
  set(hash: ZobristHash, a: number, b: number): void; // a, b em 0..255; substitui sempre
  clear(): void;
  readonly size: number; probes: number; hits: number;
}

// tree.ts
export const TREE_LIMITS = { reuseDepth: 2, maxReusedNodes: 200_000 } as const;
export class SearchTree { /* arena: visits, rewards, parent, firstChild, nextSibling, nodeMove, states */
  rerootAt(node: number, extra: number, maxNodes?: number): SearchTree;
}
export function findReusable(tree: SearchTree, state: GameState, depth?: number): number; // -1 = não achou

// mcts.ts (3º parâmetro opcional; resultado ganha dois campos)
export function search(state: GameState, options?: MctsOptions, previous?: SearchTree | null): MctsResult;
interface MctsResult { /* … */ readonly reusedVisits: number; readonly tree: SearchTree }

// difficulty.ts
interface DifficultyPreset { /* … */ readonly reuseTree: boolean } // competitivo e mestre: true

// engine.ts (novo): a regra de herdar/descartar, pura e testável
export interface AiEngine {
  readonly think: (state: GameState, difficulty: Difficulty, seed: number, overrides?: Partial<MctsOptions>) => MctsResult;
  readonly reset: () => void;
}
export function createAiEngine(): AiEngine;
```

### 2.3 `packages/shared/src/puzzles/solver.ts` (alteração compatível)

```ts
export const SOLVER_CONFIG = { tableBits: 13 } as const;
export interface SolverBudget { nodes: number; readonly maxNodes: number; readonly table: TranspositionTable | null }
export const newBudget: (maxNodes: number, tableBits?: number) => SolverBudget; // 0 = sem tabela
```

### 2.4 `packages/shared/src/contracts/ai-worker.ts` (campo opcional, compatível)

```ts
export interface AiResponse { /* … */ readonly reusedVisits?: number }
```

## 3. Invariantes (critérios de aceitação)

| # | Invariante | Teste |
| :- | :--- | :--- |
| I1 | **Hash.** Incremental = completo em todo lance de 300 partidas aleatórias, incluindo quadrante ganho, empatado, jogada livre e fim. Mesma posição por ordens diferentes ⇒ mesmo hash (todas as sequências de 3 lances). Posições diferentes ⇒ hashes diferentes (mais de 20 mil posições). Lado da vez e alvo mudam o hash. O hash de uma posição fixa é estável entre versões. | `shared/tests/domain/zobrist.test.ts` |
| I2 | **Tabela.** Devolve só pela chave completa (hi e lo). Outra posição no mesmo slot não é confundida e a substitui. O tamanho fica nos limites, com memória previsível. | `shared/tests/ai/transposition.test.ts` |
| I3 | **Solver.** `minimalWin` e `winningMoves` dão a mesma resposta com e sem tabela em 100 posições de fim de jogo, e com tabela gastam menos nós. O pacote continua provado (I3 da SPEC-010). | `shared/tests/puzzles/solver.test.ts`, `pack.test.ts` |
| I4 | **Reaproveitamento.** Após lance da IA + resposta, a busca herda exatamente as visitas do neto correspondente. Não altera a árvore anterior. É determinística com a mesma árvore e semente. Posição fora da árvore (desfazer, partida nova, 3+ lances) dá busca do zero, idêntica à busca sem árvore. A cópia preserva a ordem dos irmãos e respeita o teto de nós. | `shared/tests/ai/tree-reuse.test.ts` |
| I5 | **Motor.** Só Competitivo e Mestre herdam. `reset` e a troca de nível esquecem a árvore. | `shared/tests/ai/engine.test.ts` |
| I6 | **Worker.** Mantém um `AiEngine` por instância e devolve `reusedVisits`. Os contratos de MCTS anteriores (SPEC-002) continuam verdes. | `shared/tests/ai/mcts.test.ts`, E2E no navegador |
| I7 | **Ganho medido.** O Mestre com reaproveitamento contra o Mestre sem, com o mesmo orçamento de iterações, cores alternadas e aberturas sorteadas, marca mais de 50% dos pontos com significância (≥ 2 erros-padrão) em `reuse-bench.ts`. A latência por lance não sobe. | `shared/scripts/reuse-bench.ts` (resultado no §7.1) |

## 4. Desenho

- **Hash:** ver ADR-013 §1. `hashAfter` compara `prev` e `next`: a casa jogada, o
  quadrante que mudou de estado (só o do lance pode mudar), o alvo e o lado. Não
  repete a regra.
- **Árvore (`tree.ts`):**
  - a arena sai de `mcts.ts` (que estava com 296 linhas) para a classe `SearchTree`;
  - `rerootAt` copia em largura, inserindo os filhos em ordem inversa para manter a
    lista igual à da origem;
  - `findReusable` desce só até a profundidade `moveCount(novo) − moveCount(raiz)` (no
    máximo 2), carregando o hash por `hashAfter`, e confirma pela grade exata.
- **Busca:** a cópia acontece depois de `start = now()`, então o custo dela entra no
  orçamento de tempo do nível e a latência não muda.
- **Solver:** os nós OU (`winsFrom`) consultam e gravam a tabela. Os nós E não gravam:
  os filhos deles já estão na tabela. O orçamento novo cria tabela nova, então a
  memória vive o tempo de uma consulta.
- **Worker (Trilha A):** `ai.worker.ts` cria um `createAiEngine()` no carregamento e
  repassa as mensagens. Não há regra no worker.

## 5. Matriz de tarefas (paralelas, sem colisão de arquivos)

### Trilha B — motor (sem UI)

| Task | Arquivos exatos | Done Definition |
| :- | :--- | :--- |
| **B1** Hash | `shared/src/domain/zobrist.ts`, `tests/domain/zobrist.test.ts` | I1 verde |
| **B2** Tabela e solver | `shared/src/ai/transposition.ts`, `shared/src/puzzles/solver.ts`, `tests/ai/transposition.test.ts`, `tests/puzzles/solver.test.ts`, `scripts/solver-cost.ts` | I2–I3 verdes; tabela do §ADR-013 §3 reproduzível |
| **B3** Árvore e motor | `shared/src/ai/{tree,mcts,difficulty,engine}.ts`, `contracts/ai-worker.ts`, `tests/ai/{tree-reuse,engine}.test.ts`, `scripts/reuse-bench.ts` | I4, I5 e I7 verdes |

### Trilha A — cliente (só `packages/frontend`, depois do B3)

| Task | Arquivos exatos | Done Definition |
| :- | :--- | :--- |
| **A1** Worker com memória | `src/worker/ai.worker.ts` | I6. Partida contra Mestre no navegador: `reusedVisits > 0` a partir do 2º lance da IA, sem erro no console, sem atraso perceptível |

## 6. Done Definition global

- `npm run check` verde e build do frontend verde.
- `reuse-bench.ts` cumpre I7 e o resultado fica no §7.1.
- Partida contra o Mestre no navegador (desktop e 375 px), com crítica de quem odeia
  o gênero, registrada no §7.1.

## 7. Fora de escopo

- **MCGS** (grafo de transposição dentro da busca): exige outra retropropagação
  (ADR-013 §2).
- **Reaproveitamento no Ghost Bot:** o servidor é medido por CPU e o bot é fraco de
  propósito.
- **Aumentar o tempo de pensar** do Mestre para ocupar o atraso humano de 280 ms: muda
  a calibragem dos níveis e o consumo de bateria. Vai para a SPEC de calibragem.
- **Repetição de posição e livro de aberturas:** usam o hash, mas são outras features.

## 7.1 Medições e achados

**Ganho do reaproveitamento (I7)**, medido com `reuse-bench.ts`: Mestre com
reaproveitamento contra Mestre sem, com cores alternadas e 2 lances de abertura
sorteados.

| Orçamento por lance | Jogos | Pontos com reaproveitamento | Erros-padrão acima de 50% | Visitas herdadas na raiz |
| :- | -: | -: | -: | -: |
| 750 iterações (determinístico) | 160 | 57,5% | 1,9 | 12,4% |
| 750 iterações, outra amostra | 40 | 60,0% | 1,3 | 12,1% |
| **45 ms reais (o do jogo)** | **200** | **58,0%** | **2,3** | **14,0%** |

- **Latência:** não sobe. A cópia da sub-árvore entra no orçamento de 45 ms; o
  worker real devolveu 45 a 46 ms por lance com herança de até 59 visitas.
- **Solver (I3):** os nós caem 37% no pacote (584 mil → 367 mil); o tempo fica igual
  (~380 ms). Ver ADR-013 §3.

**Achados da validação no navegador:**

| # | Achado | Decisão |
| :- | :--- | :--- |
| V1 | A herança no worker real é pequena (1 a 59 visitas) quando o adversário responde com lances fracos. A IA não tinha explorado esses lances. | Esperado. O ganho aparece justamente quando o adversário joga bem, que é o caso do Mestre. |
| V2 | Desfazer e revanche levam a posições fora da árvore. | A busca recomeça do zero sem erro (I4). Conferido no navegador. |
| V3 | Quem joga não vê diferença na tela. O Mestre fica mais forte sem pensar mais tempo. | Aceito: é uma feature de motor. Mostrar a força do bot vai para a SPEC de calibragem (§7). |

Não verificado: a herança e a memória em celular fraco real. A árvore herdada tem
poucos milhares de nós com 45 ms por lance.

## 8. Débitos e riscos

- **Colisão de hash no solver:** 64 bits com verificação nas duas metades. A chance de
  colisão em 100 mil posições é da ordem de 10⁻¹⁰. No MCTS, a grade exata confirma,
  então lá o risco é zero.
- **Memória do worker:** até 200 mil nós herdados, mais a busca do turno. Com 45 ms por
  lance, a árvore real fica em poucos milhares de nós.
