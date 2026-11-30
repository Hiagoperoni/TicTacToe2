# SPEC-009 — Notação da partida (UTTT-FEN, PGN-UTTT) e replay compartilhável

Fonte: [`docs/prd/PRD.md`](../prd/PRD.md) §3 (persona Leo: "compartilhamento de
replays") e §4 (DAN) · [`base/01`](base/01-regras-uttt-matematica.md) §1.2 e §8 ·
[`base/08`](base/08-game-design-arquitetura.md) ("Cartão de Replay") ·
[TDD](../tdd/TDD.md) (`pgn_replay`) · **[ADR-011](../adr/ADR-011-notacao-uttt-fen-pgn-e-link-de-replay.md)**
(decisões de formato).

Status (30/11/2026): **Implementada.** A Trilha B (B0–B3) e a Trilha A (A1–A4) foram
validadas no mock e em `wrangler dev` + navegador real:

- replay local e online;
- link de replay aberto em outra aba;
- link inválido com aviso;
- recarga da página no meio da partida online preservando todo o histórico.

Papel no roadmap: abre o item "UTTT-FEN/replay DAN". É a base de três frentes:

- mineração de puzzles, que precisa de FEN;
- histórico ranqueado, que precisa de PGN;
- crescimento orgânico, que precisa do link de replay.

Não depende de conta externa nem de deploy.

## 0. Crítica do estado atual (jogador que odeia jogo da velha)

| # | Crítica | Severidade |
| :- | :--- | :--- |
| C1 | **A partida evapora.** No fim aparece o placar e acabou: não dá para entender *como* perdi. Num jogo em que um lance manda o oponente para outro quadrante, perder sem rever é perder sem aprender. | Crítica |
| C2 | **Nada para compartilhar.** A persona Leo quer mostrar a virada para o amigo, e o máximo que dá é um print do tabuleiro final. | Alta |
| C3 | **"Ver tabuleiro" mostra só a posição final**, sem a ordem dos lances nem o lance que decidiu. | Alta |
| C4 | **Recarregar no meio da partida online apaga o histórico.** O servidor não guarda as jogadas, só a posição. | Alta |
| C5 | **Não existe notação.** O campo `dan` do protocolo guarda só a linha (`A.a`) e não identifica a casa. Sem FEN/PGN, não há como importar posição, minerar puzzle nem salvar a partida ranqueada. | Média |
| C6 | **A base 01 §8 tem defeitos** (ver ADR-011): exemplo de FEN com 9 linhas por quadrante, tabela DAN com erro e campos sem função. Implementá-la ao pé da letra geraria um formato quebrado. | Média |

## 1. Rastreabilidade

| Requisito | Origem | Critério |
| :--- | :--- | :--- |
| R9.1 DAN completa `Cn.cn` em todo o texto que o jogador vê | PRD §4 · base 01 §1.2 | §3 I1 |
| R9.2 UTTT-FEN v1 estrita, com ida e volta sem perda | base 01 §8.1 · ADR-011 | §3 I2–I3 |
| R9.3 PGN-UTTT: escreve, lê e valida | base 01 §8.2 · TDD `pgn_replay` | §3 I4–I5 |
| R9.4 Replay navegável: início, voltar, avançar, fim, autoplay, lista de lances, teclado | C1, C3 | §3 I6–I8 |
| R9.5 "Rever partida" no resultado local e no online | C1 | §3 I9 |
| R9.6 Link de replay e PGN copiáveis, com Web Share quando houver | C2 · base 08 | §3 I10–I11 |
| R9.7 Histórico online autoritativo, que sobrevive ao recarregar | C4 · ADR-011 §5 | §3 I12 |
| R9.8 Zero-PII no link e no PGN (sem nome real, sala ou id) | base 07 | §3 I11 |

## 1.1 Pesquisa que fundamenta o desenho

- **PGN de xadrez:** cabeçalhos em pares chave-valor, lances numerados e resultado
  `1-0`/`0-1`/`1/2-1/2`/`*`. Usar a mesma gramática deixa o formato familiar e fácil
  de ler por ferramentas. A diferença é que os lados se chamam `X`/`O`, como no jogo,
  e não `White`/`Black`.
- **Redundância controlada:** no FEN de xadrez a vez e os contadores são campos
  verificáveis. Aqui o prefixo de quadrante e o `ply` se deduzem da grade, então o
  decodificador **confere** em vez de confiar. Uma string adulterada falha alto. Isso
  importa porque o PGN e o link chegam de fora.
- **Tamanho do link:** são no máximo 81 jogadas × 2 dígitos, ou 162 caracteres mais o
  prefixo. Fica bem abaixo do limite prático de URL (cerca de 2 000) e de mensagens de
  chat. Por isso não precisa de compressão (LZ4 fica para a seed de puzzle).

## 2. Contratos TypeScript

### 2.1 `packages/shared/src/notation/` (novo módulo puro, só depende de `domain`)

```ts
// dan.ts
export function toDan(move: Move): string;                 // {board:4, cell:4} ⇒ 'B2.b2'
export function parseDan(text: string): Move | null;       // inverso; null se inválido

// result.ts — Result tipado para entradas externas (nada de throw)
export type NotationErrorCode =
  | 'BAD_FORMAT' | 'BAD_GRID' | 'BAD_TARGET' | 'BAD_SIDE' | 'BAD_PIE' | 'BAD_PLY'
  | 'INCONSISTENT' | 'ILLEGAL_MOVE' | 'PIE_UNSUPPORTED' | 'RESULT_MISMATCH' | 'TOO_LONG';
export interface NotationError { readonly code: NotationErrorCode; readonly detail: string }
export type Parsed<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: NotationError };

// fen.ts
export const INITIAL_FEN: string;
export function toFen(state: GameState): string;
export function parseFen(text: string): Parsed<GameState>;

// pgn.ts
export function toPgn(record: MatchRecord): string;
export function parsePgn(text: string): Parsed<MatchRecord>;

// replay.ts
export interface ReplayFrame {
  readonly ply: number;                 // 0 = posição inicial
  readonly state: GameState;
  readonly move: Move | null;           // lance que levou a este quadro
  readonly dan: string | null;
  readonly player: Player | null;       // quem jogou o lance
  readonly capturedBoard: number | null;// quadrante fechado por este lance
}
export interface Replay {
  readonly frames: readonly ReplayFrame[];   // frames.length = moves.length + 1
  readonly ending: MatchEnding | null;
}
export function buildReplay(record: MatchRecord): Parsed<Replay>;
export function endingOf(state: GameState): MatchEnding | null; // fim pelas regras

// replay-link.ts
export const REPLAY_LINK_VERSION = '1';
export function toReplayHash(record: MatchRecord): string | null; // null se partir de FEN ≠ inicial
export function parseReplayHash(hash: string): Parsed<MatchRecord> | null; // null = hash sem replay
```

### 2.2 `packages/shared/src/contracts/match-record.ts` (novo, propriedade desta SPEC)

```ts
export type MatchTermination = 'line' | 'deadlock' | 'draw' | 'time' | 'resignation' | 'abandon';
export interface MatchEnding {
  readonly winner: Player | null;
  readonly termination: MatchTermination;
}
export type MatchKind = 'vs-ai' | 'local-2p' | 'online';
export interface MatchRecord {
  readonly startFen: string | null;      // null = posição inicial
  readonly moves: readonly Move[];
  readonly ending: MatchEnding | null;   // null = partida inacabada
  readonly meta: {
    readonly kind: MatchKind;
    readonly date: string | null;        // 'AAAA-MM-DD' (só o dia — Zero-PII)
    readonly timeControl: TimeControlId | null;
    readonly x: string;                  // rótulo genérico: 'Você', 'IA (Casual)', 'Bot', 'Oponente'
    readonly o: string;
  };
}
export const MatchTerminationSchema: z.ZodType<MatchTermination>;
export function endingFromOnline(result: OnlineResult): MatchEnding;  // WIN⇒line, TIMEOUT⇒time, RESIGNATION⇒resignation, WO⇒abandon
```

### 2.3 Revisões aditivas de contratos existentes

```ts
// game-session.ts (SPEC-003/005) — B0
interface GameSnapshot { …; readonly moves: readonly Move[] }   // lances desde o início

// server-protocol.ts (SPEC-004) — B2: campo OPCIONAL (cliente antigo ignora)
ROOM_STATE_SNAPSHOT { …; history?: number[] /* moveCode 0..80, máx 81 */ }

// online-session.ts (SPEC-004/008) — A4
interface OnlineSnapshot { …; readonly moves: readonly Move[] }  // lances confirmados pelo servidor
```

## 3. Invariantes (critérios de aceitação)

| # | Invariante | Teste |
| :- | :--- | :--- |
| I1 | `parseDan(toDan(m))` = `m` para as 81 casas. `toDan({board:0,cell:8})` = `'A1.c3'` e `toDan({board:6,cell:7})` = `'A3.b3'`. | `shared/tests/notation/dan.test.ts` |
| I2 | Em 200 partidas aleatórias semeadas, todo estado intermediário e final satisfaz `stateKey(parseFen(toFen(s)))` = `stateKey(s)`, com `moveCount`, `player`, `status` e `winner` iguais. `toFen(createInitialState())` = `INITIAL_FEN`. | `notation/fen.test.ts` |
| I3 | FEN adulterada dá erro tipado e nunca lança exceção: prefixo `[X]` sem linha, vez trocada, `ply` errado, alvo em quadrante fechado, `pie` ≠ `-`, linha com 4 casas, 8 quadrantes. | `fen.test.ts` |
| I4 | Em 200 partidas aleatórias, `parsePgn(toPgn(r))` reproduz `r`: lances, fim e meta. Isso vale para partidas com `startFen`, para as inacabadas (`*`) e para as encerradas por tempo, desistência ou W.O. | `notation/pgn.test.ts` |
| I5 | O parser aceita texto no estilo da base 01 §8.2: `White`/`Black`, `FREE_MOVE(...)` e `{comentário}`. Os lances do exemplo literal da base são ilegais (o 4º lance de X não vai ao quadrante C3); por isso o teste usa uma partida legal escrita nesse estilo. Com `SWAP`, dá `PIE_UNSUPPORTED`. Um `*` numa posição terminal não é contradição: o fim é completado pelas regras. Lance ilegal dá `ILLEGAL_MOVE`, indicando o número do lance. Resultado contraditório (fim por linha com `Result` errado, ou lance depois do fim) dá `RESULT_MISMATCH`/`ILLEGAL_MOVE`. | `pgn.test.ts` |
| I6 | `buildReplay` produz `frames.length = moves.length + 1`, com `frames[k].state` = `applyMoves(start, moves[0..k))` e `capturedBoard` certo. Para fim pelas regras, `ending` = `endingOf(final)`. | `notation/replay.test.ts` |
| I7 | O cursor fica sempre em `[0, último]`. O autoplay avança um quadro a cada `REPLAY_CONFIG.stepMs`, para sozinho no último e recomeça do início se o jogador der play no fim. Os timers são injetáveis. | `frontend/tests/replay/use-replay.test.ts` |
| I8 | Na tela de replay, `←`/`→`/`Home`/`End`/espaço navegam. A lista destaca o lance atual e clicar num lance pula para ele. O tabuleiro não aceita jogada. O cabeçalho diz "Lance k de n". | `frontend/tests/screens/replay-screen.test.tsx` |
| I9 | "Rever partida" aparece no resultado local e no online. Abre o replay já no último quadro, e "Voltar" retorna ao resultado. Online, com histórico incompleto (`moves.length ≠ moveCount`), o botão fica desabilitado com o motivo. | `replay-screen.test.tsx`, `online-screens.test.tsx` |
| I10 | `parseReplayHash(toReplayHash(r))` = `r` sem a meta. Abrir `#replay=…` com o app carregado ou já aberto (`hashchange`) mostra o replay. Link inválido mostra o aviso "Link de replay inválido" e volta à Home. | `replay-link.test.ts`, `frontend/tests/replay/replay-route.test.ts` |
| I11 | O hash do link tem só `[0-9.&=a-zXO]` e nenhum rótulo ou data. O PGN copiado usa rótulos genéricos e só o dia. | `replay-link.test.ts`, `share-replay.test.ts` |
| I12 | A sala grava cada jogada aceita (humano e bot). `ROOM_STATE_SNAPSHOT.history` tem os códigos em ordem e `history.length` = `state.moveCount`. Uma sala antiga sem o campo é tratada como `[]`. O cliente que retoma a partida remonta `moves` a partir de `history` e depois acrescenta cada `MOVE_ACCEPTED`. | `backend/tests/room-history.test.ts`, `frontend/tests/session/online-session.test.ts` |

## 4. Desenho

### 4.1 Notação (Trilha B)

- **`dan.ts`:** a coluna é `índice % 3` e a linha é `⌊índice/3⌋ + 1`. Isso vale para o
  macro (maiúsculas) e para o micro (minúsculas).
- **`fen.ts`:** a codificação monta linha por linha a partir das máscaras de bits. A
  decodificação faz, nesta ordem:
  1. tokeniza (5 campos);
  2. lê a grade em máscaras (9 × 3 linhas × 3 casas);
  3. chama `stateFromBoards` com `try`/`catch` (sobreposição e alvo inválido viram
     `BAD_TARGET`/`BAD_GRID`);
  4. confere o prefixo contra `microStatus`, a vez contra a paridade (`X − O ∈ {0,1}`)
     e o `ply` contra o número de peças.

  Sem regex gigante: um parser de campos pequeno, testável e sem retrocesso
  catastrófico. O tamanho máximo de entrada é fixado em `NOTATION_LIMITS.fenMax`.
- **`pgn.ts`:**
  - **Escrita:** cabeçalhos em ordem fixa, aspas e barras escapadas e linhas de lances
    quebradas em 80 colunas.
  - **Leitura:**
    1. limita o tamanho (`NOTATION_LIMITS.pgnMax`);
    2. separa cabeçalhos e corpo;
    3. remove `{comentários}`, números de lance e `FREE_MOVE(...)`;
    4. aplica cada lance com `isLegalMove`;
    5. reconcilia o resultado: se a posição final é terminal, `ending` vem das regras e
       precisa bater com `Result`; se não é, `Result` `*` dá `null`, e um resultado
       com `Termination` `time`/`resignation`/`abandon` vira esse fim.
- **`replay.ts`:** transforma `MatchRecord` em quadros. O fim pelas regras sobrepõe o
  `ending` declarado, e uma divergência dá `RESULT_MISMATCH`. Os quadros usam o estado
  imutável do domínio, sem cópia extra.
- **`replay-link.ts`:** o hash é `replay=1.<pares>` e, quando o fim não vem das regras,
  `&end=<X|O><t|r|a>`. Só registros a partir da posição inicial geram link.
- **Constantes:** ficam em `notation/config.ts` (`NOTATION_LIMITS`,
  `TERMINATION_CODES`), sem número mágico solto.

### 4.2 Histórico autoritativo na sala (Trilha B)

- **Sala:** `RoomSnapshot.history?: readonly number[]`. `playMove` acrescenta
  `moveCode(move)`. O bot passa pelo mesmo `playMove`, então nada muda no caminho
  dele.
- **Evento:** `snapshotEvent` inclui `history: s.history ?? []`.
- **Protocolo:** em `ServerEventSchema`, `history` é
  `z.array(z.number().int().min(0).max(80)).max(81).optional()`.
- **Custo:** no máximo 81 inteiros no estado do DO. A escrita já acontece a cada
  jogada, então não há escrita extra.

### 4.3 Cliente (Trilha A)

- **`src/replay/use-replay.ts`:** cursor (`index`, `playing`) com ações `first`,
  `prev`, `next`, `last`, `toggle` e `jump(k)`. O autoplay usa `Timers` injetável e
  `REPLAY_CONFIG.stepMs = 900`; ele para no fim e respeita `prefers-reduced-motion`
  (com movimento reduzido, não anima o traço, mas avança).
- **`src/screens/ReplayScreen.tsx`:**
  - cabeçalho com o título "Replay", o resultado em texto e "Lance k de n";
  - `Board` em modo somente leitura (`disabled`), com `lastMove` = lance do quadro;
  - `ui/move-list.tsx`: lista em pares numerados, em DAN, com rolagem até o lance
    atual;
  - barra de controles com ícones e `aria-label`;
  - ações "Copiar link" (ou "Compartilhar" quando existir Web Share), "Copiar PGN" e
    "Voltar".
- **`src/replay/match-record.ts`:** monta registros de três origens.
  - `recordFromLocal(snapshot, labels, today)`.
  - `recordFromOnline(snapshot, timeControl, opponent, today)`.
  - Os rótulos genéricos vêm de `COPY.replay.labels`.
- **`src/replay/share-replay.ts`:** `shareReplay(record, env)` e
  `copyPgn(record, env)`. Recebe `clipboard` e `share` injetáveis e devolve
  `'shared' | 'copied' | 'failed'`.
- **`src/replay/replay-route.ts` + `use-replay-route.ts`:** lê `#replay=` no
  carregamento e no `hashchange`. Limpa o hash ao sair (`history.replaceState`), para
  que o F5 não reabra o replay.
- **Entradas:**
  - `ResultModal` e `OnlineResultModal` recebem `onReplay` e
    `replayUnavailable?: string`.
  - O `App` ganha a tela `replay`. O roteamento fica em hook próprio, porque o `App`
    tem 281 linhas e o limite é 300.
- **`online-session.ts`:**
  - `moves` vem de `history` no `ROOM_STATE_SNAPSHOT`;
  - `MOVE_ACCEPTED` acrescenta ao fim quando `sequence` = `moves.length + 1`;
  - o rollback da jogada otimista não mexe em `moves`, que só guarda o que o servidor
    confirmou.

## 5. Matriz de tarefas (paralelas, sem colisão de arquivos)

### Trilha B — notação e histórico (sem UI)

| Task | Arquivos exatos | Done Definition |
| :- | :--- | :--- |
| **B0** Contratos | `shared/src/contracts/match-record.ts` (novo), `contracts/index.ts`, `contracts/game-session.ts` (+`moves`), `shared/src/session/local-session.ts` (preenche `moves`, inclusive no `undo`), `frontend/tests/ui/game-screen.test.tsx` (fixture, +1 campo — exceção sancionada: B0 entra antes da A) | typecheck verde. `local-session.test` cobre `moves` em jogo, `undo` e `reset`. `endingFromOnline` cobre os 4 motivos. |
| **B1** DAN + FEN | `shared/src/notation/{dan,fen,result,config,index}.ts`, `shared/tests/notation/{dan,fen}.test.ts` | I1–I3 verdes. `core-purity` cobre `notation/`. |
| **B2** PGN + replay + link | `shared/src/notation/{pgn,replay,replay-link}.ts`, `shared/tests/notation/{pgn,replay,replay-link}.test.ts` | I4–I6, I10 (parte pura) e I11 (hash) verdes. |
| **B3** Histórico na sala | `shared/src/contracts/server-protocol.ts` (+`history?`), `backend/src/room/{snapshot,play}.ts`, `backend/tests/room-history.test.ts` | I12 (servidor) verde, inclusive com o bot jogando. Uma sala sem o campo é aceita. |

### Trilha A — replay no cliente (só `packages/frontend`, depois do B0)

| Task | Arquivos exatos | Done Definition |
| :- | :--- | :--- |
| **A1** Cursor + tela | `src/replay/use-replay.ts`, `src/screens/ReplayScreen.tsx`, `src/ui/move-list.tsx`, `src/styles/replay.css`, `src/copy/pt-br.ts` (`COPY.replay`), testes `tests/replay/use-replay.test.ts`, `tests/screens/replay-screen.test.tsx` | I7–I8 verdes. Tela legível a 375 px e a 1280 px. |
| **A2** Entradas | `src/replay/match-record.ts`, `ResultModal.tsx`, `OnlineResultModal.tsx`, `src/online/OnlineFlow.tsx`, `src/replay/use-replay-route.ts`, `App.tsx` | I9 verde. `App` ≤ 300 linhas. |
| **A3** Compartilhar e abrir link | `src/replay/share-replay.ts`, `src/replay/replay-route.ts`, testes `tests/replay/{share-replay,replay-route}.test.ts` | I10–I11 verdes, com clipboard e share fake. |
| **A4** Histórico online | `src/session/online-session.ts`, `contracts/online-session.ts` (+`moves`), `src/mocks/mock-room.ts` (envia `history`), `tests/session/online-session.test.ts` | I12 (cliente) verde. O replay online abre depois de recarregar a página no mock e no `wrangler dev`. |

O A4 altera um contrato só aditivamente e só depois que o B3 publicou `history`. Por
isso fica na Trilha A, que é quem implementa `OnlineSnapshot`; foi o mesmo arranjo do
`lastMove` na SPEC-008.

## 6. Done Definition global

- `npm run check` verde (typecheck, testes e limite de 300 linhas) e build do frontend
  verde.
- Auditoria visual (Claro/Escuro, 375 px e desktop) com crítica de "quem odeia o
  gênero", registrada no §7.1.
- e2e em `wrangler dev`: jogar online, recarregar, terminar e rever. O replay mostra
  todos os lances. O link copiado, aberto em outra aba, reproduz a partida.

## 7. Fora de escopo

- O cartão animado em GIF/WebM (base 08), que exige codificação de vídeo no cliente.
  O link de replay já cobre o compartilhamento.
- Avaliação de lances (`!!`, `?`) por IA durante o replay. Vai junto com a mineração
  de puzzles, que reaproveita FEN e MCTS.
- Seed de puzzle diário (base 01 §8.3).
- Persistir partidas no aparelho e no servidor (Supabase), que depende das contas.
- Pie Rule (FEN v2).

## 7.1 Achados da auditoria visual e do e2e

Crítica de "quem odeia o gênero", feita em 375 px, desktop, Claro e Escuro, e
corrigida antes da entrega:

| # | Achado | Correção |
| :- | :--- | :--- |
| V1 | O tabuleiro do replay dizia "Jogue no quadrante…", uma ordem que não faz sentido em quem só assiste. | Novo `hintMode` no `Board`: no replay, a dica narra "Próximo lance no quadrante…" ou "Próximo lance: jogada livre". |
| V2 | No último quadro de uma partida encerrada por tempo, desistência ou W.O., a dica anunciava um próximo lance que não existe. | `hintMode='none'` no último quadro quando há fim. |
| V3 | O topo dizia "Lance 7" enquanto a lista destacava o lance 4: dois jeitos de contar. | Topo em **jogadas** ("Jogada 7 de 59"). A lista numera rodadas X+O, como o PGN. |
| V4 | Abrir outro link com o replay já aberto mantinha o cursor antigo. | A rota conta as aberturas e a tela remonta (`key`), voltando ao fim da partida nova. |
| V5 | Sem permissão de área de transferência, "Copiar" terminava num aviso sem saída. | O texto (link ou PGN) aparece selecionado num campo para copiar à mão. |
| V6 | A lista de lances não acompanhava o lance atual no desktop, e `scrollIntoView` podia rolar a página. | A lista rola só a si mesma e centraliza o lance atual. |
| V7 | O marcador ■ de quadrante fechado não tinha explicação. | Ganhou `title` e `aria-label` "fechou um quadrante". |
| V8 | Em partida local a dois, "Jogador X × Jogador O · Jogador O venceu…" quebrava linha à toa. | O rótulo virou só a marca (`X`/`O`). |
| E1 | Bônus do histórico autoritativo: depois da recarga, o último lance perdia o destaque, porque o snapshot não o trazia. | `lastMove` agora vem de `history`. |

Teste e2e em `wrangler dev`:

1. Partida rápida Rápido 3+3 contra o Bot.
2. Oito lances do humano.
3. Recarga da página: a partida voltou com o último lance destacado.
4. Desistência.
5. "Rever partida" mostrou "Jogada 17 de 17", com 17 jogadas no total e "Bot venceu —
   desistência".

Os testes de rota e de compartilhamento ficaram juntos em
`tests/replay/share-replay.test.ts`.

Não verificado:

- a Web Share API real (o navegador de teste não oferece);
- a área de transferência real, que o navegador de teste bloqueia; foi coberta pelo
  fallback e por portas fake.

## 8. Débitos e riscos

- **Campo `dan` do `MovePayload`:** continua no formato reservado `A.a` (SPEC-004),
  que o servidor valida. Mudá-lo quebraria o protocolo sem ganho, já que o servidor
  usa `cellIndex`. A notação para o jogador usa só `toDan`.
- **Links abertos em build antiga:** o prefixo de versão `1.` permite recusar com
  aviso, sem travar.
