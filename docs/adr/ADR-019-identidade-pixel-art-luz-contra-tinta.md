# ADR-019 — Identidade em pixel art: a luz contra a tinta

Status: **Aceito** (23/12/2026) · Pedido direto do dono · SPEC: [SPEC-022](../specs/SPEC-022-identidade-visual-e-ritmo.md) ·
Telas: [`docs/arte/SPEC-022-identidade-visual.html`](../arte/SPEC-022-identidade-visual.html)

## Contexto

A campanha é o foco do produto (ADR-015) e tem lore própria (ADR-016), mas a interface ainda é a do
jogo competitivo: fundo azul-noite, cartões arredondados, sombras borradas e um formulário de opções na
entrada. Só personagens e itens são pixel art, colados sobre um aplicativo.

## Decisão

1. **Conceito.** A tinta escurece o caderno; o abajur de Dona Ana ilumina. Luz é do jogador, penumbra é da tinta.
2. **Lugar.** Tudo acontece na mesa do sótão, sobre o caderno. Botão é etiqueta de papel, loja é bancada, aviso é bilhete.
3. **Pixel de verdade.** Uma só grade por tela, em múltiplo inteiro. Sem canto arredondado, sem sombra borrada, sem meio pixel.
4. **Paleta fechada de 38 cores**, com papel fixo por cor (SPEC-022 §2.2). A sombra anda para o violeta e a luz para o dourado.
5. **Texto corrido não é pixel.** Títulos e números usam letra de pixel; descrições continuam na fonte atual, legível nas 20 línguas.
6. **Retenção por competência, escolha e curiosidade.** Ficam proibidos os truques da SPEC-022 §2.5.

7. **Nome.** "The Last Cross" em todas as línguas e "O Último X" em português (aceito pelo dono em 23/12/2026; SPEC-022 §2.8).

## Consequências

- Emenda o ADR-008 (minimalismo) e o ADR-014 §2 (o tema passa a valer para toda a tela). Continua sem arquivos de imagem em `src/`.
- Claro e Escuro viram **Dia** e **Noite**: a mesma mesa, com sol pela janela ou com o abajur.
- As skins de tabuleiro seguem no jogo clássico e online; a campanha tem tabuleiro próprio.
- Os desenhos de personagens e itens são aproveitados sem mudança.

## Alternativas descartadas

- **Trocar só cores e fonte.** Barato, mas continua parecendo aplicativo.
- **Tela escura com filtro de TV antiga.** Já é a marca do Balatro e cansa em leitura longa.
- **Todo texto em letra de pixel.** Ilegível em corpo pequeno e sem cobertura para várias línguas.

## Emenda (23/12/2026)

As cores das peças na campanha (tintas, chefes e borrões) ficam fora da paleta fechada, em `skins/campaign-colors.ts`. Motivo e regras na SPEC-022 §2.9.
