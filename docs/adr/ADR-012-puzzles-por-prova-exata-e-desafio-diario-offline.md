# ADR-012 — Puzzles por prova exata e Desafio do dia offline

Status: **Aceito** (30/11/2026) · Origem: [SPEC-010](../specs/SPEC-010-puzzles-e-desafio-diario.md) ·
Base: [`base/02`](../specs/base/02-especificacao-tecnica-ia.md) §4 e
[`base/04`](../specs/base/04-economia-f2p.md) (Desafio Diário de *Seed* Global).

## Contexto

A base 02 §4 propõe minerar puzzles por auto-jogo e validá-los por **estatística do
MCTS**: o lance principal com 85% ou mais das visitas e as alternativas com 15% ou
menos de vitória depois de 50 mil iterações. Isso não prova nada.

- **Puzzles errados:** um MCTS raso pode dar vitória a uma linha que tem refutação. O
  jogador acharia a defesa e o puzzle diria "errado" para um lance certo. Num puzzle
  isso é imperdoável.
- **Custo de servidor:** a base 04 pede um desafio global diário com a mesma posição
  para todos. A base 01 §8.3 propõe uma seed SHA-256 com LZ4, o que pressupõe geração
  ou distribuição por servidor. Hoje o jogo roda sem servidor no modo local e o deploy
  ainda depende da conta do dono.

Medição com protótipo: 20 partidas MCTS casual contra casual, analisando as últimas 19
posições de cada uma, num total de 380.

| Vitória forçada em | Solução única | Várias soluções |
| :- | -: | -: |
| 1 lance | 23 | 11 |
| 2 lances | 14 | 4 |
| 3 lances | 15 | 5 |
| 4 lances | 17 | 2 |

- No pior caso, uma posição custou cerca de 24 mil nós, contando a prova e a contagem
  de lances vencedores.
- Uma posição estourou o orçamento de 500 mil nós e foi descartada.
- O tempo total foi de 7 s, já incluindo o MCTS.

## Decisão

1. **Prova exata, nunca estatística.** O solver faz uma busca E-OU com limite de `k`
   lances do atacante e orçamento de nós (`puzzles/solver.ts`).
   - **Vence em k:** existe um lance que vence contra **toda** defesa em até `k`
     lances do atacante. Isso inclui o desempate por quadrantes quando o tabuleiro
     trava.
   - **Orçamento esgotado:** vira "não sei", e a posição é descartada.
2. **Puzzle válido** é uma posição de partida real (auto-jogo MCTS) que cumpre três
   condições:
   - `k` é **mínimo**: não vence em `k − 1`;
   - existe **um único** primeiro lance vencedor em `k`;
   - `1 ≤ k ≤ 4`.

   Os níveis são Fácil (1), Médio (2), Difícil (3) e Mestre (4).
3. **Mineração offline e determinística.** O script
   `packages/shared/scripts/mine-puzzles.ts` usa sementes fixas e gera
   `puzzles/pack.ts`, que é versionado. Mesmas sementes geram o mesmo pacote. Um teste
   revalida **todos** os puzzles do pacote com o solver, de modo que um pacote
   adulterado ou gerado por um solver com bug falha no CI.
4. **Na partida do puzzle, o jogo julga pela prova, não pela linha gravada.**
   - **Lance aceito:** qualquer lance que **mantém** a vitória forçada no orçamento
     restante (há transposições e linhas equivalentes).
   - **Lance recusado:** qualquer outro falha, com a mensagem "não força a vitória".
   - **Resposta do oponente:** é a defesa que **mais resiste** (maior `k` restante; no
     empate, a primeira da ordem canônica). É determinística.
   - **Orçamento esgotado em tempo de jogo:** só o lance da linha gravada é aceito.
5. **Desafio do dia sem servidor.**
   - **Nível pelo dia da semana:** sai de uma tabela de configuração.
   - **Puzzle do nível:** uma permutação do nível, gerada por PRNG com semente fixa e
     percorrida pelo índice do dia UTC.
   - Todo mundo recebe o mesmo puzzle no mesmo dia UTC, offline e sem rede.
   - O SHA-256 com LZ4 da base 01 §8.3 fica para quando houver distribuição de pacotes
     pelo servidor.
6. **Progresso local.** Os puzzles resolvidos, o histórico do desafio diário e a
   sequência de dias ficam no aparelho (`localStorage`), com Zero-PII. A sincronização
   entre aparelhos fica para as contas (Supabase).

## Consequências

- **Puzzles corretos por construção.** O CI prova cada puzzle do pacote.
- **Custo zero.** Mineração e validação rodam localmente. O pacote tem cerca de 60
  puzzles por nível, uns 30 KB, que entram no bundle.
- **Cadência do diário.** O diário repete o ciclo de cada nível depois de cerca de 60
  semanas. Basta minerar de novo com mais sementes para crescer.
- **Defesa contra trapaça:** não existe. O desafio diário local não dá recompensa
  econômica até haver servidor e economia (base 04/06). Com recompensa, a validação
  passa para o servidor, que reaproveita o mesmo solver de `shared`.
