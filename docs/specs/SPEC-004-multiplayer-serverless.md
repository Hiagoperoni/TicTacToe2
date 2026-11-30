# SPEC-004 — Multiplayer autoritativo serverless (sala, protocolo e resiliência)

Fonte: [`base/03-multiplayer-serverless-matchmaking.md`](base/03-multiplayer-serverless-matchmaking.md) §2–5,
[`docs/prd/PRD.md`](../prd/PRD.md) §5.1, §7.2,
[`docs/tdd/TDD.md`](../tdd/TDD.md) §4 (v1.1.0),
[ADR-005](../adr/ADR-005-estrutura-monorepo-packages.md),
[ADR-009](../adr/ADR-009-runtime-multiplayer-durable-objects.md) (runtime: Durable Objects + núcleo puro).

Status (30/11/2026): **Trilha B completa (B1–B7)**: núcleo puro, adaptador em memória, adaptador Durable Object e Worker, validados em `wrangler dev` local (partida, queda/retomada, rejeição, desistência). **Trilha A completa (A1–A3)**: `RoomClient`, `MockRoom` e `OnlineSession`, validados também contra o `wrangler dev` (2 sessões reais jogam com otimismo confirmado). Tela de partida online e matchmaking: [SPEC-008](SPEC-008-partida-online-e-matchmaking.md).

Papel no roadmap: **Passo 2** — Trilha B (Engine/Infra) dominante; a Trilha A
entrega o cliente WebSocket e a integração com a UI existente. Issue Linear:
**TIC-10**.

## 0. Rastreabilidade (requisito → origem)

| ID | Requisito | Origem |
| :--- | :--- | :--- |
| R4.1 | Sala = actor isolado na borda, roteado por `idFromName(match_id)` (UUID v4) | PRD §5.1 · base03 §2.1 |
| R4.2 | FSM da sala com fases rígidas (requisição fora de fase é descartada) | TDD §4.1 · base03 §4.1 |
| R4.3 | Protocolo WebSocket JSON validado por Zod + `seq` por canal | TDD §4.2 · base03 §3 |
| R4.4 | Session resumption: `resume_token` HMAC-SHA256, janela de graça de 30 s (Alarms) | PRD §5.1 · base03 §4.2 |
| R4.5 | Relógio Fischer autoritativo + compensação `L_oneway = RTT/2` + drift 200 ms | PRD §7.2 · TDD §4.3 · base03 §5 |
| R4.6 | Frame ≤ 16 KB (`1009`), 10 msgs/s por conexão (`1008`), 5 conn/s por IP (`429`) | PRD §7.2 |
| R4.7 | Autoridade total do servidor: validação com o domínio compartilhado; `MOVE_REJECTED` ⇒ rollback no cliente | base03 §3.2 · AGENTS.md |
| R4.8 | Zero-PII: ids opacos + HMAC; estado da partida só no storage volátil do DO (snapshot para hibernação), apagado em `FINISHED`; nada em Supabase | PRD §8.1 · base03 §8 · ADR-009 |
| R4.9 | Núcleo da sala puro (sem Cloudflare/Node): `(snapshot, evento, agora) ⇒ (snapshot', efeitos[])`; runtime só via portas | ADR-009 §2–3 |
| R4.10 | Hibernação: `acceptWebSocket`/`serializeAttachment`; **todos** os timeouts por um único alarme (o mais próximo); nunca `setTimeout` | PRD §5.1 · ADR-009 §4 |

## 1. Contrato TypeScript (fronteira client ↔ servidor)

**Task 0 (pré-dispatch):** os arquivos novos abaixo são criados junto com a
aprovação desta SPEC e ficam **read-only** para as duas trilhas depois do
dispatch (AGENTS.md). `zod` entra como dependência na Task B1.

### 1.1 `packages/shared/src/contracts/server-protocol.ts`

Esquemas de `TDD §4.2` + eventos de `base03 §3`:

```ts
import { z } from 'zod';
import { GameStatePayloadSchema } from './game-state';

/** MovePayloadSchema — TDD §4.2, literal. */
export const MovePayloadSchema = z.object({
  cellIndex: z.number().int().min(0).max(80),
  macroIndex: z.number().int().min(0).max(8),
  microIndex: z.number().int().min(0).max(8),
  dan: z.string().regex(/^[A-C]\.[a-c]$/),
  pieSwap: z.boolean().default(false),
}).strict();

export const RoomStatusSchema = z.enum([
  'WAITING_PLAYERS', 'READY_CHECK', 'IN_PROGRESS',
  'DISCONNECTED_GRACE_PERIOD', 'FINISHED',
]);

export const ClientEventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('JOIN_ROOM'), roomId: z.string().uuid(), token: z.string() }),
  z.object({ type: z.literal('READY') }),
  z.object({ type: z.literal('SUBMIT_MOVE'), sequence: z.number().int().positive(), payload: MovePayloadSchema, clientTime: z.number() }),
  z.object({ type: z.literal('PING_SYNC'), clientTime: z.number() }),
  z.object({ type: z.literal('SURRENDER') }),
]);

export const ServerEventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('ROOM_STATE_SNAPSHOT'), roomId: z.string().uuid(), state: GameStatePayloadSchema, turn: z.union([z.literal(1), z.literal(2)]), clocks: z.object({ p1: z.number(), p2: z.number() }), sequence: z.number().int().nonnegative(), status: RoomStatusSchema }),
  z.object({ type: z.literal('MOVE_ACCEPTED'), move: MovePayloadSchema, state: GameStatePayloadSchema, turn: z.union([z.literal(1), z.literal(2)]), clocks: z.object({ p1: z.number(), p2: z.number() }), sequence: z.number().int().positive() }),
  z.object({ type: z.literal('MOVE_REJECTED'), reason: z.string(), state: GameStatePayloadSchema }),
  z.object({ type: z.literal('CLOCK_UPDATE'), p1: z.number(), p2: z.number(), active: z.union([z.literal(1), z.literal(2)]) }),
  z.object({ type: z.literal('GAME_OVER'), winner: z.union([z.literal(1), z.literal(2)]).nullable(), reason: z.enum(['WIN', 'TIMEOUT', 'RESIGNATION', 'WO']) }),
  z.object({ type: z.literal('OPPONENT_STATUS'), status: z.enum(['DISCONNECTED', 'RECONNECTED']), graceMs: z.number().nonnegative() }),
  z.object({ type: z.literal('PONG_SYNC'), serverTime: z.number() }),
  z.object({ type: z.literal('ERROR'), code: z.string() }),
]);

export type ClientEvent = z.infer<typeof ClientEventSchema>;
export type ServerEvent = z.infer<typeof ServerEventSchema>;
```

`MovePayloadSchema` é o de `TDD §4.2` sem alteração (`cellIndex` 0..80,
`macroIndex`/`microIndex` 0..8, `dan` regex `^[A-C]\.[a-c]$`, `pieSwap`
default `false` — `dan`/`pieSwap` são reservados para replay/Pie Rule e
validados, porém ignorados pelo servidor nesta spec). O servidor rejeita
payload em que `cellIndex !== macroIndex * 9 + microIndex`.

### 1.2 `packages/shared/src/contracts/game-state.ts`

Serialização do domínio para a rede (o `GameState` tem `Uint16Array`, não
serializável em JSON):

```ts
export const GameStatePayloadSchema = z.object({
  x: z.array(z.number().int().min(0)).max(9),
  o: z.array(z.number().int().min(0)).max(9),
  activeBoard: z.number().int().min(0).max(8).nullable(),
  player: z.union([z.literal(1), z.literal(2)]),
  moveCount: z.number().int().min(0),
}).strict();

export type GameStatePayload = z.infer<typeof GameStatePayloadSchema>;
export function encodeGameState(state: GameState): GameStatePayload;
export function decodeGameState(payload: GameStatePayload): GameState; // stateFromBoards + validações
```

### 1.3 `packages/shared/src/contracts/online-session.ts`

```ts
export interface OnlineSnapshot {
  readonly state: GameState;
  readonly status: RoomStatus;
  readonly myPlayer: Player;
  readonly turn: Player;
  readonly clocks: { readonly p1: number; readonly p2: number }; // ms autoritativos
  readonly opponentConnected: boolean;
  readonly pending: 'idle' | 'awaiting-server'; // optimistic UI
}

export interface OnlineSession {
  readonly subscribe: (listener: () => void) => () => void;
  readonly getSnapshot: () => OnlineSnapshot;
  readonly submit: (move: Move) => void; // otimista; MOVE_REJECTED ⇒ rollback
  readonly surrender: () => void;
}
```

### 1.4 `resume_token` (formato — implementação em `packages/backend`)

`Base64URL(match_id ‖ player_id ‖ expires_at ‖ HMAC-SHA256(secret, data))`
(base03 §4.2). `secret` vem de variável de ambiente; `player_id` é opaco
(Zero-PII). Verificação: assinatura válida + `match_id`/`player_id` batem +
`expires_at` no futuro.

### 1.4.1 Emissão do `resume_token` (revisão 30/11/2026)

Lacuna encontrada na revisão: nenhum `ServerEvent` entregava o token nem dizia ao
cliente qual lado ele é. Adição **retrocompatível** em `server-protocol.ts`:

```ts
z.object({ type: z.literal('SESSION_ISSUED'), player: z.union([z.literal(1), z.literal(2)]), resumeToken: z.string().min(1) })
```

Enviado só ao dono (nunca em broadcast) ao entrar em `IN_PROGRESS` e a cada
retomada. Formato concreto: `base64url(JSON{m,p,e}) + "." + base64url(HMAC-SHA256)`.
`JOIN_ROOM` com `token: ""` = primeira entrada (o servidor gera um `player_id` opaco).

### 1.5 Portas do runtime (`packages/backend/src/ports.ts` — ADR-009)

Contratos **internos** do backend (não ficam em `shared`, pois o frontend não os usa):

```ts
import type { ServerEvent } from '@ttt/shared/contracts';

/** Identificador opaco do socket (Zero-PII). */
export type ConnectionId = string;

/** Efeitos que o núcleo devolve; os adaptadores executam. */
export type RoomEffect =
  | { readonly kind: 'send'; readonly to: ConnectionId; readonly event: ServerEvent }
  | { readonly kind: 'broadcast'; readonly event: ServerEvent }
  | { readonly kind: 'close'; readonly to: ConnectionId; readonly code: 1008 | 1009 | 1000 }
  | { readonly kind: 'schedule'; readonly at: number | null } // null cancela o alarme
  | { readonly kind: 'purge' }; // FINISHED: apagar storage (R4.8)

export interface RoomTransport {
  send(to: ConnectionId, event: ServerEvent): void;
  broadcast(event: ServerEvent): void;
  close(to: ConnectionId, code: number): void;
}

export interface RoomScheduler {
  /** Um único alarme pendente por sala (semântica de Alarms do DO). */
  setAlarm(at: number | null): Promise<void>;
}

export interface RoomStore<TSnapshot> {
  load(): Promise<TSnapshot | null>;
  save(snapshot: TSnapshot): Promise<void>;
  purge(): Promise<void>;
}

/** Relógio injetado (determinismo em teste). */
export type Now = () => number;
```

O snapshot da sala (`RoomSnapshot`, em `room/room.ts`) é JSON puro: `GameStatePayload`,
status da FSM, relógios, `seq`, ids opacos dos jogadores e prazos (`deadlines`) dos timeouts.

## 2. Invariantes (critérios de aceitação)

1. **Autoridade total**: o servidor valida toda jogada com
   `isLegalMove`/`applyMove` de `@ttt/shared/domain`; cliente nunca aplica
   regra (R4.7). `RangeError` ⇒ `MOVE_REJECTED` + snapshot autoritativo.
2. **FSM rígida** (R4.2): mensagem fora da fase atual é descartada sem alterar
   estado; `seq` monotônico por sala (payload fora de ordem ⇒ descarte/erro).
3. **Limites de rede** (R4.6): frame > 16 KB ⇒ fechamento `1009`; > 10 msgs/s
   na conexão ⇒ `ERROR`/`1008`; > 5 conexões/s por IP ⇒ HTTP `429` (contagem
   volátil, sem log de IP).
4. **Relógio só no servidor** (R4.5): decremento por `Fischer`; se
   `|(Δt_servidor − L_oneway) − Δt_cliente| > 200 ms`, ignora o cliente;
   modos do PRD §4.1 (Bullet 60+1, Blitz 120+2, Rápido 180+3, Competitivo
   300+5).
5. **Resiliência** (R4.4): desconexão em `IN_PROGRESS` ⇒ graça de 30 s
   (alarme garantido); reconexão com `resume_token` válido dentro da janela ⇒
   `ROOM_STATE_SNAPSHOT` e retomada; expirado/inválido ⇒ `GAME_OVER reason:WO`.
6. **Sem persistência durável** (R4.8): o estado vive no actor e no storage
   volátil do DO só para sobreviver à hibernação; `purge` ao entrar em
   `FINISHED`; nada de Supabase nesta spec; logs sem IP/PII.
7. **Núcleo puro** (R4.9/R4.10): `packages/backend/src/room/**`,
   `clock/**` e `net/**` não importam `cloudflare:*`, `ws` nem APIs de Node;
   tempo sempre via `Now`; timeouts viram `schedule` (alarme único).
8. **Contrato único** (R4.3): frontend e backend só conversam via
   `packages/shared/src/contracts/*`; zero import cruzado de pacotes.

## 3. Máquina de estados da sala (TDD §4.1)

| Origem | Evento | Destino | Guarda/ação |
| :--- | :--- | :--- | :--- |
| `WAITING_PLAYERS` | 2 jogadores conectados | `READY_CHECK` | associa sockets; timer de 10 s |
| `READY_CHECK` | `READY` de ambos | `IN_PROGRESS` | sorteia inicial; inicia Fischer; emite `resume_token` |
| `READY_CHECK` | timeout 10 s | `FINISHED` | cancela sem MMR |
| `WAITING_PLAYERS`/`READY_CHECK` | `webSocketClose` | `WAITING_PLAYERS` | libera o assento; zera `ready` e o prazo do ready-check (revisão 30/11) |
| qualquer não-`FINISHED` | `SURRENDER` em `IN_PROGRESS`/graça | `FINISHED` | `GAME_OVER reason:RESIGNATION` |
| `IN_PROGRESS` | `webSocketClose` | `DISCONNECTED_GRACE_PERIOD` | pausa turno; alarme +30 s; `OPPONENT_STATUS` |
| `DISCONNECTED_GRACE_PERIOD` | `JOIN_ROOM` + token válido | `IN_PROGRESS` | cancela alarme; `ROOM_STATE_SNAPSHOT` |
| `DISCONNECTED_GRACE_PERIOD` | alarme expira | `FINISHED` | `GAME_OVER reason:WO` |
| `IN_PROGRESS` | terminal / `SURRENDER` / timeout | `FINISHED` | congela sala; `GAME_OVER` |

## 4. Matriz de tarefas (paralelas, sem colisão de arquivos)

### Trilha B — servidor autoritativo (sem UI)

| # | Arquivos exatos | Depende de | Done Definition |
| :--- | :--- | :--- | :--- |
| B1 | `packages/backend/package.json` · `packages/backend/src/ports.ts` | — | `npm install` + `tsc --noEmit` limpos (devDeps `wrangler`/`@cloudflare/workers-types` e `wrangler.toml` só no B7: o núcleo não depende deles) |
| B2 | `packages/shared/src/contracts/server-protocol.ts` · `game-state.ts` · `online-session.ts` (Task 0) · **endurecimento de `stateFromBoards`** (`packages/shared/src/domain/rules.ts`: `activeBoard` fora de 0..8 ou sub-tabuleiro resolvido ⇒ `RangeError` — corrige débito conhecido) | B1 | `packages/shared/tests/contracts/server-protocol.test.ts` + teste novo de `stateFromBoards` verde; suíte antiga verde |
| B3 | `packages/backend/src/room/fsm.ts` (transições puras da §3) | B1 | `packages/backend/tests/fsm.test.ts` cobre todas as linhas da tabela |
| B4 | `packages/backend/src/clock/fischer.ts` (Fischer + `L_oneway` + drift 200 ms) · `packages/backend/src/net/limits.ts` (16 KB, 10/s, 5 conn/s) | B1 | `packages/backend/tests/clock.test.ts` e `packages/backend/tests/limits.test.ts` verde |
| B5 | `packages/backend/src/room/resume-token.ts` (issue/verify HMAC-SHA256) | B1 | `packages/backend/tests/resume-token.test.ts` verde (assinatura, expiração, troca de `player_id`) |
| B6 | `packages/backend/src/room/{snapshot,reducer,engine}.ts` (núcleo puro: `RoomSnapshot` + reducer síncrono ⇒ efeitos; `engine` orquestra token async e portas) · `packages/backend/src/adapters/memory.ts` · `packages/backend/tests/room.test.ts` | B2–B5 | integração via adaptador em memória: 2 sockets simulados completam uma partida; nenhum import de runtime no núcleo |
| B7 | `packages/backend/package.json` (devDep `wrangler`; scripts `dev`/`build`) · `packages/backend/wrangler.toml` (binding `ROOM`, migração `new_sqlite_classes`, sem segredo) · `packages/backend/.dev.vars.example` · `packages/backend/src/runtime/cf.ts` (tipos estruturais mínimos do runtime) · `packages/backend/src/http/route.ts` (rota + validação pura) · `packages/backend/src/adapters/durable-object.ts` (`RoomDO`: Hibernation API, `alarm()`, `ctx.storage`, fila serial) · `packages/backend/src/worker.ts` (lógica do Worker: `GET /room/:id` upgrade ⇒ `idFromName`, 429 por IP, `/health`) · `packages/backend/src/index.ts` (entrypoint: só `default { fetch }` + `RoomDO`) · `packages/backend/tests/{route,durable-object,worker}.test.ts` (state fake) | B6 | adaptador executa os efeitos corretamente com state fake (teste 9); Worker responde 400/404/426/429/500 nos casos da §4.1; `npm run build -w @ttt/backend` (`wrangler deploy --dry-run`) empacota sem conta e sem custo |

### 4.1 Desenho do B7 (revisão de 30/11/2026, antes do código)

Reavaliação da linha B7 contra o runtime real; decisões:

1. **Sem `@cloudflare/workers-types`.** O `tsconfig.json` raiz usa `lib: DOM`
   para o frontend; os tipos globais do Workers conflitam com ele (`Response`,
   `WebSocket`). O adaptador declara só o subconjunto que usa
   (`src/runtime/cf.ts`: `DurableObjectStateLike`, `HibernatableSocket`,
   `DurableObjectNamespaceLike`) — tipagem estrutural, testável com fake e sem
   `tsconfig` separado. `wrangler` empacota via esbuild sem typecheck.
2. **Sem `import 'cloudflare:workers'`.** `RoomDO` é classe simples
   `(ctx, env)` (suportada pelo runtime), assim o vitest em Node carrega o
   módulo; globais do runtime (`WebSocketPair`, `Response` 101) chegam por um
   `RoomRuntime` injetável com padrão de produção.
3. **Identidade da sala persistida.** O DO não conhece o nome usado em
   `idFromName`; o primeiro `fetch` grava `meta = { roomId, timeControl }` no
   storage, relido após hibernação (o `alarm()` não recebe request).
4. **Socket ⇒ `ConnectionId`.** Cada socket aceito recebe
   `serializeAttachment({ conn })` com id opaco; o transporte resolve
   `conn ⇒ socket` por `ctx.getWebSockets()` (sobrevive à hibernação).
5. **Fila serial.** Handlers (`webSocketMessage`/`Close`/`Error`, `alarm`)
   passam por uma fila de promessas: o input gate do DO não cobre o `await`
   do WebCrypto (HMAC), então dois eventos poderiam intercalar no engine.
6. **Frames binários** são decodificados como UTF-8 e seguem o mesmo caminho
   (limite de 16 KB ⇒ `1009`; não-JSON ⇒ `ERROR BAD_MESSAGE`).
7. **`purge`** = `storage.deleteAll()` + `deleteAlarm()` (R4.8: nada fica).
8. **Worker** (`src/index.ts`), em ordem: `GET /health` ⇒ 200; rota fora de
   `/room/:uuid-v4` ⇒ 404; método ≠ GET ⇒ 405; sem `Upgrade: websocket` ⇒
   426; `RESUME_SECRET` ausente ⇒ 500 (nunca segredo no código); `Origin`
   fora de `ALLOWED_ORIGINS` (se configurado, lista separada por vírgula) ⇒
   403; > 5 conexões/s pela mesma chave ⇒ 429; senão encaminha ao DO por
   `idFromName(roomId)`. `?tc=` opcional ∈ `TIME_CONTROLS`, inválido ⇒ 400;
   padrão via `DEFAULT_TIME_CONTROL` (var do `wrangler.toml`), senão `blitz`.
9. **Chave do 429 é opaca:** `SHA-256(secret ‖ ip)` truncado, só em memória
   do isolate (volátil, ver §9); o IP nunca é logado nem persistido.
10. **Entrypoint enxuto** (achado no `wrangler dev`, que o `--dry-run` não
    pega): o módulo principal só pode exportar handlers e classes; o workerd
    recusa constantes/funções soltas. Por isso a lógica fica em `worker.ts`.
11. **Custo zero:** só `wrangler deploy --dry-run` e `wrangler dev` local;
    deploy real exige conta gratuita do dono do projeto e `wrangler secret put
    RESUME_SECRET` — fora desta task.

### Trilha A — cliente WebSocket (UI intocada)

| # | Arquivos exatos | Depende de | Done Definition |
| :--- | :--- | :--- | :--- |
| A1 | `packages/frontend/src/net/{config,room-client}.ts` (`RoomClient` sobre `SocketFactory`: `JOIN_ROOM` com token guardado, reconexão com backoff limitado à graça, valida `ServerEventSchema`/`ClientEventSchema`) · `packages/frontend/tests/net/room-client.test.ts` | Task 0 (B2) | cliente conecta e envia `JOIN_ROOM`; guarda/usa/apaga o token; descarta evento inválido; reconecta após queda e para nos códigos/limites da §4.2 |
| A2 | `packages/frontend/src/mocks/mock-room.ts` (servidor fake em memória: `SocketFactory` + oponente automático, validação com o domínio, injeção de queda/rejeição) · `packages/frontend/tests/mocks/mock-room.test.ts` | Task 0 | UI e testes rodam sem backend (guardrail de mocks); todo evento emitido passa no `ServerEventSchema` |
| A3 | `packages/shared/src/contracts/online-session.ts` (revisão §4.2 item 1) · `packages/frontend/src/session/online-session.ts` (`createOnlineSession` sobre `RoomClient`) · `packages/frontend/tests/session/online-session.test.ts` | A1, A2 | partida completa contra o `mock-room`; jogada otimista + rollback; queda e retomada; `GAME_OVER` com resultado |

Trilhas não colidem: B edita `packages/backend` + `packages/shared/src`
(raiz só em B1); A edita apenas `packages/frontend`.

### 4.2 Desenho da Trilha A (revisão de 30/11/2026, antes do código)

Reavaliação do contrato §1.3 contra o protocolo real; lacunas e decisões:

1. **Contrato `OnlineSession` incompleto** (revisão do §1.3, sem consumidores
   ainda, então sem quebra): falta `ready()` (sem ele a sala nunca sai do
   `READY_CHECK`), `dispose()`, o resultado (`GAME_OVER` traz vencedor e
   motivo), o estado da conexão e o último erro. `myPlayer` passa a
   `Player | null`, porque o lado só é conhecido no `SESSION_ISSUED`.
   `clocksAt` (relógio local na chegada dos relógios) deixa a UI interpolar
   sem inventar tempo. Contrato novo:

```ts
export type ConnectionState = 'connecting' | 'open' | 'reconnecting' | 'closed';
export interface OnlineResult { readonly winner: Player | null; readonly reason: 'WIN' | 'TIMEOUT' | 'RESIGNATION' | 'WO' }
export interface OnlineSnapshot {
  readonly state: GameState; readonly status: RoomStatus; readonly myPlayer: Player | null;
  readonly turn: Player; readonly clocks: { readonly p1: number; readonly p2: number };
  readonly clocksAt: number; readonly sequence: number; readonly opponentConnected: boolean;
  readonly pending: 'idle' | 'awaiting-server'; readonly connection: ConnectionState;
  readonly result: OnlineResult | null; readonly lastError: string | null;
}
export interface OnlineSession {
  readonly subscribe: (listener: () => void) => () => void;
  readonly getSnapshot: () => OnlineSnapshot;
  readonly ready: () => void;
  readonly submit: (move: Move) => void; // otimista; MOVE_REJECTED ⇒ rollback
  readonly surrender: () => void;
  readonly dispose: () => void;
}
```

2. **`RoomClient` (A1)** depende de portas injetáveis, nunca de globais:
   `SocketFactory` (WebSocket real ou o `mock-room`), `TokenStore`
   (`sessionStorage` por sala; o token some no `GAME_OVER`), `Timers` e `Now`.
   Ao abrir, envia `JOIN_ROOM` com o token guardado (`""` na primeira vez).
   Todo evento recebido passa por `ServerEventSchema`; inválido é descartado e
   contado (`protocolErrors`), nunca entregue. Todo evento enviado passa por
   `ClientEventSchema`.
3. **Reconexão:** backoff `RECONNECT_BACKOFF_MS` (config em
   `net/config.ts`) limitado à janela de graça de 30 s (R4.4). Não reconecta em
   fechamento pelo usuário, depois de `GAME_OVER`, nem nos códigos `1000`
   (sala encerrou ou outra aba assumiu), `1008` (política: token ruim,
   rate-limit) e `1009`. `ERROR BAD_TOKEN`/`UNKNOWN_PLAYER` apagam o token.
4. **Otimismo (A3):** `submit` só age se `connection = open`,
   `status = IN_PROGRESS`, for a vez do jogador, não houver jogada pendente e a
   jogada for legal (`isLegalMove`). Aplica localmente, guarda o estado
   confirmado e envia `sequence = confirmado + 1`. `MOVE_ACCEPTED` substitui
   pelo estado do servidor; `MOVE_REJECTED` volta ao estado autoritativo do
   evento; falha de envio ou queda volta ao confirmado na hora.
5. **`dan`** (reservado, ignorado pelo servidor): o cliente envia a linha do
   macro e a do micro (`A..C`.`a..c`) por `danOf(move)`; a notação completa
   fica para o UTTT-FEN/replay (roadmap).
6. **Fora da A:** tela de partida online e matchmaking (a UI consome
   `OnlineSession` numa SPEC de interface própria); PING/RTT (§9).

## 5. Casos de teste obrigatórios

1. `packages/shared/tests/contracts/server-protocol.test.ts` — todo evento
   válido passa no Zod; payloads malformados (tipo errado, `cellIndex`
   fora de 0..8, `cellIndex !== macro*9+micro`, campo extra) falham;
   `encodeGameState`/`decodeGameState` round-trip idêntico.
2. `packages/shared/tests/domain/rules.test.ts` (atualizado) —
   `stateFromBoards` com `activeBoard` fora de range ou em sub-tabuleiro
   resolvido lança `RangeError`.
3. `packages/backend/tests/fsm.test.ts` — todas as transições da §3,
   inclusive descarte de evento fora de fase.
4. `packages/backend/tests/clock.test.ts` — Fischer com incremento; drift
   > 200 ms ignora `clientTime`; relógio nunca fica negativo.
5. `packages/backend/tests/limits.test.ts` — frame de 17 KB ⇒ `1009`;
   11ª msg/s ⇒ `1008`; 6ª conn/s ⇒ `429`.
6. `packages/backend/tests/resume-token.test.ts` — verificação OK; token
   adulterado/expirado/wrong player ⇒ rejeição.
7. `packages/backend/tests/room.test.ts` (integração) — partida completa de
   2 clientes; desconexão ⇒ graça 30 s ⇒ reconexão retoma sem perda;
   W.O. ao expirar; jogada ilegal ⇒ `MOVE_REJECTED` com estado autoritativo.
8. `packages/frontend/tests/session/online-session.test.ts` — otimismo,
   rollback e relógios com `mock-room`.
9. `packages/backend/tests/durable-object.test.ts` — snapshot salvo a
   cada transição; reidratação após "hibernação" (instância nova com o mesmo
   storage) continua a partida; `purge` em `FINISHED`; alarme único reagendado.

## 6. Done Definition global

- `npx tsc --noEmit` com 0 erros e `npx vitest run` 100% verde (suíte atual +
  novos testes) antes de qualquer PR.
- Integração da §5.7 passa sem tocar em `packages/frontend/src/ui/**`.
- Nenhum `any`/`@ts-ignore`/`TODO`; arquivos ≤ 300 linhas; zero PII em código
  ou logs; push sempre em branch com PR (AGENTS.md).

## 7. Fora de escopo desta spec

Fila de matchmaking e Ghost Bot (→ [SPEC-008](SPEC-008-partida-online-e-matchmaking.md)); janela ΔMMR e Glicko-2 (base03 §6 → SPEC
de rating); persistência Supabase/`finalize_match`/leaderboards (base03 §8 ·
TDD §5 → SPEC futura); anti-cheat comportamental (entropia/CPL, base03 §7); fila por região com
`locationHint` (ADR-009 §Consequências → SPEC de matchmaking); variantes
de tabuleiro, Pie Rule no servidor, replay DAN/PGN; espectadores.

## 8. Validação

Tech Lead valida antes do dispatch (AGENTS.md §fluxo de especificação).
Implementação: issue **TIC-13** (Trilha B) com contrato via **TIC-10**;
cliente via Trilha A da mesma SPEC.

## 9. Débitos registrados na revisão de 30/11/2026

- **`L_oneway` por jogador:** o protocolo não leva o RTT medido pelo cliente ao
  servidor. Por enquanto o servidor usa `latencyMs = 0` por assento, e a regra de
  drift de 200 ms ainda protege contra `clientTime` forjado. Próximo passo: um
  campo opcional `rttMs` em `PING_SYNC` (SPEC futura).
- **Limitador por IP (429) é por isolate:** cada isolate do Worker conta à parte; um
  atacante distribuído entre PoPs passa do limite. Evolução gratuita: binding de
  Rate Limiting do Workers (SPEC de AppSec, base 07).
- **Limitador por conexão é volátil:** os contadores de 10 msgs/s não sobrevivem à
  hibernação (a janela é de 1 s, então o impacto é desprezível).
