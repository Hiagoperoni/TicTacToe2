# ADR-013 — Hash de Zobrist, tabela de transposição e reaproveitamento da árvore

Status: **Aceito** (30/11/2026) · Origem: [SPEC-011](../specs/SPEC-011-zobrist-e-transposicao.md) ·
Base: [`base/02`](../specs/base/02-especificacao-tecnica-ia.md) §1 (Zobrist) e §3
(matriz de dificuldade, linha "Reutilização da Árvore").

## Contexto

- **A IA esquece tudo a cada lance.** O Mestre pensa 45 ms (cerca de 750 iterações com
  rollout heurístico no desktop) e joga fora a árvore. No turno seguinte, a posição
  nova quase sempre já estava nela, a dois lances da raiz anterior.
- **A base 02 promete** "Reutilização da Árvore: ativada entre turnos" no Competitivo e
  "ativada com transposição" no Mestre, e um hash de Zobrist de 64 bits em duas metades
  de 32 bits. O TDD §6 pede "invariância do hash de Zobrist". Nada disso existia.
- **O solver de puzzles (SPEC-010) refaz posições.** `minimalWin` tenta k = 1, 2, 3, 4
  do zero, e a mesma posição aparece por ordens de lances diferentes.

## Decisão

### 1. Hash de Zobrist no domínio, com chaves geradas por semente

- **Local:** `domain/zobrist.ts` é puro, sem dependências, como o resto do domínio.
- **Formato:** 64 bits em `hi`/`lo` (`Uint32`), sem `BigInt`, para não alocar no heap
  dentro da busca.
- **Chaves:** 2×81 casas, 3×9 estados de quadrante (X, O, empatado), 9 alvos e 1 lado
  da vez, como na base 02. A jogada livre é "nenhum alvo" e não tem chave.
- **Geradas, não escritas:** um gerador splitmix32 com semente fixa
  (`ZOBRIST_CONFIG.seed`) monta as chaves no carregamento. Não há tabela de números
  mágicos no código. Mudar a semente muda todos os hashes; um teste com o hash de uma
  posição fixa denuncia a troca.
- **Atualização incremental** (`hashAfter`) em O(1). Ela compara o estado antes e
  depois, em vez de repetir a regra, para não divergir de `applyMove`. O teste garante
  incremental = completo em todo lance de 300 partidas.
- **O hash não entra em `GameState`.** Pôr o hash no estado mudaria a FEN, o protocolo
  e todos os contratos para servir só a duas buscas. Quem busca carrega o hash ao lado
  do estado.

### 2. Reaproveitamento da árvore entre turnos (MCTS)

- **Mecânica:** depois do lance da IA e da resposta do adversário, a busca nova procura
  a posição na árvore anterior, até 2 lances abaixo da raiz. A sub-árvore achada vira
  a raiz, com visitas e somas preservadas.
- **Localização pelo hash, não pela lista de lances.** O worker recebe só o estado. A
  descida usa `hashAfter` (O(1) por nó) e confirma pela grade exata, então uma colisão
  nunca troca a posição. Desfazer, partida nova ou posição distante dão "não achei" e
  a busca recomeça do zero, igual à de antes.
- **Somas por perspectiva do nó:** `rewards[n]` está na perspectiva de quem joga em
  `n`, então continua correto com outra raiz.
- **Cópia compacta em largura:** a sub-árvore é copiada para uma arena nova, mantendo
  a ordem dos irmãos (determinismo). O teto `TREE_LIMITS.maxReusedNodes` (200 mil)
  limita a memória do worker.
- **Só Competitivo e Mestre** (`reuseTree` no preset). Iniciante e Casual continuam
  esquecendo de propósito, para não ficarem mais fortes.
- **Determinismo preservado:** mesma árvore anterior + mesma semente + mesmo orçamento
  ⇒ mesma jogada. A árvore anterior não é alterada.
- **Não é MCGS.** A busca continua sendo árvore: duas ordens que levam à mesma posição
  dentro da mesma busca ainda são nós separados. Um grafo de transposição (MCGS) exige
  outra regra de retropropagação e está fora de escopo (SPEC-011 §7).

### 3. Tabela de transposição no solver de puzzles

- **Estrutura:** `ai/transposition.ts` usa TypedArrays pré-alocados, endereçamento
  pelos bits baixos, verificação pelas duas metades e substituição sempre. Não cria
  objeto por entrada.
- **O que guarda:** "vence em k" é monotônico em k, então cada posição guarda dois
  limites: o menor k já provado vencedor e o maior k já provado sem vitória. As
  respostas são as mesmas com e sem tabela; o teste compara as duas.
- **Tamanho medido, não chutado:**

  | Tabela | Pior jogada (nós) | Pior prova (nós) | Total no pacote | Tempo |
  | :- | -: | -: | -: | -: |
  | sem tabela | 4.955 | 87.302 | 584.568 | ~390 ms |
  | 2^10 | 2.872 | 68.319 | 413.100 | ~390 ms |
  | **2^13 (escolhida)** | 2.705 | 53.681 | 367.255 | ~380 ms |
  | 2^16 | 2.695 | 51.020 | 361.469 | ~510 ms |

  - **Nós:** caem 37%.
  - **Tempo:** não muda, porque o custo por nó (ordenar lances, aplicar jogada) se
    equilibra com o hash.
  - **Por que vale mesmo assim:** o orçamento de nós por jogada (200 mil) ganha folga,
    e a prova do pacote fica abaixo de 54 mil nós.
  - **Por que não 2^16:** alocar a tabela maior a cada orçamento custa mais tempo do
    que economiza.

## Consequências

- **Positivas:**
  - o Mestre e o Competitivo herdam visitas a cada turno, sem pensar mais tempo nem
    aumentar a latência (medição na SPEC-011 §7.1);
  - o hash fica pronto para o que vier: análise pós-jogo, livro de aberturas e
    detecção de repetição.
- **Negativas:**
  - o worker guarda a última árvore, de até 200 mil nós;
  - `search` ganhou um 3º parâmetro opcional;
  - `AiResponse` ganhou `reusedVisits?`, um campo opcional e compatível.
- **Ghost Bot (servidor):** continua sem reaproveitamento. O Durable Object é medido
  por CPU no plano Free, e o bot é fraco de propósito (SPEC-008).
