# ADR-016 — A história do caderno e chefes com regra própria

Status: **Aceito** (22/12/2026) · Pedido direto do dono · SPEC: [SPEC-017](../specs/SPEC-017-dona-ana-e-chefes.md)

## Contexto

A campanha ([ADR-015](ADR-015-campanha-roguelike-como-foco-do-produto.md)) tem mecânica,
mas não tem motivo: os inimigos são nomes soltos e três dos cinco se repetem ou não
fazem nada de especial. O dono pediu uma protagonista idosa em pixel art, presa num
caderno antigo de jogo da velha, e chefes com poderes únicos.

## Decisão

1. **Premissa.** Dona Ana abre um caderno empoeirado que conta a
   história do Campeão, que desafiou o Bicho Ruim e nunca voltou. A tinta a puxa para
   dentro. Para sair, ela vence página por página.
2. **A tinta é o "vírus".** O Bicho Ruim muda as regras pela tinta. Todo golpe de chefe
   é a tinta agindo; toda mudança de regra tem essa origem.
3. **O Campeão** é a voz das margens: os poderes da loja são anotações dele. É também o
   penúltimo chefe da história completa, tomado pela tinta, e vencê-lo o liberta.
4. **Chefe = uma regra própria.** Cada um ataca um hábito do jogador, avisa antes de
   agir e tem ao menos uma resposta possível com as peças comuns, sem exigir poder
   comprado. Vida maior não conta como conceito.
5. **"Deu Velha" é o poder dela.** Defender passa a valer algo (regra na SPEC-017 §2.1).
6. **Arte por código.** Personagens são grades de pixels em TypeScript, desenhadas em
   SVG. Continua valendo o bloqueio a imagens em `src/` (ADR-008, ADR-014).
7. **História curta e pulável.** Nunca bloqueia o jogo e pode ser revista.

## Consequências

- Os inimigos Sentinela e Moinho desperto saem; as cinco lutas passam a ser distintas.
- A Borracha, O Campeão e O Bicho Ruim ficam para os atos 2 e 3.
- A IA joga bem o tabuleiro, mas não planeja em torno dos golpes. Cada chefe só entra
  depois de passar na simulação.
- "Velha" é um trocadilho do português. As outras línguas adaptam (ADR-017 §5).

## Alternativas descartadas

- **Vírus de computador.** Briga com o caderno antigo; a tinta cumpre o mesmo papel.
- **"Deu Velha" só no empate.** Medido em 197 lutas simuladas: 5 empates em 729
  quadrantes encerrados, 1 a cada 40 lutas. O poder quase nunca apareceria.
