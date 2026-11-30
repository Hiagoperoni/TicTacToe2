# ADR-010 — Matchmaking por lobby em Durable Object e Ghost Bot no servidor, sempre identificado

**Status:** Proposta (validar com o Tech Lead junto com a [SPEC-008](../specs/SPEC-008-partida-online-e-matchmaking.md))
**Data:** 30/11/2026
**Decisão de:** sessão de desenvolvimento, por delegação do dono do projeto ("pesquise e decida")
**Relacionados:** [`PRD`](../prd/PRD.md) §5.2 · [`base/03`](../specs/base/03-multiplayer-serverless-matchmaking.md) §6.3–6.4 · [ADR-009](ADR-009-runtime-multiplayer-durable-objects.md) · [SPEC-004](../specs/SPEC-004-multiplayer-serverless.md)

## Contexto

A sala autoritativa (SPEC-004) está pronta, mas não há como dois jogadores se
encontrarem nem o que fazer quando ninguém está online. O PRD §5.2 pede fila
com janela ΔMMR (Glicko-2) e, depois de 15 s, um **Ghost Bot** injetado
**silenciosamente**, imitando um humano. Três fatos mudam o desenho:

1. **Não há contas nem rating.** Glicko-2 precisa de identidade e persistência
   (Supabase, TDD §5), que ainda não existem. Um rating enviado pelo cliente não
   é confiável. Hoje todos teriam 1500 e a janela ΔMMR seria inútil.
2. **Plano Free da Cloudflare: 10 ms de CPU por invocação** (Workers e Durable
   Objects herdam o mesmo limite). Medição local do MCTS da casa
   (`search`, posição de abertura, 40 sementes, Node 22):

   | Rollout | Iterações | p50 | p95 |
   | :-- | --: | --: | --: |
   | light | 200 | 2,2 ms | 2,9 ms |
   | light | 300 | 3,1 ms | 3,8 ms |
   | light | 500 | 5,3 ms | 6,9 ms |
   | heuristic | 100 | 5,5 ms | 6,2 ms |
   | heuristic | 200 | 11,0 ms | 11,2 ms |

   Além disso, o relógio do runtime **não avança durante execução de CPU**
   (mitigação de Spectre). O corte por `timeBudgetMs` do MCTS nunca dispara lá;
   só o teto de iterações limita o custo.
3. **Bot fingindo ser humano é um padrão enganoso.** Sem rating em jogo, o
   único efeito de esconder o bot é o jogador achar que venceu uma pessoa. Isso
   cria risco de confiança e de política de loja (Google Play e App Store punem
   práticas enganosas) e contraria a ética F2P da base 04. Revelar o bot não
   custa nada.

## Decisão

1. **Lobby = um Durable Object por modo de tempo**
   (`LOBBY.idFromName('lobby:' + timeControl)`), com Hibernation API. Entrar na
   fila é abrir um WebSocket em `GET /lobby?tc=<modo>`; sair é fechar. O lobby
   pareia por **ordem de chegada (FIFO)**, gera o `roomId` (UUID v4), envia
   `MATCH_FOUND` aos dois e fecha. A janela ΔMMR e o Glicko-2 ficam para a SPEC
   de contas e rating; a função de pareamento é uma porta pura
   (`canPair(a, b, now)`), então trocar FIFO por ΔMMR não muda o lobby.
2. **Ghost Bot roda dentro da sala (`RoomDO`)**, não como cliente WebSocket.
   Quando o prazo de fila expira, o lobby cria a sala por uma chamada interna
   ao stub (`POST` em caminho interno, que o Worker público nunca encaminha) e
   ocupa um assento com `kind: 'bot'`. O bot joga pelo mesmo caminho de
   validação da jogada humana (autoridade total). O tempo de reflexão é uma
   gaussiana amostrada do PRNG semeado, entregue pelo **alarme único** da sala.
   Não há `setTimeout` nem CPU gasta enquanto ele "pensa".
3. **Orçamento do bot por iterações, nunca por tempo:** rollout `light`, teto
   de **300 iterações** (`GHOST_BOT_ITERATION_CAP`), configuração padrão 200
   (p95 ≈ 3 ms, sobra 3× para o limite de 10 ms). Nível equivalente a entre
   "Iniciante" e "Casual". Subir o nível exige Workers Paid ou dividir a busca
   entre alarmes, assunto para uma SPEC futura.
4. **O bot é sempre identificado.** `MATCH_FOUND` traz `opponent: 'human' | 'bot'`
   e a tela de partida mostra "Bot" no lugar do oponente. Isso **diverge do PRD
   §5.2 ("injeta-se silenciosamente")**. Reverter exige novo ADR, aprovação do
   dono e revisão jurídica/de loja. O "ritmo humano" (tempo de reflexão) é
   mantido porque melhora a sensação de jogo, não para enganar.
5. **Convite por link** (`#room=<uuid>&tc=<modo>`, persona Leo do PRD) não
   passa pelo lobby: o cliente gera o UUID e o compartilha. O UUID v4 funciona
   como capacidade (122 bits, não adivinhável); um terceiro recebe `ROOM_FULL`.

## Alternativas descartadas

- **Bot no cliente (IA local do Web Worker) como fallback:** custo zero no
  servidor, mas a partida sairia do fluxo online (sem relógio autoritativo,
  sem a mesma tela), e um rating futuro poderia ser fraudado.
- **Bot como cliente WebSocket separado (diagrama do base03 §6.4):** exige um
  segundo socket por partida, e um DO não abre WebSocket de saída para si mesmo
  de graça. Rodar no próprio `RoomDO` é mais simples e mais barato.
- **Fila em KV/D1:** sem atomicidade de pareamento; KV é eventualmente
  consistente. O DO é single-threaded por natureza.
- **Lobby único global:** igual ao escolhido, mas mistura modos de tempo. Um DO
  por modo isola a carga e mantém o pareamento trivial.

## Consequências

- Nova classe `LobbyDO` (migração `v2`, `new_sqlite_classes`, gratuita) e
  binding `LOBBY` no `wrangler.toml`.
- O lobby por modo é um ponto único global: a latência da **fila** é a do PoP
  onde o DO vive (só afeta a espera, não a partida). Lobbies por região com
  `locationHint` ficam para quando houver tráfego.
- Débito registrado: sem anti-abuso de pareamento (mesma pessoa em duas abas,
  win-trading, base03 §7.1). Isso só importa quando houver rating.
- O `RoomSnapshot` ganha campos (`Seat.kind`, `bot`, `botMoveAt`). Snapshots
  antigos, sem esses campos, são lidos como "sem bot".
