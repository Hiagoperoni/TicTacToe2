# SPEC-029 — Dano e derrota de cada chefe

Pedido do dono em 25/12/2026: "quero uma animação personalizada pra cada "morte" de boss e pra cada um recebendo dano".

## 1. Antes

O dano só sacudia o retrato, igual para todos. A derrota era o mesmo tremor no meio do tabuleiro, mudando o jeito de se despedaçar.

## 2. O que muda

O desenho do inimigo é cortado em partes (chapéu, ponta, asas, cabo), e cada parte tem o próprio caminho (`fx/skit.ts`).

| Chefe | §2.1 Levando dano | §2.2 Derrota | O que sobra |
|---|---|---|---|
| Aprendiz | a ponta quebra e voa; ele vibra | é apontado até o toco | o toco tombado |
| Moinho | as pás giram ao contrário e a torre balança | as pás disparam e se soltam; a torre desmorona | as pás caídas |
| Agiota | a cartola pula e caem moedas | incha de ouro e estoura em chuva de moedas | a cartola |
| Apressado | achata e quica como bola | fura e dispara pela tela, murchando | um respingo |
| Espelho | trinca, pisca e solta cacos | racha em três avisos e estoura | o cabo |
| Traça | rodopia soltando pó | gira em volta da luz e pega fogo | as asas |
| Carteiro | o quepe voa e as cartas escapam | é dobrado num envelope, carimbado e despachado | o quepe |
| Professora | rola pela mesa e volta | três mordidas até o caroço | o caroço tombado |
| Autor | a pena salta e a tinta espirra | a borracha o apaga linha por linha | a pena |
| Grande Borrão | racha ao meio e se junta | incha, parte em dois e cada metade derrete | nada |
| Lacaio | treme como gelatina | vira poça | nada |

### 2.3 Regras

- **Dano**: dura o mesmo que a conta já ficava na tela (0,95 s), então a luta não fica mais lenta. O inimigo salta para o lado do tabuleiro, sem tapar a barra de vida. O tamanho, os pedaços e o tremor crescem com o dano, até o golpe que tira um quarto da vida.
- **Derrota**: 2,2 s de número e 1,4 s de desfecho para chefe e Grande Borrão; 0,85 s e 0,9 s para lacaio. Tocar no tabuleiro pula.
- O dano da Borracha, que cai no lance do inimigo, só solta pedaços do retrato.
- Movimento reduzido: nada disso toca.
- É decoração: `aria-hidden`; quem narra é o avisador.

## 3. Contrato

`Skit` = `parts(sprite)` + `frames(spot)`, um caminho por parte, + `show`, a poeira e os tremores. `hurtOf` e `deathOf` escolhem pelo
inimigo e pelo posto. `Scene` e `BattleOptions` ganham `brief`. O motor e os textos não mudam.

## 4. Tarefas

| ID | Trilha | Arquivos | Pronto quando |
|---|---|---|---|
| A1 | A | `frontend/src/battle/fx/{skit,hurts}.ts` | 9 chefes, Grande Borrão e lacaio com dano próprio |
| A2 | A | `frontend/src/battle/fx/{death-kit,deaths,deaths-2}.ts` | os mesmos com derrota própria |
| A3 | A | `frontend/src/battle/fx/BattleFx.tsx`, `battle/{scene,use-battle}.ts` | as cenas tocam na ordem e respeitam o movimento reduzido |

## 5. Falta

O dono jogar e dizer se a derrota do chefe, de 3,6 s, está no tempo certo.
