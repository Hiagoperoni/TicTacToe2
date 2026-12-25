# SPEC-030 — Chefes, história e a loja que mostra

Pedido do dono em 25/12/2026: três críticos com persona de jogador (Balatro, roguelikes de personagem, celular)
jogam o jogo e reclamam; o que eles apontarem é corrigido, e eles jogam de novo até não sobrar crítica
relevante. O dono juntou pedidos próprios ao longo do trabalho (§1). Ficam como estão: o mapa, o nome da
Dona Ana e o pixel art. O online fica de fora.

## 1. O que o dono pediu

| Pedido | Onde |
|---|---|
| Trocar as cartas da loja troca também os tipos | §2.1 |
| Prévia animada do que cada item faz | §2.2 |
| Animação fluida, com luz, impacto e interação com o tabuleiro; marcas só de quem causaria dano | §2.3 |
| Seis chefes novos, todos com vitória e derrota próprias; a Dona Ana em cena | §2.4 e §2.5 |
| Atalho para testar as cenas em desenvolvimento | §2.6 |
| Sons: explosão, corte, balanço, vento, moeda | §2.7 |
| História, diálogos com os chefes, humor levemente ácido | §2.8 |
| Relógio do Apressado, sol e lua na hora real | §2.9 |

## 2. O que muda

### 2.1 Loja que troca de verdade

Trocar as cartas sorteia bancas novas: a troca nunca repete o conjunto de tipos que estava à mostra.

### 2.2 Prévia

Tocar na carta abre a prévia; comprar é outro botão. A demonstração é jogada no motor de verdade
(`run/preview/demos.ts` monta a posição, `film.ts` corta em quadros), então o que se vê é o que o item faz. Embaixo, uma
comparação só: sem e com o item, na sua montagem quando ela já tem poderes. Movimento reduzido mostra o último quadro.

### 2.3 Cenas e marcas

- Os atores são desenhados em canvas, com luz, sombra e deformação (`battle/fx/{troupe,Puppet,raster}`).
- Bomba, fogo, rasgo e tinta deixam marca leve no tabuleiro até o fim da luta (`fx/scars.ts`). Jogada comum não marca.
- **Cadeado** tranca um quadrante aberto por 2 rodadas; **Bombinha** esvazia um quadrante e causa 20 por peça.
- Quadrante trancado é regra do domínio: ver [ADR-021](../adr/ADR-021-quadrante-trancado-e-luta-por-acoes.md).

### 2.4 Quinze chefes

Cada um tem entrada, golpe comum, poder, dano, vitória e derrota próprios. A mira do poder trava dois turnos
antes (o Carteiro, um): fechar o quadrante mirado faz o golpe errar. Se foi o
próprio chefe que fechou, ele mira outro. O Carteiro não erra: troca de
endereço. Se o chefe fecha o marcado no próprio lance do golpe, acerta outro sem aviso (raro; fica para depois).

| Chefe novo | Poder |
|---|---|
| O Gato | empurra uma peça para o quadrante ao lado |
| A Panela de Pressão | marca um quadrante e o explode dois turnos depois |
| O Diário | tranca um quadrante |
| O Branco | esconde as peças de um quadrante |
| O Troféu | brilha: o seu próximo golpe vale metade |
| O Bicho Ruim (último) | recupera metade da vida que o seu último golpe tirou |

Relíquias novas: Papel-carbono, Compasso, Tesoura, Mata-moscas, Caneta-tinteiro e Rabisco. Lacaios podem ter uma mania:
Casca grossa, Poça, Grude ou Só na diagonal; mapa, ajuda e começo da luta avisam qual é. A Dona Ana tem corpo inteiro: fecha o quadrante, usa a técnica, apanha e
comemora em cena, e cada passiva entra na conta com gesto próprio.

### 2.5 Vitória e derrota

A Dona Ana acaba com cada chefe usando o ponto fraco dele, e cada chefe comemora do seu jeito quando ela perde. A
Professora virou uma maçã mordida; o Apressado, um despertador.

### 2.6 Bancada de cenas (só em desenvolvimento)

`/?lab` toca qualquer cena de qualquer inimigo (`foe`, `rank`, `scene`, `pace`); `/?lab=art` mostra todos os desenhos;
`await lab.sheet('agiota', 'chefe perde')` no console monta a cena quadro a quadro. Não entra no jogo publicado. Cena que falha
some sem parar a luta (`fx/Safe.tsx`).

### 2.7 Sons

Ruídos feitos na hora por receita, sem arquivo (`audio/foley-recipes.ts`), marcados no tempo de cada cena (`fx/score.ts`). Volume em
quatro degraus.

### 2.8 História e progresso

- O caderno era do Bento, irmão da Dona Ana. Cada chefe vencido devolve uma página de memória dele; três finais.
- Conversa em balões antes, durante e depois da luta; nenhuma pede toque. Seu Clipe cuida da loja.
- Apresentação do chefe em 2,2 s, pulável. Álbum com memórias, relíquias e técnicas.
- Chefe tem segunda página: o golpe que passaria da metade da vida para em um quarto dela, e a sobra vira Velhas. O poder
  dele sai no lance seguinte, com alvo mirado de novo. Só um golpe de uma vez e meia a vida toda rasga as duas páginas.
- Ilha perigosa paga +6 de ouro no Grande Borrão ou, onde não há um, no chefe. O Grande Borrão joga no nível casual nas duas
  primeiras etapas e no competitivo na última.
- Trocar as cartas não tira a cura de quem está ferido nem as Novidades de quem tem espaço.

### 2.9 Conforto

- Luta salva a cada ação: fechar no meio não perde nem desfaz nada.
- Apontar uma casa mostra quanto ela vai doer. Toque fora do lugar diz onde jogar.
- Tela que quebra mostra uma saída (`app/Rescue.tsx`), com a história salva.
- O tabuleiro não muda de tamanho no meio da luta: o painel de recados tem altura fixa e rola.
- Celular deitado a partir de 560 px de largura tem três colunas na luta, mapa com ficha à vista e balcão da loja numa linha.
- Texto grande, ritmo rápido, treino também em Como jogar.
- O sol cruza a janela das 6 às 18 e a lua das 18 às 6, na fase do dia; luz e sombras acompanham. Só o relógio do
  aparelho, sem pedir localização. A aparência ganha "Pela hora". Os ponteiros do Apressado marcam a hora.

## 3. Contratos

- `TechniqueId` + `lock`, `bomb`; `StrikeKind` + `paw`, `bomb`, `lock`, `blank`, `shine`, `redo`; `QuirkId`; `Timed`.
- `EnemyId` ganha seis, sempre no fim (é a ordem do salvamento).
- `BattleAction[]`: a luta salva. `GameState.sealed`: quadrantes fora do jogo por um tempo.
- `UserPreferences` + `volume`, `textSize`, `HitPace 'fast'`, `ThemeChoice 'auto'`.
- `Sky { at, moon }`: `skyAt(date)` é puro; os desenhos recebem o céu e, sem ele, usam o meio-dia.

## 4. Tarefas

| ID | Trilha | Arquivos | Pronto quando |
|---|---|---|---|
| B1 | B | `shared/src/battle/{engine,hazards,strike,replay}.ts` | poderes, trancas e luta refeita por ações com teste |
| B2 | B | `shared/src/run/{config,stalls}.ts`, `scripts/simulate-{map,foes}.ts` | §5.2 |
| A1 | A | `frontend/src/run/preview/`, `run/{Shop,ShopCard,Counter,Bag}.tsx` | toda carta tem filme, e o filme bate com a conta |
| A2 | A | `frontend/src/battle/fx/`, `characters/` | 15 chefes com seis cenas próprias |
| A3 | A | `frontend/src/audio/{foley,foley-recipes}.ts` | toda cena tem trilha |
| A4 | A | `frontend/src/story/`, `run/Album.tsx` | 15 memórias, 3 finais, falas por chefe |
| A5 | A | `frontend/src/pixel/{sky,heavens,lights,attic}.ts` | §2.9 com teste |

## 5. Aceite

1. Críticos sem crítica relevante na última rodada, ou o que sobrou está listado em §6.
2. Um robô cuidadoso vence perto de metade das campanhas na primeira tinta (48% em 300) (`simulate-map.ts`); a meta era de 25% a 40% e
   subiu depois que os críticos bateram numa parede na etapa 2. As outras tintas apertam. Um chefe sozinho, com vida
   cheia e a sacola da etapa, cai em pelo menos 75% das vezes (`simulate-foes.ts`).
3. Testes, tipos, limites e textos verdes; 20 línguas completas.
