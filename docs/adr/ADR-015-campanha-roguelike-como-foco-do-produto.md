# ADR-015 — Campanha roguelike como foco do produto

Status: **Aceito** (22/12/2026) ·
Origem: pedido direto do dono · SPEC: [SPEC-014](../specs/SPEC-014-prototipo-de-luta.md)

## Contexto

O PRD v1.0.0 (§1.1) define o produto como plataforma competitiva, com o multiplayer no
centro. O dono quer mudar o foco para um jogo solo no estilo Balatro: fases difíceis
com espírito *souls-like*, peças especiais e jogadas que mexem no tabuleiro (inverter,
trocar e girar quadrantes). O multiplayer, com filas e ranqueada, continua existindo
em segundo plano.

Faltava definir o que faz o papel da pontuação do Balatro. Lá, a build cresce porque
cada mão soma pontos contra uma meta. No Ultimate Tic-Tac-Toe a partida só tem vitória,
derrota e empate, então não há número para uma build aumentar.

## Opções consideradas

| Opção | A favor | Contra |
| :- | :--- | :--- |
| A. Meta de pontos, sem vida | A mais próxima do Balatro | O oponente vira obstáculo passivo e o *souls* some |
| **B. Pontuação vira dano contra a vida do chefe** | Une combo e duelo; a build tem um número para crescer | Exige calibrar vida e duração |
| C. Escada de IAs cada vez mais fortes | Quase pronta | Sem build nem variedade; perder para um bot perfeito frustra |
| D. Campanha de puzzles | Reaproveita a SPEC-010 | Solução única: não há espaço para combo |

## Decisão

1. **Pontuação é dano.** Fechar um quadrante é a "mão" do jogo e causa
   `Força × Mult` de dano no chefe. Alinhar três quadrantes no macro é a **Execução**,
   um golpe extra. O jogador também tem vida.
2. **Partida e luta são coisas diferentes.** Vencer o tabuleiro não vence a luta. Se o
   tabuleiro termina e os dois estão vivos, começa outro, com o chefe mais agressivo.
3. **A dificuldade vem de regras legíveis.** Cada chefe tem um golpe próprio,
   determinístico e **anunciado antes**. A força da IA é ajuste fino, não a fonte
   principal de dificuldade.
4. **Três famílias de itens**, introduzidas em etapas:
   - *relíquias*: passivas, mudam a conta do dano;
   - *técnicas*: uso limitado, mudam o tabuleiro;
   - *peças especiais*, compradas de um saco: ficam para depois do protótipo.
5. **Módulo separado do clássico.** A campanha nasce em `packages/shared/src/battle/`
   e usa `domain` sem alterá-lo. `GameState`, `applyMove`, notação e protocolo online
   ficam como estão. Item de campanha **nunca** entra em partida online ou ranqueada.
6. **Protótipo antes de conteúdo.** A SPEC-014 entrega uma luta só. Loja, mapa, saco
   de peças e novos chefes só começam se ela passar no portão de diversão (SPEC-014 §7).
7. **Zero Pay-to-Win continua valendo.** Relíquia, técnica, peça e cura não são
   vendidas por dinheiro real. O que se desbloqueia entre runs aumenta as opções, não
   o poder inicial.
8. **Referência, não cópia.** Balatro e Gambonanza inspiram a estrutura. Nomes, textos,
   arte e sons são próprios e procedurais (ADR-008, ADR-014).

## Etapas da transição

| Etapa | Entrega | Condição para começar |
| :- | :--- | :--- |
| 1 | Protótipo de uma luta (SPEC-014) | Aprovação deste ADR e da SPEC |
| 2 | Run completa: 3 atos, 9 lutas, loja, fogueira, saco de peças | Portão da SPEC-014 aprovado |
| 3 | Mais chefes, itens e desbloqueios entre runs | Run completa jogável do início ao fim |
| 4 | Campanha como ação principal da Home e PRD v2.0.0 | Etapa 2 concluída |

Até a etapa 4, o PRD v1.0.0 vale para tudo que não é campanha.

## Consequências

- **Reaproveitamento.** Regras, IA no worker, tabuleiro, skins e som servem à campanha.
- **Peças especiais vão custar mais.** O `GameState` guarda só X ou O por célula. A
  etapa 2 vai precisar de um estado próprio e de uma IA que o entenda, em ADR novo.
- **IA alheia aos itens.** No protótipo, o chefe joga pela regra clássica: não considera
  vida, relíquias nem o próprio golpe. Se isso o tornar explorável demais, a
  etapa 2 trata.
- **Replay.** PGN e link de replay (ADR-011) não representam técnicas, então lutas não
  têm replay no protótipo.
- **Roadmap.** Contas com Glicko-2, Pie Rule e variantes passam para depois da etapa 2.
- **Se o portão reprovar**, a campanha é removida apagando o módulo e a entrada na
  Home, sem efeito sobre os outros modos.
