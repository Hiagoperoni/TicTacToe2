# SPEC-039 — Vinte chefes e sombras com cor

Pedido do dono em 31/12/2026: "mais alguns iniciais e finais, para fecharmos 20 bosses, lembrando de toda a
customização e animações" e "sombras usando mais a teoria das cores e menos só preto, com um carinho especial para
como elas vão seguindo as ações".

## 1. Quem entra

| Chefe | Etapa | Vida | Golpe | A cada | Aberto por |
|---|---|---|---|---|---|
| Ioiô (`ioio`) | 1 | 150 | `gravity`: as peças de um quadrante caem até o fundo | 4 | Gato |
| Meia sem Par (`meia`) | 1 | 150 | `swap`: troca dois quadrantes de lugar | 4 | Moinho |
| Chiclete (`chiclete`) | 1 | 150 | `stick`: gruda uma peça dele na casa que mais falta a você | 5 | Panela |
| Sombra (`sombra`) | 3 | 630 | `haunt`: a peça sua que mais falta faz vira dela | 5, depois 4 | Troféu |
| Ferro de Passar (`ferro`) | 3 | 680 | `press`: zera as velhas guardadas e a corrente | 4, depois 3 | Bicho Ruim |

Ids novos sempre no fim de `ENEMY_IDS`. Ficam 5 chefes na primeira etapa, 10 na segunda e 5 na última.

## 2. Regras dos golpes novos (`shared/src/battle/strike.ts`)

- `gravity`, `stick` e `haunt` marcam o quadrante dois turnos antes. Fechar o quadrante a tempo faz o golpe errar.
- `stick` nunca fecha trinca dele nem enche o quadrante.
- `haunt` nunca fecha trinca dele com a peça tomada.
- `press` não bate quando não há velha nem corrente. O aviso diz quantas velhas somem: a defesa é gastar antes.

## 3. Cenas

Cada chefe tem retrato em três poses, lacaio e Grande Borrão próprios, objeto de cena, entrada, poder, ataque, dois
golpes levados, derrota com a Dona Ana, vitória dele, sons, cor de peça e textos nos 20 idiomas.

## 4. Vida

Medida com `simulate-map.ts` (§7). Para caber no alvo desceram também Agiota (280), Professora (270) e Bicho Ruim (600).

## 5. Finais

Sombra e Ferro encerram a história com três quadros cada (`pixel/epilogue-art.ts`).

## 6. Sombras

| Regra | Onde |
|---|---|
| **Cor**: violeta puro sobre madeira amarela vira cinza (são opostas). A sombra usa a ameixa, entre as duas, e a borda leva a cor do corpo. | `battle/fx/shade.ts` |
| **Hora**: sol alto faz ameixa, sol baixo faz índigo, lua faz vinho. Uma variável, `--sh`, serve canvas e CSS. | `pixel/sky.ts`, `app/use-applied-prefs.ts` |
| **Corpo**: a sombra verga junto, afina na subida, espalha no baque e some com quem some. O contato tem a largura dos pés. | `battle/fx/troupe.ts` |
| **Clarão**: cada explosão faz uma segunda sombra, do lado contrário, na cor oposta à luz. | `shade.ts` (`opposite`) |
| **Objetos no ar**: a sombra descola quando voam e gruda quando param. | `shade.ts` (`paintDrop`) |
| **Peças e quadrantes**: longe e clara no alto, perto e escura no papel; a da peça tem a tinta da peça. | `battle/fx/moves.ts` |

Nenhuma sombra nova usa preto ou cinza: a cor vem de `rgb(var(--sh) / força)`. `var(--px-night0)` continua valendo
para espessura de painel, que é material e não sombra.

## 7. Medido

`simulate-map.ts 160 player=medium`: **49%** de vitórias (margem de 8 pontos). Contra cada chefe novo o jogador médio
vence: Ioiô 97%, Meia 100%, Chiclete 100%, Sombra 69%, Ferro 56%. Os finais antigos: Espelho 69%, Autor 86%, Bicho
Ruim 55%.

## 8. Falta

O dono jogar contra os cinco e olhar as sombras de dia e à noite. Revisão nativa das traduções.
