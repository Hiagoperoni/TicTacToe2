# SPEC-038 — Mapa direto e o brilho da próxima jogada

Pedido do dono em 31/12/2026: os borrões deixavam a História longa e difícil, e a tela não mostrava bem onde jogar.
O número 037 está em uso no PR #60.

## 1. Pedidos

| Pedido | Resposta |
|---|---|
| "uma luta, uma loja, boss, uma loja" até o último chefe, "mais dinâmico e menos difícil" | §2.1 e §2.2 |
| "o indicativo de onde será a próxima jogada e onde devo jogar, um brilho rodando, com a estética do game" | §2.3 |

## 2. O que muda

### 2.1 Mapa

| Etapa | Antes | Agora |
|---|---|---|
| 1 | Borrão → loja → chefe → loja | igual |
| 2 | Grande Borrão → desvio → chefe → loja | Borrão → loja → chefe → loja |
| 3 | Borrão → Grande Borrão → desvio → chefe | Grande Borrão → loja → chefe |

- São sempre 6 lutas e 5 lojas (eram de 7 a 9 lutas e de 3 a 5 lojas). A escolha da ilha continua; o desvio só existe nas páginas em branco (a SPEC-041 tirou também de lá).
- O Grande Borrão aparece uma vez, antes do chefe final. Desde a SPEC-040 ele não mostra mais o poder do chefe: a surpresa fica para a luta dele.
- Sem Grande Borrão na etapa 2, quem paga o ouro da ilha é o chefe (regra que já existia).
- A campanha vale 4 páginas lidas, e não 5: é uma luta de página a menos.
- História salva mantém o mapa com que começou.

### 2.2 Vida

Agiota 350 → 310, Professora 330 → 290, Espelho 920 → 800, Bicho Ruim 740 → 660. Grande Borrão da última etapa 440 → 380.

### 2.3 Brilho (`ui/`, `styles/beacon.css`)

| Sinal | Forma | Cor |
|---|---|---|
| Onde você joga agora | faísca que dá a volta na moldura do quadrante | dourado |
| Jogada livre | a mesma faísca em cada quadrante aberto, todas no mesmo passo (pedido do dono em 31/12/2026; antes era uma só, em volta do tabuleiro inteiro) | dourado |
| Vez do outro lado | a mesma faísca no quadrante em que ele vai jogar | a da peça dele |
| Para onde o seu lance manda o outro | tracejado que anda (substitui o parado da SPEC-007 R7.7) | a da peça dele |

- Anda em quadros, como o resto do jogo: 12 pinturas por segundo.
- Movimento reduzido: moldura inteira acesa, parada. É decoração (`aria-hidden`); a dica escrita continua dizendo o quadrante.

## 3. Contrato

Nada novo em `shared/src/contracts`. O tabuleiro ganha `data-turn` (`x`/`o`) e `data-waiting`.

## 4. Tarefas

| ID | Trilha | Arquivos | Pronto quando |
|---|---|---|---|
| B1 | B | `shared/src/run/{map,config}.ts` | mapa da §2.1 com teste; jogador médio vence perto de metade |
| A1 | A | `frontend/src/ui/{board,quadrant}.tsx`, `frontend/src/styles/beacon.css` | os quatro sinais da §2.3 com teste |

## 5. Medido

`simulate-map.ts 130 player=medium`: **53%** de vitórias (margem de 9 pontos); a SPEC-036 media 40%.
Com o mapa novo e a vida antiga, eram 45%.

## 6. Falta

O dono jogar e dizer se a duração e a dificuldade ficaram boas.
