# SPEC-028 — Ilhas mais curtas e chefes em cena

Pedido do dono em 25/12/2026, depois de jogar a SPEC-027.

## 1. Pedidos

| Pedido | Resposta |
|---|---|
| "tem muitas fases entre os boss das ilhas, pode dar uma reduzida" | §2.1 |
| "ainda mais animações customizadas para os chefes […] que realmente chamem a atenção do jogador" | §2.2 e §2.3 |
| "o agiota tirando o dinheiro quando fecha um quadrante, ou o moinho girando e fazendo vento, bagunçando as peças" | §2.3 e §2.4 |
| "o centro das gotas das tintas está bugado" | §2.5 |

## 2. O que muda

### 2.1 Ilhas mais curtas

| Etapa | Antes | Agora | Pontos antes do chefe |
|---|---|---|---|
| 1 | lacaio → loja → chefe → loja | igual | 2 |
| 2 | lacaio → desvio → miniboss → desvio → chefe → loja | miniboss → desvio → chefe → loja | 4 → 2 |
| 3 | lacaio → desvio → lacaio → miniboss → desvio → chefe | lacaio → miniboss → desvio → chefe | 5 → 3 |

São 7 lutas fixas em vez de 9. Com menos lojas, o ouro e as vidas compensam:

- Prêmio: lacaio 4 → 5, miniboss 5 → 8.
- Vida do miniboss: 260 → 230 e 580 → 520.
- Vida dos chefes: Agiota 420 → 390, Apressado 280 → 250, Carteiro 460 → 410, Espelho 1030 → 940, Autor 1050 → 930.

Campanha salva mantém o mapa com que começou.

### 2.2 O chefe no palco

No golpe, o chefe salta do retrato e pousa grande no canto do tabuleiro oposto ao alvo. Uma luz marca o alvo
e o resto escurece. Ele alterna duas poses: a parada e a de golpe, nova em todos os inimigos (`characters/casts.ts`).

### 2.3 O número de cada um

| Chefe | O que toma a tela |
|---|---|
| Aprendiz | corre riscando o papel, tropeça e cai de cara no quadrante |
| Moinho | pás girando no eixo, vento de ponta a ponta com folhas e papel, todas as peças balançam |
| Agiota | moedas saem da bolsa da Dona Ana e do quadrante, chove ouro e o cofre engorda |
| Apressado | cruza a tela quatro vezes e arrasta as peças para o lado de cada volta |
| Espelho | brilho no vidro, rachaduras do meio para fora e estouro em cacos |
| Traça | enxame vindo de todas as bordas enquanto uma morde a peça |
| Carteiro | atira a correspondência inteira e carimba o destino com o envelope |
| Professora | a caneta risca a jogada repetida, agora por 1 s |
| Autor | a borracha deixa o papel branco e enche a mesa de raspas |

O miniboss faz o mesmo número com o corpo de borrão.

### 2.4 Fechar quadrante é um ataque

Quem fecha um quadrante pousa nele e acerta o retrato da Dona Ana com o que é dele (`fx/claims.ts`). A vida
só cai no fim do ataque. O roubo do Agiota e a perda de vida são uma cena só. O lacaio cospe tinta.

### 2.5 Gotas das tintas

A tinta fechada tinha o miolo pintado com a cor do papel, que não batia com o fundo. Agora a gota é inteira
e um cadeado marca a fechada.

### 2.6 Limites

- Nenhum golpe passa de 3,7 s; o ataque de quem fecha dura 1,3 s. Tocar no tabuleiro pula.
- Movimento reduzido: só a faixa com o nome, sem nada disso.
- É decoração: `aria-hidden`; quem narra é o avisador.

## 3. Contrato

`Scene` ganha `from` (quadrante fechado) e `hurt` (vida que cai no fim da cena); `SceneId` ganha `claim`;
`BattleSession` ganha `shownPlayerLife`; `EnemyPose` ganha `cast`. O motor não muda.

## 4. Tarefas

| ID | Trilha | Arquivos | Pronto quando |
|---|---|---|---|
| B1 | B | `shared/src/run/{map,config}.ts` | 7 lutas fixas, 1 desvio por ilha, vitórias de 35% a 55% |
| A1 | A | `frontend/src/battle/{scene,use-battle}.ts` | a vida só cai quando o ataque acaba |
| A2 | A | `frontend/src/battle/fx/{stage,shows,claims,foe-cast}.ts`, `frontend/src/characters/casts.ts` | os 9 chefes têm número, pose e ataque |
| A3 | A | `frontend/src/run/NotebookPicker.tsx`, `styles/notebooks.css` | gota inteira nas quatro tintas |

## 5. Medido

100 campanhas simuladas por caminho: 48% de vitórias no misto e 55% sempre com o lacaio (SPEC-027: 45% no misto).

Falta o dono jogar.
