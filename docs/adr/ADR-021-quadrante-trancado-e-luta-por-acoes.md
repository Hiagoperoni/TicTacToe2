# ADR-021 — Quadrante trancado no domínio e luta salva por ações

Status: **Aceito** (25/12/2026) · SPEC: [SPEC-030](../specs/SPEC-030-chefes-historia-e-vitrine.md)

## Contexto

O dono pediu poderes que bloqueiam um quadrante por algumas rodadas. Isso muda quais jogadas são legais, e quem decide
isso é o domínio, usado pela tela, pela IA e pelo servidor. Ao mesmo tempo, os críticos perderam lutas inteiras ao fechar
o jogo no meio, e guardar o estado completo da luta abriria a porta para desfazer jogada recarregando.

## Decisão

1. `GameState` ganha `sealed` opcional: uma máscara de quadrantes fora do jogo. O domínio só sabe que não se joga ali;
   o prazo e o motivo ficam na luta (`BattleState.seals`).
2. Quem seria mandado para um quadrante trancado joga onde quiser. Se tudo o que está aberto estiver trancado, a tranca cede.
3. A luta salva é a lista de ações desde o começo. O motor é determinístico: refazê-las dá a mesma luta.

## Consequências

- Partidas sem tranca não mudam: o campo é opcional, e a notação e o online seguem iguais.
- A IA respeita a tranca sem código próprio, porque pergunta as jogadas legais ao domínio.
- Mudança de regra invalida a luta salva em andamento: se a repetição falha, a luta recomeça e a campanha continua.

## Alternativas descartadas

- **Tranca só na tela**: a IA jogaria onde o jogador não pode.
- **Salvar o estado inteiro**: maior, frágil a cada campo novo e fácil de usar para voltar atrás.
