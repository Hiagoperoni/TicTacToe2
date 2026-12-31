# SPEC-041 — Derrotas do Moinho e dos Borrões, e o fim das lojas seguidas

Pedidos do dono em 31/12/2026, jogando a versão publicada: no Moinho, "poderia ser ela jogando o chinelo e desmontando
o moinho da estrutura"; nos Borrões, "trazer talvez um pano limpando a tinta"; e "tive duas lojas seguidas após ganhar
do primeiro espelho e fechar o epílogo".

## 1. O que não muda

A campanha (SPEC-038 §2.1), os chefes, os preços e os itens.

## 2. O que muda

### 2.1 Derrotas (`battle/fx/`)

- Moinho (`deaths-6.ts`): três chineladas. Voam as pás, sai o telhado, sai o quarto de cima; as peças caem empilhadas fora de ordem.
- Borrão (`deaths-blots.ts`): um pano xadrez limpa a tinta em três passadas, com os olhos por último. No fim, ela torce o pano.
- Grande Borrão: balde de água e esfregão. Ele acaba dentro do balde.
- A derrota do Borrão dura mais (`BRIEF_DEFEAT`), para dar tempo de ver o pano.

### 2.2 Páginas em branco

- O caminho era loja, desvio (lacaio ou loja) e chefe: quem escolhia a loja no desvio tinha duas seguidas.
- Agora é **loja → Borrão → loja → chefe**. Como a página vem sempre depois de um chefe, é o mesmo ritmo da campanha.
- Não há mais desvio em lugar nenhum. Saem com ele o material e a vida que o lacaio do desvio dava.

### 2.3 Jogo salvo

`mendRun` leva um jogo salvo com desvio ao ponto equivalente: fica o que o jogador escolheu e, no que falta, a loja.

## 3. Como conferir

- `shared/tests/run/map.test.ts`: nunca duas lojas seguidas, da campanha até a quarta página; jogos salvos antigos.
- `tests/battle/scene.test.tsx`: as cenas.

## 4. Falta

O dono jogar e aprovar.
