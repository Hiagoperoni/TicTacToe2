# SPEC-008 — Partida online jogável: matchmaking, Ghost Bot identificado e convite por link

Fonte: [`docs/prd/PRD.md`](../prd/PRD.md) §3 (personas Alex e Leo), §5.2 ·
[`base/03`](base/03-multiplayer-serverless-matchmaking.md) §6.3–6.4 ·
[`base/05`](base/05-ux-mobile-gamefeel-ai-harness.md) (game feel mobile) ·
[SPEC-004](SPEC-004-multiplayer-serverless.md) (sala, protocolo e cliente prontos) ·
[ADR-009](../adr/ADR-009-runtime-multiplayer-durable-objects.md) ·
**[ADR-010](../adr/ADR-010-matchmaking-lobby-e-ghost-bot-transparente.md)** (decisões desta SPEC).

Status (30/11/2026): **Implementada.** Trilha B (B0–B4) e Trilha A (A1–A5)
validadas em `wrangler dev` + navegador real: pareamento entre duas abas, bot após a
espera da fila, convite por link, queda com W.O., retomada após recarregar a página e
desistência. Issue Linear: a criar.

Papel no roadmap: fecha o item "Tela de partida online + matchmaking/Ghost
Bot". Depois desta SPEC, o jogo online fica utilizável de ponta a ponta. Só
falta o deploy, que depende da conta gratuita do dono.

## 0. Crítica do estado atual (jogador que odeia jogo da velha)

| # | Crítica | Severidade |
| :- | :--- | :--- |
| C1 | **"Online" não existe para o jogador.** Há servidor e cliente, mas nenhum botão. | Crítica |
| C2 | **Sala vazia.** Se ninguém estiver na fila, o jogador espera para sempre. Sem fallback, a primeira impressão do modo online é um spinner eterno. | Crítica |
| C3 | **Sem relógio visível.** O servidor cobra tempo Fischer, mas a UI não mostra nada. Perder por tempo sem ver o relógio parece trapaça. | Crítica |
| C4 | **Queda silenciosa.** O cliente reconecta sozinho, mas sem aviso o jogador acha que o jogo travou. Também não vê que o oponente caiu nem quanto falta para vencer por W.O. | Alta |
| C5 | **Resultado mudo.** "Você perdeu" sem motivo (tempo? desistência? W.O.?) gera frustração. | Alta |
| C6 | **Desistir sem confirmação** é um toque acidental de distância de uma derrota. | Média |
| C7 | **Bot disfarçado de humano** (PRD §5.2) é desonesto e arriscado para as lojas (ADR-010 §4). | Média |
| C8 | **Convidar um amigo** exige trocar UUID na mão. | Média |

## 1. Rastreabilidade

| ID | Requisito | Origem |
| :--- | :--- | :--- |
| R8.1 | Fila por modo de tempo em `LobbyDO` (um por modo), pareamento FIFO atômico, `MATCH_FOUND` com `roomId` UUID v4 | PRD §5.2 · ADR-010 §1 · C1 |
| R8.2 | Fallback de Ghost Bot após `fallbackAfterMs` (15 s, configurável): sala criada com assento `bot` | PRD §5.2 · base03 §6.3 · C2 |
| R8.3 | Bot roda na sala pelo mesmo caminho de validação; reflexão gaussiana via alarme único; MCTS limitado por iterações (≤ 300, rollout `light`) | ADR-010 §2–3 · R4.10 |
| R8.4 | Oponente sempre identificado (`human`/`bot`) | ADR-010 §4 · C7 |
| R8.5 | Tela de partida online: tabuleiro existente, dois relógios interpolados, oponente, banners de conexão e de queda do oponente com contagem da graça | C3 · C4 |
| R8.6 | Resultado com motivo (`WIN`/`TIMEOUT`/`RESIGNATION`/`WO`/empate) e "Jogar de novo" | C5 |
| R8.7 | Desistir pede confirmação | C6 |
| R8.8 | Convite por link `#room=<uuid>&tc=<modo>` com Web Share API e fallback de copiar | PRD persona Leo · ADR-010 §5 · C8 |
| R8.9 | Servidor indisponível ⇒ mensagem clara e atalho para jogar contra a IA local | base05 · custo zero sem deploy |
| R8.10 | Custo zero: só plano Free (DO SQLite, ≤ 10 ms de CPU por invocação), nada de Supabase, nada pago | AGENTS · ADR-010 |

## 1.1 Pesquisa e medições que fundamentam o desenho

- **Limite Free:** 10 ms de CPU por invocação (Workers e DO herdam o mesmo).
  Fontes: [Durable Objects limits](https://developers.cloudflare.com/durable-objects/platform/limits/),
  [Workers limits](https://developers.cloudflare.com/workers/platform/limits/),
  [DO no plano Free (changelog 07/04/2025)](https://developers.cloudflare.com/changelog/2025-04-07-durable-objects-free-tier).
- **Custo do MCTS** (tabela no ADR-010): `light` 200 iterações p95 ≈ 3 ms;
  `heuristic` já passa de 10 ms com 200. O bot do servidor usa `light`.
- **Relógio congelado no runtime durante CPU:** `timeBudgetMs` não corta no
  Worker; a busca do bot passa `timeBudgetMs: 0` e confia só em `iterations`.

## 2. Contratos TypeScript

**Task 0 (pré-dispatch, Trilha B):** arquivos novos criados na aprovação;
depois disso são **read-only** para as duas trilhas (AGENTS.md).

### 2.1 `packages/shared/src/contracts/time-control.ts` (novo — catálogo único)

O catálogo vive hoje em `packages/backend/src/clock/fischer.ts`, e o frontend
não pode importar o backend. Ele **sobe para `shared`**; o `fischer.ts` passa a
reexportar (sem mudança de comportamento).

```ts
import { z } from 'zod';

/** Modos do PRD §4.1 (Bullet 60+1, Blitz 120+2, Rápido 180+3, Competitivo 300+5). */
export const TIME_CONTROLS = {
  bullet: { baseMs: 60_000, incrementMs: 1_000 },
  blitz: { baseMs: 120_000, incrementMs: 2_000 },
  rapid: { baseMs: 180_000, incrementMs: 3_000 },
  competitive: { baseMs: 300_000, incrementMs: 5_000 },
} as const;
export type TimeControlId = keyof typeof TIME_CONTROLS;
export const TimeControlIdSchema = z.enum(['bullet', 'blitz', 'rapid', 'competitive']);
export const DEFAULT_TIME_CONTROL: TimeControlId = 'blitz';
```

### 2.2 `packages/shared/src/contracts/lobby-protocol.ts` (novo)

O cliente não envia mensagens no lobby: conectar entra na fila, fechar sai.
Qualquer frame do cliente ⇒ `ERROR BAD_MESSAGE` + fechamento `1008`.

```ts
export const OpponentKindSchema = z.enum(['human', 'bot']);
export const LobbyServerEventSchema = z.discriminatedUnion('type', [
  /** Ao entrar: quanto falta para o fallback (o cliente conta localmente). */
  z.object({ type: z.literal('QUEUE_STATUS'), timeControl: TimeControlIdSchema, fallbackInMs: z.number().int().nonnegative() }),
  /** Seguido de fechamento 1000 pelo servidor. */
  z.object({ type: z.literal('MATCH_FOUND'), roomId: z.string().uuid(), timeControl: TimeControlIdSchema, opponent: OpponentKindSchema }),
  /** QUEUE_FULL | BAD_MESSAGE | BOT_UNAVAILABLE */
  z.object({ type: z.literal('ERROR'), code: z.string() }),
]);
export type OpponentKind = z.infer<typeof OpponentKindSchema>;
export type LobbyServerEvent = z.infer<typeof LobbyServerEventSchema>;
```

### 2.3 `online-session.ts` (revisão aditiva do contrato da SPEC-004)

Lacuna para a tela: o snapshot não diz qual foi a última jogada; sem isso, a
jogada do oponente aparece sem destaque. `MOVE_ACCEPTED` já traz o `move`.

```ts
export interface OnlineSnapshot {
  // ...campos atuais (SPEC-004 §4.2)...
  /** Última jogada confirmada (ou a otimista pendente); `null` no início. */
  readonly lastMove: Move | null;
}
```

### 2.4 Contrato do fluxo online no cliente (`packages/frontend`, interno à Trilha A)

```ts
export type OnlineEntry =
  | { readonly kind: 'quick'; readonly timeControl: TimeControlId }
  | { readonly kind: 'invite-host'; readonly timeControl: TimeControlId }
  | { readonly kind: 'invite-guest'; readonly roomId: string; readonly timeControl: TimeControlId };

export type OnlineFlowState =
  | { readonly phase: 'idle' }
  | { readonly phase: 'searching'; readonly timeControl: TimeControlId; readonly startedAt: number; readonly fallbackAt: number | null }
  | { readonly phase: 'inviting'; readonly roomId: string; readonly timeControl: TimeControlId; readonly link: string }
  | { readonly phase: 'playing'; readonly roomId: string; readonly timeControl: TimeControlId; readonly opponent: OpponentKind }
  | { readonly phase: 'failed'; readonly reason: 'UNREACHABLE' | 'QUEUE_FULL' | 'ROOM_FULL' | 'BOT_UNAVAILABLE' | 'BAD_INVITE' };

/** Porta do lobby (WebSocket real ou mock). */
export interface LobbyClient {
  readonly start: () => void;
  readonly cancel: () => void;
  readonly onEvent: (fn: (e: LobbyServerEvent) => void) => () => void;
  readonly onFailure: (fn: (reason: 'UNREACHABLE' | 'QUEUE_FULL' | 'BOT_UNAVAILABLE') => void) => () => void;
}
```

### 2.5 Portas internas do backend (não vão para `shared`)

```ts
/** packages/backend/src/bot/brain.ts — MCTS da casa com teto de iterações. */
export type BotBrain = (state: GameState, seed: number) => Move;

/** packages/backend/src/lobby/pairing.ts — FIFO hoje; ΔMMR na SPEC de rating. */
export interface Ticket { readonly conn: ConnectionId; readonly joinedAt: number }
export type CanPair = (a: Ticket, b: Ticket, now: number) => boolean;

/** Pedido interno lobby ⇒ sala (POST em GHOST_PATH; o Worker público nunca encaminha POST). */
export interface GhostRoomRequest { readonly roomId: string; readonly timeControl: TimeControlId; readonly seed: number }
```

## 3. Invariantes (critérios de aceitação)

1. **Pareamento atômico:** dois `MATCH_FOUND` com o mesmo `roomId` só para os
   dois tickets pareados; nunca um ticket em duas salas; ticket que fechou antes
   do pareamento não é pareado.
2. **Fallback no prazo:** ticket sozinho há `fallbackAfterMs` recebe
   `MATCH_FOUND opponent:'bot'` no alarme (único) do lobby; se a criação da
   sala falhar ⇒ `ERROR BOT_UNAVAILABLE` + `1011`.
3. **Bot sem privilégio:** a jogada do bot passa por `isLegalMove`/`applyMove`,
   gasta relógio e incrementa `seq` como a humana; o cliente não distingue o
   caminho, só o rótulo.
4. **Bot nunca perde por tempo de reflexão:** `thinkMs ≤ min(maxThinkMs,
   restante × maxClockFraction)`; o alarme do bot vem antes da bandeira.
5. **Bot pausa com a graça:** humano desconectado ⇒ `botMoveAt = null`;
   retomada ⇒ reagenda; o bot nunca vence enquanto pensa sozinho.
6. **CPU dentro do Free:** `GHOST_BOT_CONFIG.iterations ≤ GHOST_BOT_ITERATION_CAP
   (300)` e `rollout: 'light'` (teste de configuração); bench documentado.
7. **Determinismo:** semente da sala (vinda do lobby) + `seq` ⇒ mesma jogada e
   mesmo tempo de reflexão (PRNG da casa).
8. **Honestidade:** `opponent` sempre presente no `MATCH_FOUND` e exibido na tela.
9. **Rota interna fechada:** `POST` externo em qualquer caminho ⇒ 405/404 no
   Worker; `GHOST_PATH` em sala já existente ⇒ 409.
10. **Núcleo puro:** `lobby/pairing.ts`, `lobby/reducer.ts`, `bot/think.ts`
    sem runtime (mesma regra do R4.9).
11. **UI sem servidor:** com `VITE_ONLINE_TRANSPORT=mock`, todo o fluxo
    (fila ⇒ bot ⇒ partida ⇒ resultado; convite) roda com `MockLobby` + `MockRoom`.

## 4. Desenho

### 4.1 Lobby (`LobbyDO`)

- Rota: `GET /lobby?tc=<modo>` com `Upgrade: websocket`, mesmo pipeline do
  Worker (405/426/403/429); `tc` inválido ⇒ 400; ausente ⇒
  `DEFAULT_TIME_CONTROL`. Encaminha a `LOBBY.idFromName('lobby:' + tc)`.
- Estado: os próprios sockets hibernáveis com `serializeAttachment({ conn,
  joinedAt })`; nada de storage além do modo de tempo (`meta`).
- Entrada: envia `QUEUE_STATUS`; percorre os tickets em espera por ordem de
  chegada e pareia com o primeiro `canPair` ⇒ `MATCH_FOUND opponent:'human'` +
  `close 1000` nos dois. Senão, agenda alarme em `min(joinedAt) + fallbackAfterMs`.
- Alarme: tickets vencidos ⇒ `roomId = randomUUID()`, `seed` aleatório,
  `ROOM.get(idFromName(roomId)).fetch(GHOST_PATH, POST GhostRoomRequest)`;
  sucesso ⇒ `MATCH_FOUND opponent:'bot'`; reagenda o próximo prazo.
- Limite: `maxWaiting` (config, 1000) ⇒ `ERROR QUEUE_FULL` + `1013`.
- Núcleo puro `lobby/reducer.ts`: `(tickets, input, now) ⇒ (tickets', efeitos[])`
  com efeitos `send`/`close`/`schedule`/`spawn-bot-room`; o adaptador executa.

### 4.2 Ghost Bot na sala

- `Seat` ganha `kind: 'human' | 'bot'` (ausente ⇒ `human`). `RoomSnapshot`
  ganha `bot: { index: 0 | 1; seed: number } | null` e `botMoveAt: number | null`.
- `GHOST_PATH` (`POST /__internal/ghost-room`): só aceito em sala sem `meta`;
  grava `meta`, cria a sala com o assento do bot (`ready: true`, `connectionId:
  null`, lado sorteado pelo PRNG da semente) e espera o humano. Se o humano não
  entrar em `ROOM_TIMINGS.readyCheckMs`, a sala expira como hoje (purge).
- Sempre que a vez for do bot em `IN_PROGRESS`: `botMoveAt = now + thinkMs`.
  `nextAlarm` inclui `botMoveAt`. No alarme, o reducer emite o efeito interno
  `bot-think`; o engine chama a porta `BotBrain(state, seed + seq)` e reinjeta a
  jogada como input `bot-move`, que segue o caminho da jogada humana (`play.ts`).
- `bot/think.ts` (puro): `thinkMs = clamp(N(μ, σ) + latência, minThinkMs, teto)`,
  com `μ` entre `meanMs.min` e `meanMs.max` conforme a complexidade
  (`legalMoves(state).length / 81`, jogada livre pesa mais) e `teto` do invariante 4.
- `bot/config.ts`: todos os números são dados.

```ts
export const GHOST_BOT_ITERATION_CAP = 300;
export const GHOST_BOT_CONFIG = {
  iterations: 200, rollout: 'light', exploration: 1.414, temperature: 0.6,
  meanMs: { min: 1_500, max: 4_000 }, sdMs: 800, latencyMs: { min: 40, max: 160 },
  minThinkMs: 500, maxThinkMs: 8_000, maxClockFraction: 0.1,
} as const;
```

### 4.3 Cliente: fluxo e telas

- **Home:** nova seção "Online", com seletor de modo de tempo (do catálogo
  `TIME_CONTROLS`, rótulos em `copy/pt-br.ts`), **Partida rápida** e **Convidar
  amigo**. Abrir o app com `#room=` válido entra direto como convidado.
- **`OnlineLobbyScreen`:** procurando, com tempo decorrido, aviso "Se ninguém
  aparecer em Ns, você joga contra o Bot" e **Cancelar**. No convite, mostra o
  link, **Compartilhar** (`navigator.share` se existir, senão copiar) e
  "Aguardando seu amigo…" (a sala fica em `WAITING_PLAYERS`).
- **`OnlineGameScreen`:** reutiliza `ui/board.tsx` (desabilitado fora da vez e
  com jogada pendente), destaque de `lastMove` e o placar de quadrantes. Mostra:
  - dois `PlayerClock` interpolados por `liveClocks(snapshot, now)` (puro), com
    alerta abaixo de 10 s;
  - rótulos "Você" e "Humano" ou "Bot";
  - banner de conexão (`reconnecting`) e banner "Oponente caiu — vitória por
    W.O. em Ns";
  - **Desistir**, que pede confirmação.

  `READY` é enviado automaticamente ao entrar em `READY_CHECK`: a tela já é a
  confirmação de presença.
- **`OnlineResultModal`:** vitória, derrota ou empate com motivo em texto
  (`COPY.online.reason[...]`), **Jogar de novo** (mesma entrada: fila ou novo
  convite) e **Menu**. Som, háptico e FX reutilizam os ganchos da partida local.
- **Falhas:** `UNREACHABLE` mostra "Servidor online indisponível agora" com o
  botão **Jogar contra a IA**, que leva ao modo local já existente.
- **Transporte:** `VITE_ROOM_SERVER_URL` (já existe) e `VITE_ONLINE_TRANSPORT
  = 'ws' | 'mock'` (padrão `ws`), resolvidos em `net/config.ts`. Nada fixo no
  código.
- **`App.tsx` está com 293 linhas** (limite de 300). A task A4 extrai as
  estatísticas locais para `session/use-local-stats.ts` antes de plugar o
  fluxo online, que fica inteiro em `online/OnlineFlow.tsx`.

## 5. Matriz de tarefas (paralelas, sem colisão de arquivos)

### Trilha B — lobby, bot e Worker (sem UI)

| # | Arquivos exatos | Depende de | Done Definition |
| :--- | :--- | :--- | :--- |
| B0 | **Task 0:** `packages/shared/src/contracts/{time-control,lobby-protocol,move-payload}.ts` · `contracts/index.ts` · `packages/backend/src/clock/fischer.ts` (reexporta o catálogo) · `packages/shared/tests/contracts/lobby-protocol.test.ts` | — | eventos válidos passam e malformados falham no Zod; suíte do backend verde sem mudança de comportamento |
| B1 | `packages/backend/src/bot/{config,think,brain}.ts` · `packages/backend/tests/bot.test.ts` · `packages/backend/scripts/bench-bot.ts` (o bench fica no backend: `shared` não importa o backend) | B0 | `thinkMs` respeita os limites do invariante 4 em 10⁴ amostras; mesma semente ⇒ mesmo tempo e mesma jogada; teste de config (inv. 6); bench imprime p95 do bot |
| B2 | `packages/backend/src/room/{snapshot,reducer,play}.ts` (assento `bot`, `botMoveAt`, input `bot-move`, efeito `bot-think`) · `packages/backend/src/room/engine.ts` (porta `BotBrain`) · `packages/backend/tests/room-bot.test.ts` | B1 | via adaptador em memória: humano × bot completa a partida; bot pausa na graça e retoma; nunca perde por tempo de reflexão; snapshot antigo sem `kind` carrega como humano |
| B3 | `packages/backend/src/lobby/{pairing,reducer}.ts` · `packages/backend/tests/lobby.test.ts` | B0 | inv. 1 e 2 com relógio injetado: pareamento FIFO, ticket fechado não pareia, fallback no prazo, `QUEUE_FULL` |
| B4 | `packages/backend/src/adapters/lobby-durable-object.ts` (`LobbyDO`) · `packages/backend/src/adapters/durable-object.ts` (`GHOST_PATH`, 409) · `packages/backend/src/http/route.ts` (`/lobby`) · `packages/backend/src/worker.ts` · `packages/backend/src/index.ts` · `packages/backend/src/runtime/cf.ts` (`LOBBY`) · `packages/backend/wrangler.toml` (binding `LOBBY`, migração `v2`) · `packages/backend/tests/{lobby-durable-object,worker,route}.test.ts` | B2, B3 | com state fake: dois sockets pareados recebem o mesmo `roomId`; fallback cria sala com bot; `POST` externo ⇒ 405; `GHOST_PATH` repetido ⇒ 409; `npm run build -w @ttt/backend` limpo; smoke em `wrangler dev`: 2 clientes pareiam e 1 cliente sozinho joga contra o bot até o `GAME_OVER` |

### Trilha A — fluxo e telas online (só `packages/frontend`)

| # | Arquivos exatos | Depende de | Done Definition |
| :--- | :--- | :--- | :--- |
| A1 | `packages/frontend/src/net/{lobby-client,room-link}.ts` · `packages/frontend/src/net/config.ts` (`onlineTransport`, `lobbyUrl`) · `packages/frontend/tests/net/{lobby-client,room-link}.test.ts` | B0 | `MATCH_FOUND` chega validado; frame inválido é descartado; fechamento anormal antes do match ⇒ `UNREACHABLE`; `cancel` fecha sem falha; link montado e lido de ida e volta, e link malformado ⇒ `null` |
| A2 | `packages/frontend/src/mocks/mock-lobby.ts` (pareia com atraso configurável ou devolve bot após o prazo) · `packages/shared/src/contracts/online-session.ts` + `packages/frontend/src/session/online-session.ts` (`lastMove`, movido do B0 para a A2: o campo novo quebra o typecheck do frontend se entrar sem a implementação) · `packages/frontend/tests/mocks/mock-lobby.test.ts` · `packages/frontend/tests/session/online-session.test.ts` | B0 | todo evento do mock passa no `LobbyServerEventSchema`; `lastMove` acompanha a otimista, o rollback e a jogada do oponente |
| A3 | `packages/frontend/src/session/{online-flow,use-online-session}.ts` (máquina da §2.4, `useSyncExternalStore`) · `packages/frontend/src/ui/{clock-display.ts,player-clock.tsx}` · `packages/frontend/tests/session/online-flow.test.ts` · `packages/frontend/tests/ui/clock-display.test.ts` | A1, A2 | transições: quick ⇒ searching ⇒ playing(bot/humano) ⇒ resultado ⇒ jogar de novo; invite-host e invite-guest; falhas da §2.4; `liveClocks` só desconta o relógio ativo, nunca fica negativo e congela em `FINISHED` ou na graça |
| A4 | `packages/frontend/src/session/use-local-stats.ts` (extraído do App) · `packages/frontend/src/online/OnlineFlow.tsx` · `packages/frontend/src/screens/{OnlineLobbyScreen,OnlineGameScreen,OnlineResultModal}.tsx` · `packages/frontend/src/screens/HomeScreen.tsx` (seção Online) · `packages/frontend/src/App.tsx` · `packages/frontend/src/copy/pt-br.ts` · `packages/frontend/src/styles/online.css` · `packages/frontend/tests/screens/online-*.test.tsx` | A3 | testes de tela com mocks: relógio visível, oponente rotulado ("Bot"/"Humano"), confirmação de desistência, motivo no resultado, `UNREACHABLE` com atalho para a IA; `App.tsx` ≤ 300 linhas; auditoria visual (mobile 375×812 e desktop, Claro e Escuro) com `VITE_ONLINE_TRANSPORT=mock` e crítica registrada |
| A5 | — (validação) | A4, B4 | e2e local: frontend `ws` contra `wrangler dev`, com duas abas pareando e jogando, uma aba sozinha caindo no bot e o convite por link entre duas abas |

Trilhas não colidem: B edita `packages/backend` e, só no B0, os contratos de
`shared`; A edita apenas `packages/frontend`. Dentro de cada trilha, as tasks
são sequenciais nos arquivos listados (sem dois donos por arquivo).

## 6. Done Definition global

- `npm run check` verde (typecheck, testes e limite de 300 linhas).
- Nenhum `any`/`@ts-ignore`/`TODO`; números em config; zero PII.
- Custo zero: nada além de `wrangler dev` e `--dry-run`; deploy real só com a
  conta Free do dono (fora desta SPEC).
- Crítica visual pós-implementação registrada e corrigida (padrão das SPEC-005/007).

## 7. Fora de escopo

Contas, Glicko-2, janela ΔMMR e leaderboards (SPEC de rating + Supabase);
anti-abuso de pareamento (base03 §7.1); lobbies por região (`locationHint`);
bot mais forte que o teto do Free (busca fatiada em alarmes ou Workers Paid);
revanche na mesma sala; espectadores; Discord Activity; Pie Rule.

## 7.1 Achados da auditoria visual e do e2e (A4/A5) e correções

| # | Crítica (jogador que odeia o gênero) | Correção |
| :- | :--- | :--- |
| V1 | Ritmos quebram linha de forma desigual em 375 px ("Rápido 3+3" em duas linhas) | nome e ritmo empilhados em todos (`segmented__item--stacked`) |
| V2 | "Sua vez" sem a marca; depois do fim ainda diz "Sua vez" | marca da vez no banner; "Partida encerrada" no fim |
| V3 | No mock, o relógio "voltava no tempo" e o Bot respondia na hora | `MockRoom` com Fischer real (`now`, `clockFromUrl`) e reflexão (`opponentDelayMs`) |
| V4 | Barras de relógio mais largas que o tabuleiro no desktop | largura máxima de 520 px |
| E1 | Na pausa da graça, o banner dizia "Sua vez" com o tabuleiro travado | "Partida pausada" |
| E2 | Recarregar a página no meio da partida perdia o jogo (o token ficava guardado sem uso) | `online/active-room.ts`: a aba guarda a partida e a retoma no carregamento se o token ainda existir |
| E3 | Abrir o link de convite com o app já aberto não fazia nada (só o hash muda) | escuta `hashchange` |

Modo mock para auditoria sem servidor: `npm run dev:mock -w @ttt/frontend`
(`.env.mock` liga `VITE_ONLINE_TRANSPORT=mock`).

## 8. Débitos e riscos

- **CPU do bot só se confirma em produção.** Em Node (`scripts/bench-bot.ts`, 534
  jogadas): p50 1,6 ms · p95 2,7 ms · p99 3,7 ms (máx. 17 ms na 1ª chamada, JIT
  frio). O `wrangler dev` só mede tempo de parede por alarme (4–149 ms, somando
  storage, chamada à sala e JIT), não CPU. Depois do deploy, conferir a CPU no
  painel da Cloudflare; se o p95 passar de 8 ms, baixar `iterations` (é config).
- **Close 1000 e o cliente Node 22:** o `WebSocket` nativo do Node 22 não dispara
  `close` quando o servidor fecha com 1000 (Chromium dispara; verificado no
  `wrangler dev`). O cliente do lobby (A1) deve fechar sozinho ao receber
  `MATCH_FOUND`, sem depender do close do servidor.
- **Lobby global por modo:** a fila espera no PoP do DO. A sala humana nasce
  perto do primeiro jogador a conectar, mas a sala com bot nasce perto do
  **lobby**, porque é ele quem a cria. Um jogador distante do lobby paga a
  latência no relógio contra o bot. Mitigação futura: o lobby repassa um
  `locationHint` derivado de `request.cf.continent`. Será reavaliado com
  tráfego real (ADR-009 §Consequências).
- **Divergência do PRD §5.2** (bot identificado): pendente de aceite do dono
  (ADR-010 §4).
