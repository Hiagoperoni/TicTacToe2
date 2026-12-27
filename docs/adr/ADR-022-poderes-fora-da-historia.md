# ADR-022 — Poderes fora da História

Status: **Aceito** (27/12/2026) · SPEC: [SPEC-032](../specs/SPEC-032-partida-com-poderes.md) ·
Emenda: [ADR-015](ADR-015-campanha-roguelike-como-foco-do-produto.md) §5

## Contexto

O dono pediu partidas com poderes contra a IA e no online, inclusive valendo pontos. O ADR-015 §5 diz que item de campanha
nunca entra em partida online ou ranqueada. A regra protege a justiça: ninguém deve vencer por ter jogado ou comprado mais.

## Decisão

1. As dez **técnicas** passam a valer também na partida com poderes. As duas pessoas recebem as mesmas opções, na mesma ordem.
2. Continuam só na História: relíquias, acabamentos, materiais, folhas, vida, dano, ouro e tudo o que se abre entre campanhas.
   Nenhum poder se compra nem se desbloqueia.
3. A partida com poderes é um **módulo próprio** (`shared/src/versus/`). Ele usa `domain` e a função pura `applyTechnique`; não
   usa `BattleState`. O clássico, as notações dele e a História não mudam.
4. A partida é uma **semente e uma lista de ações**. O motor é determinístico, e isso serve para desfazer, rever e, na SPEC-033, para o servidor validar.

## Consequências

- Mudar uma técnica por equilíbrio na História muda também a partida com poderes. Se os dois precisarem divergir, o ajuste fica em `versus/`.
- PGN não descreve poderes: a partida com poderes tem link de replay próprio e não exporta PGN.
- Quem tem a semente calcula as próximas ofertas. Contra a IA não importa; no online, o servidor não a envia (SPEC-033).

## Alternativas descartadas

- **Reaproveitar o motor da luta**: ele é de um jogador contra um chefe, com vida e dano; o lado O não tem mão nem escolha.
- **Levar os poderes comprados na História**: quem joga mais entraria mais forte.
- **Pôr os poderes no `GameState`**: a regra clássica, a IA e o servidor carregariam campos que não usam.
