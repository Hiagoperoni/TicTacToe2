# SPEC-026 — Tutorial da História, uma lição por vez

- **Status**: implementada; falta o dono jogar do começo (§5)
- **Origem**: pedido do dono em 23/12/2026
- **Depende de**: SPEC-014 a SPEC-024 (luta, loja, mapa e combo), ADR-017 (idiomas e acessibilidade)

## 1. O que o dono pediu

Tutorial na História para quem começa: na partida, na loja e no mapa. Bem explicado, com vários passos, mas sem despejar muita informação de uma vez.

## 2. O que muda

### 2.1 Como é uma lição
Dona Ana aparece num recado com título, uma ou duas frases e, quando ajuda, um desenho da jogada. A tela escurece, menos a parte explicada. Dentro dela, a casa ou o quadrante que importa fica marcado. O jogo espera: a lição só aparece na vez do jogador.

### 2.2 Quais e quando
Cada uma aparece uma vez, quando a situação acontece pela primeira vez. A ordem abaixo é a prioridade.

| Onde | Lições | Aparecem |
|---|---|---|
| Mapa | objetivo; caminho | na primeira chegada |
| Mapa | escolha da ilha | quando há uma ilha perigosa |
| Mapa | vida; ouro; chefe | depois da primeira luta; o chefe, quando é o próximo |
| Luta | nove jogos da velha; trinca; **treino da regra do quadrante** (§2.5) | antes do primeiro lance |
| Luta | uma jogada leva à outra | na primeira resposta do inimigo que manda o jogador a um quadrante |
| Luta | conta do dano; vida perdida; Deu Velha | logo depois de acontecer |
| Luta | golpe especial; técnica; relíquia | quando o inimigo ou o jogador tem |
| Luta | falta uma; bloquear; Execução; corrente; jogada livre | quando dá para fazer |
| Loja | a loja; relíquias e técnicas | na primeira visita |
| Loja | seus poderes | com a primeira relíquia |
| Loja | juros; folhas; troca de cartas | nas compras e visitas seguintes |

### 2.3 Parcelas
- No máximo **duas** ao chegar no mapa ou na loja, **três** antes do primeiro lance (a terceira é o treino) e **uma** por jogada ou compra.
- O recado fica ao lado do que explica, sem cobrir, quando há lugar. Se foi preciso rolar a tela, ela volta para onde estava.

### 2.4 Pular e rever
- "Pular tutorial" em toda lição encerra todas, menos o treino da regra do quadrante (§2.5): ele aparece antes do primeiro lance mesmo assim. Esc fecha só a atual.
- Na escolha do caderno, "Rever o tutorial" recomeça.
- O que já foi visto fica no aparelho, em `ttt2:lessons:v1`. Quem já jogava também vê as lições uma vez.
- "Como jogar", na entrada, continua com as regras do jogo clássico.

### 2.5 Treino da regra do quadrante
Pedido do dono: "onde você joga é a próxima jogada do adversário" é a regra mais importante e precisa da melhor explicação. Por isso ela é jogada, não lida. Num tabuleiro de treino, em quatro rodadas:

1. O jogador joga na casa marcada, e uma seta sai dela até o quadrante para onde o inimigo vai.
2. O inimigo responde, a seta mostra para onde ele mandou o jogador, e o jogador joga lá.
3. "Mande o inimigo para o centro." A casa errada não vira peça: a seta vermelha mostra para onde ela mandaria.
4. "Não mande o inimigo para o quadrante em que falta uma peça para ele fechar."

- Na luta, a lição "uma jogada leva à outra" usa a mesma seta, da casa do inimigo ao quadrante do jogador. Se um golpe trocou o destino, ela espera outro lance.
- "Pular treino" ou Esc fecham só o treino. Em "Como funciona", na luta, "Treinar a regra do quadrante" abre de novo.
- Quem já tinha visto as outras lições vê o treino uma vez, na próxima luta.
- Com teclado, o foco vai ao tabuleiro quando é hora de jogar e ao botão quando é hora de seguir. O leitor de tela ouve o destino de cada casa.

## 3. Contratos

```ts
interface Lesson { readonly id: LessonId; readonly target?: string; readonly mark?: string; readonly to?: string }
battleLessons(moment: BattleMoment): readonly Lesson[]
mapLessons(run: RunState, view: MapView): readonly Lesson[]
shopLessons(run: RunState): readonly Lesson[]
playTraining(now: Training, move: Move): Training
nextTraining(now: Training): Training
```

Funções puras em `lessons/lessons.ts`; `Coach` escolhe a primeira ainda não vista. Lição nova = um id, a condição e os textos `lesson.<id>.title` e `.text` nas 20 línguas.

## 4. Tarefas

| Trilha | Tarefa | Pronto quando |
|---|---|---|
| A | condições das lições | testes de cada momento |
| A | recado, luz e lugar | testes de limite, foco, pular e posição |
| A | treino e seta | testes do roteiro, do foco e do caminho inteiro |
| A | textos | 20 línguas sem corte em 375×667 e 812×375 |
| B | nenhuma | regras e servidor não mudam |

## 5. Falta

- O dono jogar a História do começo e dizer se alguma lição sobra ou falta.
- Revisão nativa dos textos novos.
