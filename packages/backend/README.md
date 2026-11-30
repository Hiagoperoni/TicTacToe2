# `packages/backend` — Infrastructure (servidor)

Estado autoritativo serverless: Cloudflare Durable Objects (ADR-009),
com núcleo de sala puro (`src/room`) e adaptadores (`src/adapters`),
relógio Fischer, Ghost Bot e persistência assíncrona no Supabase (RPC
`finalize_match`).

```
src/room, clock, net   núcleo puro (sem runtime; teste core-purity)
src/bot, lobby         Ghost Bot (reflexão + MCTS com teto) e matchmaking FIFO — puros (SPEC-008)
src/adapters/          memória (testes) · durable-object (RoomDO) · lobby-durable-object (LobbyDO)
src/http/route.ts      rotas /room/:uuid-v4, /lobby e ?tc=
src/worker.ts          lógica do Worker (upgrade, origem, 429 por chave opaca)
src/index.ts           entrypoint do wrangler (só handlers e classes)
src/runtime/cf.ts      tipos estruturais mínimos do runtime Cloudflare
```

## Rodar local (gratuito, sem conta)

```bash
cp packages/backend/.dev.vars.example packages/backend/.dev.vars   # preencha RESUME_SECRET
npm run dev -w @ttt/backend      # wrangler dev em http://127.0.0.1:8787
npm run build -w @ttt/backend    # wrangler deploy --dry-run (empacota, não publica)
```

Cliente: `ws://127.0.0.1:8787/lobby?tc=blitz` entra na fila (`MATCH_FOUND` em até
15 s, com humano ou com o Ghost Bot identificado); depois
`ws://127.0.0.1:8787/room/<roomId>?tc=blitz` e envie `JOIN_ROOM`.
Bench do bot: `npx tsx packages/backend/scripts/bench-bot.ts`.
Deploy real exige conta Cloudflare (plano Free) e `wrangler secret put RESUME_SECRET`.

Importa do domínio só via `@ttt/shared/*`. Nenhuma task desta pasta pode
tocar em `packages/frontend` (guardrail de trilhas, ver `AGENTS.md`).
