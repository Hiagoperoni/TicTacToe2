# SPEC-010 — Puzzles táticos e Desafio do dia

Fonte:
- [`base/02`](base/02-especificacao-tecnica-ia.md) §4 (mineração de puzzles);
- [`base/04`](base/04-economia-f2p.md) (Desafio Diário, ofensiva diária);
- [`base/05`](base/05-ux-mobile-gamefeel-ai-harness.md) (game feel);
- [SPEC-009](SPEC-009-notacao-e-replay.md): FEN e replay, que esta SPEC reaproveita;
- **[ADR-012](../adr/ADR-012-puzzles-por-prova-exata-e-desafio-diario-offline.md)**: decisões
  desta SPEC.

Status (30/11/2026): **Implementada.**

- Trilha B (B0–B4): 240 puzzles (60 por nível) provados pelo CI.
- Trilha A (A1–A3): validada no navegador (desktop e 375 px, Claro e Escuro). O
  Desafio do dia foi resolvido de ponta a ponta. No treino, o erro, "Ver solução"
  e "Tentar de novo" funcionaram.

Papel no roadmap: fecha "mineração de puzzles". Dá ao jogo um motivo para voltar todo
dia, que é o núcleo do modelo Duolingo da base 04. Funciona offline e sem servidor.
Prepara o terreno para a economia (recompensa do desafio) quando houver contas.

## 0. Crítica do estado atual (jogador que odeia jogo da velha)

| # | Crítica | Severidade |
| :- | :--- | :--- |
| C1 | **Nada me traz de volta amanhã.** Sem missão, sem desafio, sem sequência de dias: o jogo é uma partida avulsa. | Crítica |
| C2 | **Não sei jogar melhor.** Perco para a IA e o jogo não me ensina nenhum padrão tático, como quadrante que manda o oponente para jogada livre ou dupla ameaça no macro. | Alta |
| C3 | **Partida completa é longa** (40 a 60 lances). Às vezes só tenho 1 minuto. | Alta |
| C4 | **A base 02 valida puzzles por estatística do MCTS.** Puzzle com refutação diz "errado" para o lance certo e destrói a confiança. | Alta |
| C5 | **A base 04 pressupõe servidor** para o desafio global, e hoje não há deploy. | Média |

## 1. Rastreabilidade

| Requisito | Origem | Critério |
| :- | :--- | :--- |
| R10.1 Solver exato "vence em k" com orçamento e "não sei" explícito | C4 · ADR-012 §1 | §3 I1–I2 |
| R10.2 Pacote de puzzles minerado, determinístico e provado no CI (único lance, `k` mínimo) | base 02 §4 · ADR-012 §2–3 | §3 I3–I4 |
| R10.3 Partida do puzzle julgada pela prova, com resposta do oponente que mais resiste | ADR-012 §4 | §3 I5–I6 |
| R10.4 Desafio do dia igual para todos no mesmo dia UTC, offline | base 04 · C5 · ADR-012 §5 | §3 I7 |
| R10.5 Tela de puzzle: objetivo claro, lances restantes, acerto e erro explicados, tentar de novo, ver solução | C2, C3 | §3 I8–I9 |
| R10.6 Home com "Desafio do dia" (estado e sequência) e "Treino" por nível | C1 | §3 I10 |
| R10.7 Progresso local Zero-PII: resolvidos, diário e sequência de dias | base 04 · base 07 | §3 I11 |

## 2. Contratos TypeScript

### 2.1 `packages/shared/src/contracts/puzzle.ts` (novo, propriedade desta SPEC)

```ts
export const PUZZLE_LEVELS = [1, 2, 3, 4] as const;          // vence em k lances
export type PuzzleLevel = (typeof PUZZLE_LEVELS)[number];

export interface Puzzle {
  readonly id: string;          // 'p001'… estável no pacote
  readonly fen: string;         // UTTT-FEN v1 (SPEC-009); o lado da vez é quem resolve
  readonly winIn: PuzzleLevel;
  /** Linha principal em DAN: atacante, defesa, …, lance final (2k−1 jogadas). */
  readonly line: string;
}

export type PuzzleRunStatus = 'playing' | 'solved' | 'failed';
export interface PuzzleRunState {
  readonly puzzle: Puzzle;
  readonly state: GameState;
  readonly attacker: Player;
  readonly movesLeft: number;   // lances do atacante que ainda pode usar
  readonly status: PuzzleRunStatus;
  readonly played: readonly Move[]; // desde a FEN (para o replay e o "ver solução")
  readonly lastMove: Move | null;
}
```

### 2.2 `packages/shared/src/puzzles/` (puro: depende de `domain`, `ai/policy`, `notation`, `contracts`)

```ts
// solver.ts
export class BudgetExceeded extends Error {}
export interface SolverBudget { nodes: number; readonly maxNodes: number }
export function newBudget(maxNodes: number): SolverBudget;
export function attackerWins(state: GameState, k: number, b: SolverBudget): boolean;
export function defenderLoses(state: GameState, attacker: Player, k: number, b: SolverBudget): boolean;
export function minimalWin(state: GameState, maxK: number, b: SolverBudget): number | null; // menor k, ou null
export function winningMoves(state: GameState, k: number, b: SolverBudget): Move[];      // todos os 1ºs lances que vencem em k

// run.ts
export const PUZZLE_RUN_CONFIG: { readonly maxNodes: number };
export function startRun(puzzle: Puzzle): PuzzleRunState;
export function playRun(run: PuzzleRunState, move: Move): PuzzleRunState; // aplica o lance do jogador e a resposta do oponente
export function solutionRecord(puzzle: Puzzle): MatchRecord;                // para o ReplayScreen (startFen = fen)

// daily.ts
export const DAILY_LEVEL_BY_WEEKDAY: readonly PuzzleLevel[]; // dom..sáb (UTC)
export function dayKey(date: Date): string;                    // 'AAAA-MM-DD' em UTC
export function dailyPuzzle(date: Date, pack: readonly Puzzle[]): Puzzle;
export function puzzlesOfLevel(pack: readonly Puzzle[], level: PuzzleLevel): readonly Puzzle[];

// pack.ts (GERADO pelo script; não editar à mão)
export const PUZZLE_PACK: readonly Puzzle[];
```

### 2.3 Cliente (interno à Trilha A)

```ts
// src/puzzles/progress.ts — localStorage, chave versionada
export interface PuzzleProgress {
  readonly solved: readonly string[];               // ids
  readonly daily: Readonly<Record<string, 'solved' | 'failed'>>; // por dayKey (1ª tentativa conta)
}
export function loadProgress(storage): PuzzleProgress;
export function recordResult(storage, puzzleId, result, dailyKey | null): PuzzleProgress;
export function dailyStreak(progress, today: string): number; // dias UTC seguidos resolvidos até hoje (ou ontem)
```

## 3. Invariantes (critérios de aceitação)

| # | Invariante | Teste |
| :- | :--- | :--- |
| I1 | **Corretude do solver.** Em posições curtas, o solver concorda com um minimax de força bruta escrito no teste. Casos: vitória em 1, posição sem vitória e vitória por desempate. Vencer em `k` implica vencer em `k + 1`. | `shared/tests/puzzles/solver.test.ts` |
| I2 | **Orçamento.** Estourado, o solver lança `BudgetExceeded` em vez de responder. A mesma entrada dá a mesma contagem de nós (determinismo). | `solver.test.ts` |
| I3 | **Pacote provado.** Todo puzzle do `PUZZLE_PACK` cumpre: FEN válida; `minimalWin` = `winIn`; exatamente um primeiro lance vencedor, igual ao 1º lance de `line`; `line` legal, com `2·winIn − 1` jogadas (ou `2·winIn − 2` quando toda defesa do último turno trava o tabuleiro a favor do atacante, pelo desempate) e terminando em vitória do atacante; ids e FENs únicos. | `shared/tests/puzzles/pack.test.ts` |
| I4 | **Volume e reprodutibilidade.** O pacote tem pelo menos 40 puzzles por nível. O script de mineração usa sementes fixas e é determinístico (verificado em amostra pequena). | `pack.test.ts`, `mine.test.ts` |
| I5 | **Lances aceitos.** O lance da linha é aceito. Um lance alternativo que mantém a vitória forçada também é aceito. O lance final vence e dá `solved`. Um lance que não força a vitória dá `failed`, com o estado mostrando esse lance. | `shared/tests/puzzles/run.test.ts` |
| I6 | **Resposta do oponente.** É legal, determinística e a que mais resiste (maior `k` mínimo restante). Com o orçamento esgotado, só o lance da linha é aceito. | `run.test.ts` |
| I7 | **Desafio do dia.** `dailyPuzzle` é puro: o mesmo dia UTC dá o mesmo puzzle, em qualquer fuso; o nível segue `DAILY_LEVEL_BY_WEEKDAY`; dias consecutivos do mesmo nível não repetem enquanto houver puzzle novo. | `shared/tests/puzzles/daily.test.ts` |
| I8 | **Tela do puzzle.** Mostra "X joga e vence em k" e quantos lances restam. A jogada do jogador e a resposta do oponente aparecem, a resposta com um pequeno atraso e timers injetáveis. O tabuleiro trava fora da vez. | `frontend/tests/screens/puzzle-screen.test.tsx` |
| I9 | **Fim do puzzle.** Ao resolver, aparece a celebração e "Próximo". Ao errar, aparece "Esse lance não força a vitória", "Tentar de novo" (volta à FEN) e "Ver solução" (abre o replay da linha a partir da FEN). | `puzzle-screen.test.tsx` |
| I10 | **Home.** O card do Desafio do dia mostra o nível e o estado (novo, resolvido ou errado hoje) e a sequência de dias. O Treino abre o próximo puzzle não resolvido do nível escolhido. | `frontend/tests/screens/home-puzzles.test.tsx` |
| I11 | **Progresso.** Só a 1ª tentativa do dia conta para o diário. A sequência conta dias UTC consecutivos resolvidos terminando hoje ou ontem. JSON corrompido é descartado. Nada além de ids e datas é salvo. | `frontend/tests/puzzles/progress.test.ts` |

## 4. Desenho

### 4.1 Solver (Trilha B)

- **Busca E-OU:**
  - `attackerWins(s, k)`: algum lance vence na hora ou deixa `defenderLoses(n, k − 1)`.
  - `defenderLoses(s, k)`: todo lance perde na hora (desempate a favor do atacante) ou
    deixa `attackerWins(n, k)`.
- **Ordem dos lances** (`analyzeCandidate`): primeiro os que vencem o jogo, depois os
  que fecham quadrante e depois os que bloqueiam. Assim o atacante acha a vitória e o
  defensor acha a refutação cedo.
- **Sem tabela de transposição na v1.** O protótipo mediu no máximo cerca de 24 mil
  nós por posição. Zobrist fica para a SPEC de IA.

### 4.2 Mineração (Trilha B)

- **Partidas:** sementes fixas, MCTS `casual` contra `casual` com 400 iterações e
  `timeBudgetMs: 0`, para ser determinístico.
- **Posições analisadas:** as últimas 20 de cada partida. Para cada uma, calcula
  `minimalWin(≤ 4)` com orçamento e depois `winningMoves(k)`. Fica com a posição se
  houver exatamente um lance vencedor.
- **Duplicatas:** removidas por FEN.
- **Linha principal:** o lance vencedor, depois a defesa que mais resiste e assim por
  diante. É o mesmo algoritmo do `run.ts`, para que a linha gravada seja a que o jogo
  joga.
- **Saída:** o script grava `pack.ts` com um puzzle por linha, cabeçalho "GERADO" e as
  sementes usadas. O limite é `MINE_CONFIG.perLevel` (60) por nível.

### 4.3 Cliente (Trilha A)

- **`src/puzzles/use-puzzle.ts`:**
  - envolve `startRun`/`playRun`;
  - a resposta do oponente aparece depois de `PUZZLE_UI.replyDelayMs` (450 ms);
  - os timers são injetáveis.
- **`src/screens/PuzzleScreen.tsx`:**
  - **Cabeçalho:** "Desafio do dia", ou "Treino · Difícil", com o nível.
  - **Faixa de objetivo:** marca do atacante, "joga e vence em k" e as pastilhas de
    lances restantes.
  - **Tabuleiro:** o `Board` de sempre, com a dica normal de "jogue no quadrante".
  - **Painel de fim:** ao resolver, o título e "Próximo"; ao errar, a explicação,
    "Tentar de novo" e "Ver solução" (abre `ReplayScreen` com `solutionRecord`).
- **`src/puzzles/progress.ts`:** `localStorage` com a chave `ttt.puzzles.v1`.
- **Home:**
  - um card "Desafio do dia" acima das opções de modo, com nível, estado e sequência;
  - um modo "Puzzles" no seletor, com escolha de nível e "Treinar".
  - **Roteamento:** fica em `src/puzzles/use-puzzle-route.ts`, porque o `App` está no
    limite de linhas.

## 5. Matriz de tarefas (paralelas, sem colisão de arquivos)

### Trilha B — solver, pacote e diário (sem UI)

| Task | Arquivos exatos | Done Definition |
| :- | :--- | :--- |
| **B0** Contrato | `shared/src/contracts/puzzle.ts`, `contracts/index.ts` | typecheck verde |
| **B1** Solver | `shared/src/puzzles/solver.ts`, `tests/puzzles/solver.test.ts` | I1–I2 verdes |
| **B2** Partida do puzzle | `shared/src/puzzles/run.ts`, `tests/puzzles/run.test.ts` | I5–I6 verdes |
| **B3** Mineração e pacote | `shared/scripts/mine-puzzles.ts`, `shared/src/puzzles/{mine,pack,index}.ts`, `tests/puzzles/{pack,mine}.test.ts` | I3–I4 verdes; o pacote é regenerável pelo script |
| **B4** Diário | `shared/src/puzzles/daily.ts`, `tests/puzzles/daily.test.ts` | I7 verde |

### Trilha A — puzzles no cliente (só `packages/frontend`, depois do B0)

| Task | Arquivos exatos | Done Definition |
| :- | :--- | :--- |
| **A1** Tela | `src/puzzles/use-puzzle.ts`, `src/screens/PuzzleScreen.tsx`, `src/styles/puzzles.css`, `src/copy/pt-br.ts` (`COPY.puzzles`), `tests/screens/puzzle-screen.test.tsx` | I8–I9 verdes; tela legível a 375 px e no desktop, nos temas Claro e Escuro |
| **A2** Progresso | `src/puzzles/progress.ts`, `tests/puzzles/progress.test.ts` | I11 verde |
| **A3** Home e rota | `src/screens/HomeScreen.tsx`, `src/puzzles/use-puzzle-route.ts`, `App.tsx`, `tests/screens/home-puzzles.test.tsx` | I10 verde. O `App` fica com no máximo 300 linhas |

## 6. Done Definition global

- `npm run check` verde e build do frontend verde.
- O pacote é regenerado pelo script e o teste prova todos os puzzles.
- Auditoria visual (Claro e Escuro, 375 px e desktop) com crítica de quem odeia o
  gênero, registrada no §7.1.

## 7. Fora de escopo

- **Recompensa econômica do desafio** (ouro, baú): depende da SPEC de economia e de
  validação no servidor.
- **Liga, ranking e desafio compartilhado entre amigos.**
- **Pistas ("dica") e avaliação de dificuldade por Elo:** a dificuldade v1 é `k`.
- **Seed SHA-256 com LZ4 da base 01 §8.3** (ADR-012 §5).

## 7.1 Achados da auditoria visual

| # | Achado | Correção |
| :- | :--- | :--- |
| V1 | Com o 4º modo (Puzzles), "2 Jogadores" quebrava em duas linhas a 375 px e desalinhava o seletor. | O rótulo virou "A dois". |
| V2 | Treino mostrava "Treino · Difícil" no título e também a pílula "Difícil": informação repetida. | O título ficou "Treino"; o nível aparece só na pílula. |
| V3 | Depois de resolver, as pastilhas vazias "○○" pareciam erro ou falta de tentativas. | As pastilhas só aparecem durante o jogo. |
| V4 | Mineração: 9 dos 240 puzzles terminam com o oponente obrigado a travar o tabuleiro (desempate a favor do atacante). A linha tinha 2k−2 jogadas e o teste esperava 2k−1. | Caso legítimo: o contrato e o teste aceitam 2k−1 ou 2k−2 terminando em vitória do atacante. |

Medição:

- O pacote provado no CI roda em menos de 0,1 s.
- O bundle cresceu 57 kB (cerca de 14 kB com gzip) por causa do pacote e do solver.
- A mineração completa (240 partidas) leva cerca de 80 s em `npx tsx packages/shared/scripts/mine-puzzles.ts`.

Não verificado:

- o desempenho da validação do lance em celular fraco real (§8);
- o Desafio do dia na virada de data UTC com o app aberto. O card usa a data do
  momento da renderização; ao voltar para a Home o dia é recalculado.

## 8. Débitos e riscos

- **Teto de dificuldade em "Mestre":** `k` mede a profundidade, não a dificuldade
  percebida. Um "vence em 1" pode ser difícil de ver e um "vence em 4" pode ser
  óbvio. Quando houver dados de jogadores, a dificuldade passa a ser medida.
- **Desempenho no celular:** a validação do lance roda na thread principal. O teto
  medido é de cerca de 24 mil nós, e o orçamento de 200 mil nós limita o pior caso a
  dezenas de milissegundos. Se passar disso num aparelho fraco, vai para o Worker.
