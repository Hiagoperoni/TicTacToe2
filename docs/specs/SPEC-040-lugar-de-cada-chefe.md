# SPEC-040 — O lugar de cada chefe

Pedidos do dono em 31/12/2026: "customizasse cada mapa de chefe, tanto o mapa da ilha, quanto o mapa para ganhar do
chefe, trazendo elementos dele"; derrotas do Apressado e do Espelho que se notem; no Gato, "tire um novelo de lã da
bolsa e jogue pro gato buscar"; prévias "de acordo com o poder indicado", com mais ênfase no botão; "não quero que os
borrões tenham os poderes dos boss, deixe a surpresa pro boss".

## 1. O que não muda

Regras do jogo da velha, vida e golpes dos chefes, preços e itens.

## 2. O que muda

### 2.1 Ilha (`pixel/places/`)

Cada chefe tem um `Place`: contorno da costa, chão, estampa, mar, cor da trilha, mesa, moldura e quatro enfeites.

- `places.ts` são só dados; `place-art.ts` transforma em desenho; `decor.ts` guarda os enfeites de 16×16.
- Na escolha, as duas ilhas já aparecem com o contorno, a estampa e dois enfeites do dono. A trancada segue coberta de tinta.
- Dentro da ilha, o mar também é do chefe. Os enfeites nunca ficam em cima dos pontos nem da trilha; o que não cabe não entra.

### 2.2 Luta

- A mesa ganha a toalha do lugar (chão e estampa da ilha), a parede na cor dele e os enfeites no dobro do tamanho, só
  onde não há tabuleiro nem painel. À noite, a mesma mesa um tom de sombra abaixo.
- A moldura do tabuleiro usa `--frame-a` e `--frame-b` do lugar.
- No celular em pé não sobra mesa: dois enfeites moram nos cantos de baixo da moldura, fora das casas.
- Vale também para os Borrões da ilha: eles moram lá.

### 2.3 Derrotas (`battle/fx/deaths-6.ts`)

- Apressado: ela dá corda demais, a mola estoura e ele dorme.
- Espelho: ele copia cada gesto dela, até o golpe; o vidro cai e ela se ajeita na moldura vazia.
- Gato: ela tira um novelo da bolsa, balança e joga. Ele corre atrás, volta com o novelo e deixa no pé dela.
- Moinho, Borrão e Grande Borrão: refeitas na SPEC-041.

### 2.4 Borrões sem poder de chefe

Borrão e Grande Borrão não têm golpe especial nem o cofre do Agiota ou a correção da Professora. Têm uma mania, que só
mexe na Força do golpe que fecha:

| Mania | Dobra | Corta pela metade |
|---|---|---|
| `slant` | trinca diagonal | trinca reta |
| `corner` | quadrante de canto | quadrante central |
| `late` | do 2º quadrante fechado em diante | o primeiro |
| `quick` | 4 casas vazias ou mais | 1 casa vazia ou nenhuma |

O primeiro Borrão da história não tem mania. Isto troca o que a SPEC-038 dizia do Grande Borrão e tira as manias que
eram golpe de chefe (casco, poça e cola).

### 2.5 Prévia

- O filme joga o mesmo lance duas vezes: SEM (curto, só o resultado) e COM. A etiqueta em cima do tabuleiro e a
  comparação dizem qual das duas está no palco. Em melhoria, os nomes são Agora e Depois.
- Na passada COM, o lugar que faz o item valer fica aceso (`Demo.clue`) e o medidor que ele lê aparece (`Demo.gauge`).
- Quando o item age, o desenho dele salta no quadrante com o ganho, e esse quadro fica mais tempo.
- Cada relíquia tem o seu próprio tabuleiro. O motor da luta continua fazendo a conta.

### 2.6 Botão da prévia

Botão de verdade na carta: azul, contorno, seta dourada, 44px de altura. Quem compra continua sendo só o botão do preço.

## 3. Como conferir

- `/?lab=mapa` (e `&pares`), `/?lab=previa&card={"kind":"relic","id":"lupa"}` e `/?lab=loja`, em desenvolvimento.
- Testes: `tests/pixel/places.test.ts`, `tests/run/preview/`, `shared/tests/run/map.test.ts`, `shared/tests/battle/hazards.test.ts`.
- `simulate-map.ts 160 player=medium`: o jogador médio venceu 50% (antes, 49%).

## 4. Falta

O dono jogar e aprovar.
