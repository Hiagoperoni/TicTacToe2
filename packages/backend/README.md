# `packages/backend` — Infrastructure (servidor)

Estado autoritativo serverless: Cloudflare Durable Objects (ADR-009),
com núcleo de sala puro (`src/room`) e adaptadores (`src/adapters`),
relógio Fischer, Ghost Bot e persistência assíncrona no Supabase (RPC
`finalize_match`).

```
src/room, clock, net   núcleo puro (sem runtime; teste core-purity)
src/adapters/          memória (testes) · durable-object (RoomDO, Hibernation API)
src/http/route.ts      rota /room/:uuid-v4 e ?tc=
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

Cliente: `ws://127.0.0.1:8787/room/<uuid-v4>?tc=blitz` e envie `JOIN_ROOM`.
Deploy real exige conta Cloudflare (plano Free) e `wrangler secret put RESUME_SECRET`.

Importa do domínio só via `@ttt/shared/*`. Nenhuma task desta pasta pode
tocar em `packages/frontend` (guardrail de trilhas, ver `AGENTS.md`).
