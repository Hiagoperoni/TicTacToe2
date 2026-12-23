# ADR-018 — PC (Steam), iOS e Android como alvos desde o início

Status: **Aceito** (22/12/2026) · Pedido direto do dono

## Contexto

O jogo será publicado no PC, pela Steam, no iOS e no Android. Web, PWA e Capacitor já
existem (SPEC-006); a Steam é nova. Deixar isso para o fim custaria refazer telas,
controles e salvamento.

## Decisão

1. **Um código só.** O mesmo frontend vai para os três. O que muda por plataforma fica
   em `packages/frontend/src/platform/`, atrás das portas que já existem.
2. **Toda tela nova funciona com toque, mouse, teclado e controle.** Teclado e foco são
   da SPEC-016; o controle entra por cima deles: direcional = setas, botão principal =
   Enter, botão de voltar = Esc.
3. **Toda tela nova cabe** em 375 px em pé e em 1280×800 deitado, a tela do Steam Deck.
4. **A campanha funciona sem internet**, nos três.
5. **Progresso é um documento só**, com versão e regra de junção, para usar a nuvem de
   cada loja sem servidor próprio.
6. **Nada de poder à venda** (ADR-015 §7). Vale para as três lojas.

## Ainda por decidir

- **Como empacotar para a Steam** (Electron, Tauri ou outro), **preço e modelo de venda**:
  em SPEC própria, com medida de tamanho e desempenho.
- **Conquistas e nuvem:** na mesma SPEC.

## Consequências

- O que depende do dono e pode levar tempo: contas de desenvolvedor na Steam, Apple e
  Google, e um Mac para gerar a versão de iOS.
- Suporte a controle ainda não existe; entra antes da publicação na Steam.
