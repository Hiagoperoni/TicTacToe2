# ADR-009 — Runtime do multiplayer global: Cloudflare Durable Objects com núcleo de sala puro (ports & adapters)

**Status:** Aceita — **revoga o [ADR-007](https://github.com/Hiagoperoni/TicTacToe2/pull/3)** (Node 20 + `ws`, PR #3 não mergeado)
**Data:** 30/11/2026
**Decisão de:** Hiago (dono do projeto), por recomendação técnica registrada nesta sessão
**Relacionados:** [`SPEC-004`](../specs/SPEC-004-multiplayer-serverless.md) · [`PRD`](../prd/PRD.md) §5.1 · [`TDD`](../tdd/TDD.md) §4 · [ADR-005](ADR-005-estrutura-monorepo-packages.md)

## Contexto

O escopo do multiplayer é **global**: jogadores de qualquer continente e
partidas ranqueadas com relógio Fischer, que é sensível a latência. O PRD
(§5.1) e o TDD (§4) já desenhavam o servidor como **actor por sala na borda**
(Cloudflare Durable Objects). O ADR-007 trocou isso por Node 20 + `ws` num
processo único, com estes argumentos: custo zero, deploy trivial e
setup/testes de DO mais pesados.

Para um público global, essa troca tem três problemas:

1. **Latência:** um processo único fica em uma região. Jogadores distantes
   pagam 150–300 ms por jogada, e isso pesa contra eles no relógio.
2. **Custo não é zero:** Node + `ws` exige um host ligado o tempo todo. As
   opções gratuitas desligam o servidor quando ocioso (cold start derruba
   WebSocket) ou deixaram de existir. A restrição atual do projeto é
   *"tudo gratuito e sem riscos à segurança"*.
3. **Escala:** o próprio ADR-007 registra que "salas em memória em 1
   processo" terão de ser reavaliadas. Escalar exige vários processos,
   roteamento fixo por sala e um Redis, ou seja, reconstruir um Durable
   Object à mão.

## Decisão

1. **Runtime de produção:** Cloudflare Workers + **Durable Objects com
   backend SQLite**, no **plano Free**. Uma instância por sala, roteada por
   `idFromName(match_id)` (UUID v4). O DO nasce perto de quem cria a sala.
2. **Núcleo de sala puro e sem runtime** em `packages/backend/src/room/`:
   FSM, relógio Fischer, limites e `resume_token` não importam nada de
   Cloudflare nem de Node. O núcleo recebe eventos e devolve **efeitos**
   (enviar, transmitir, fechar, agendar), e os adaptadores executam esses
   efeitos.
3. **Portas** (`packages/backend/src/ports.ts`): `RoomTransport` (sockets),
   `RoomScheduler` (um único alarme pendente) e `RoomStore` (snapshot volátil
   da sala). Dois adaptadores:
   - `adapters/durable-object.ts` para produção. Usa a WebSocket Hibernation
     API (`acceptWebSocket`, `serializeAttachment`), Alarms e
     `ctx.storage`;
   - `adapters/memory.ts` para testes e dev. Usa sockets simulados e relógio
     injetado, para TDD no `vitest` sem rede e sem Cloudflare.
4. **Hibernação entra no escopo** da SPEC-004. No plano Free, o tempo de
   execução (13.000 GB-s/dia) é o recurso mais escasso. Um DO ocioso entre
   jogadas não é cobrado por duração se estiver apto a hibernar. Como a
   memória se perde na hibernação, o snapshot da sala vai para
   `ctx.storage` a cada transição, e **todos os timeouts** (ready-check,
   bandeira do Fischer, graça de 30 s) usam **um alarme** (o mais próximo),
   nunca `setTimeout`.
5. **Zero-PII mantido:** o storage do DO guarda só o estado da partida (ids
   opacos, bitboards, relógios) e é apagado (`deleteAll`) ao entrar em
   `FINISHED`. Nada vai para o Supabase nesta fase, e não há log de IP.
6. **Ferramentas gratuitas:** `wrangler` como devDependency (`wrangler dev`
   roda local sem conta paga) e `@cloudflare/workers-types` para tipagem.
   Fazer o deploy real exige uma conta Cloudflare gratuita; essa etapa fica
   com o dono do projeto e não está no CI.

## Orçamento do plano Free (verificar antes do deploy)

Fonte: [limites dos Durable Objects](https://developers.cloudflare.com/durable-objects/platform/limits/)
e [preços](https://developers.cloudflare.com/durable-objects/platform/pricing/),
consultados em 30/11/2026.

| Recurso | Limite Free | Consumo estimado por partida |
| :--- | :--- | :--- |
| Requests (HTTP + mensagens WS + alarmes) | 100.000/dia | ~60 jogadas + ~40 pings + ~5 alarmes ≈ 110 |
| Duração | 13.000 GB-s/dia | baixo com hibernação (só o tempo de CPU entre eventos) |
| Linhas SQLite escritas | 100.000/dia | ~1 por transição ≈ 70 |
| Storage | 1 GB por objeto · 5 GB por conta | apagado no fim da partida |

Ordem de grandeza: **~900 partidas/dia** antes de bater no limite de
requests. Isso basta para lançamento e beta. Acima disso, o plano pago
(US$ 5/mês) é decisão do dono e fica fora deste ADR.

## Consequências

- ✅ A sala roda perto dos jogadores, e a compensação `RTT/2` da SPEC-004
  cobre a latência que sobra.
- ✅ O roteamento por sala, o isolamento e o alarme garantido vêm prontos.
  O desenho do PRD/TDD volta a ser a fonte de verdade.
- ✅ O núcleo puro mantém os testes rápidos e determinísticos e deixa a
  saída barata: trocar de provedor = escrever outro adaptador.
- ✅ Padrão AI-First: o núcleo recebe eventos e devolve efeitos, e cada
  porta tem contrato tipado. Isso dá fronteiras pequenas e verificáveis
  para agentes trabalharem por task.
- ⚠️ A hibernação obriga a persistir o snapshot a cada transição. O núcleo
  precisa ser serializável (o `GameState` já é imutável com bitboards, ver
  ADR-002).
- ⚠️ Há dependência de uma conta Cloudflare para o deploy real. O
  desenvolvimento e o CI não dependem dela.
- ⚠️ Os limites do plano Free podem mudar: revisar a tabela acima a cada
  release.
- 🔜 **Matchmaking global** (SPEC futura): uma fila (DO) por região com
  `locationHint`, que junta jogadores de regiões diferentes só depois de
  N segundos de espera.

## Alternativas consideradas

| Alternativa | Por que não |
| :--- | :--- |
| Node 20 + `ws` em processo único (ADR-007) | uma região só, host pago ou instável, escala exige recriar o actor à mão |
| PartyKit/PartyServer | camada extra sobre DO; o adaptador próprio com portas é fino e evita mais uma dependência |
| Supabase Realtime como servidor | sem autoridade de jogo nem relógio no servidor; validação teria de ir para Edge Functions sem estado |
| P2P (WebRTC) | sem autoridade, é trivial trapacear, e NAT/TURN tem custo |
