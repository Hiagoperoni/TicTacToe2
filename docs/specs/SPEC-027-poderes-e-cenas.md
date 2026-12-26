# SPEC-027 — Poderes que mudam o jogo e cenas da luta

- **Status**: implementada; falta o dono jogar (§5)
- **Origem**: pedido do dono em 23/12/2026
- **Depende de**: SPEC-014 a SPEC-024 (luta, loja e mapa), ADR-017 (idiomas e acessibilidade)
- **Substitui**: o `rotate` de 90° da SPEC-014 §2.4 e da SPEC-015 §2.1, e o movimento das técnicas da SPEC-014 I17

## 1. O que o dono pediu

- Poderes com impacto. Girar 90° não mudava nada: toda trinca continuava trinca. Pedido: mover as peças uma casa, bagunçar, no jogo pequeno e no grande. Mais cinco poderes.
- Animações melhores no campo: peças que levantam, caem com impacto e fazem poeira.
- Destaque quando um poder é usado.
- Golpe e derrota próprios de cada chefe, com os elementos dele.

## 2. O que muda

### 2.1 Técnicas

| Id | Nome | Efeito | Alvo |
|---|---|---|---|
| `rotate` | Giro | as peças andam uma casa em volta do centro (**mudou**) | quadrante aberto |
| `invert` | Inversão | troca X por O | quadrante aberto |
| `swap` | Permuta | dois quadrantes trocam de lugar | dois quadrantes |
| `shuffle` | Bagunça (**nova**) | espalha as peças; a prévia mostra onde caem | quadrante aberto |
| `gravity` | Queda (**nova**) | as peças caem ao fundo da coluna | quadrante aberto |
| `carousel` | Carrossel (**nova**) | os oito quadrantes de fora andam uma posição, com o dono | nenhum |
| `tear` | Rasgo (**nova**) | arranca um quadrante fechado e deixa um em branco | quadrante fechado |
| `detour` | Atalho (**nova**) | escolhe em que quadrante aberto jogar neste turno | quadrante aberto |

- Técnica que completa trinca sua **fecha o quadrante e fere**, como uma jogada: soma corrente, e o lance seguinte do mesmo turno não a derruba. Se completa trinca do inimigo, você perde vida. Se completaria as duas, é ilegal.
- A Bagunça é sorteio com semente tirada da posição: a mesma posição dá sempre o mesmo resultado.
- Cabem **três técnicas diferentes**. A loja não oferece a quarta.
- O caderno Receitas continua com as três primeiras. Run salva antes desta SPEC continua valendo.

### 2.2 Golpes
Nenhum golpe completa trinca ou linha, de ninguém.

| Chefe | Golpe |
|---|---|
| Aprendiz | **novo**: a cada 4 turnos tropeça e bagunça um quadrante |
| Moinho | **mudou**: gira as peças do quadrante em que mais atrapalha; se você tem dois quadrantes em linha e girar o tabuleiro desfaz a linha, gira o tabuleiro inteiro. Vida de 360 para 290 |
| Espelho | copia qualquer uma das oito. Rasgo vira apagar o seu último quadrante; Atalho vira trocar o seu destino |
| Outros | iguais |

### 2.3 Roteiro
Cada ação toca em ordem: poder (`banner` → `cast` → `act`), conta do golpe e, se o inimigo caiu, a derrota.

- `banner`: faixa com o desenho e o nome do poder. `cast`: ainda a posição de antes. `act`: a de depois, caindo.
- A vida, a frase do golpe, as lições e as janelas esperam a cena. Nenhum poder passa de 3,1 s.
- Tocar no tabuleiro pula uma parte de cada vez.
- A marca do último lance acompanha a peça que andou.

### 2.4 No campo
- Peças e quadrantes levantam, andam no ar, caem, amassam e soltam poeira. Quadrante fechado carimba com peso e o tabuleiro treme.
- Toda peça jogada solta um pouco de poeira. O dano voa do quadrante até o inimigo; a vida perdida voa até a Dona Ana.

### 2.5 Golpe de cada chefe

| Chefe | Nome | Cena |
|---|---|---|
| Aprendiz | Tropeço | atira uma bola de papel, que quica |
| Moinho | Ventania | as pás giram cada vez mais rápido sobre o alvo |
| Agiota | Cobrança | o cofre balança e puxa as suas moedas |
| Apressado | Correria | o despertador cai, toca e foge |
| Espelho | Reflexo | o espelho cobre o alvo, brilha e se parte |
| Traça | Mordida | voa até a peça e morde três vezes |
| Carteiro | Entrega errada | o envelope plana e carimba o quadrante |
| Professora | Caneta vermelha | risca o quadrante quando você repete a jogada |
| Autor | Apagão | a borracha esfrega até sumir com o quadrante |

### 2.6 Derrota
O chefe vai ao centro, treme três vezes e se desfaz com as próprias cores e os seus pedaços: o Agiota estoura em moedas, o Espelho cai em cacos, o Apressado vira riscos, o Autor é apagado. Lacaio e miniboss escorrem como tinta.

### 2.7 Acessibilidade
- As cenas são decoração (`aria-hidden`); o avisador narra o poder e o golpe.
- Movimento reduzido: só a faixa, parada. Sem partículas, sem tremor e sem cena de derrota.

## 3. Contratos

```ts
type TechniqueId = 'invert' | 'rotate' | 'swap' | 'shuffle' | 'gravity' | 'carousel' | 'tear' | 'detour'
type StrikeKind = … | 'shuffle'
applyTechnique(game: GameState, use: TechniqueUse): GameState | null
cellOrigins(game: GameState, use: TechniqueUse): readonly number[] | null   // de onde vem cada casa
boardOrigins(use): readonly number[] | null                                 // de onde vem cada quadrante
beatsOf(battle: BattleState, side: 'mine' | 'boss', before: GameState, still: boolean): readonly Beat[]
```

Chefe novo = uma entrada em `PROP`, `ACTS`, `ELEMENT` e `FALLS` (`battle/fx/`) e o texto `power.<id>` nas 20 línguas.

## 4. Tarefas

| Trilha | Tarefa | Pronto quando |
|---|---|---|
| B | técnicas, dano ao fechar e limite de três | `tests/battle/powers.test.ts` e `tests/run/shop.test.ts` |
| B | golpes e equilíbrio | nenhum golpe completa trinca; vitória simulada a até 5 pontos da anterior |
| A | roteiro e cenas | `tests/battle/scene.test.tsx` |
| A | textos e desenhos | 20 línguas; 5 ícones; 6 objetos |

Equilíbrio medido em 100 campanhas simuladas: compra variada 45% de vitórias (antes 50%); quem prioriza técnicas 60% (antes 63%).

## 5. Falta

- O dono jogar e dizer se alguma cena cansa ou se algum poder ficou forte demais.
- Revisão nativa dos textos novos.
