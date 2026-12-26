# SPEC-019 — Quatro chefes novos e caminho sorteado

Fonte: pedido direto do dono (23/12/2026) ·
[ADR-015](../adr/ADR-015-campanha-roguelike-como-foco-do-produto.md) ·
[ADR-016](../adr/ADR-016-historia-do-caderno-e-chefes-com-regra-propria.md) ·
emenda [SPEC-017](SPEC-017-dona-ana-e-chefes.md) e [SPEC-018](SPEC-018-cadernos-tintas-e-paginas-em-branco.md)

Status (23/12/2026): **Aprovada e implementada.** Falta o dono jogar 3 runs (§7). Diferenças do plano na §10.

Objetivo: fazer duas runs seguidas terem adversários diferentes. Todo número é ponto de
partida (§5.2).

## 1. Por que chefes, e não mais mecânicas

Nas partidas de crítica da SPEC-018 (§10.2), o que mais se repetiu foi o **caminho**: toda
run enfrenta os mesmos cinco, na mesma ordem. Cadernos, tintas e loja mudam o que você
leva, mas não o que você encontra.

Mecânica nova pesa em toda luta. Já são 3 técnicas, 11 relíquias, corrente, Velha, juros,
7 cadernos e 6 tintas. Um chefe novo só pede que se aprenda uma regra, na luta dele, e ela
vem avisada. Por isso esta SPEC não cria relíquia, técnica nem recurso.

| Requisito | Pedido do dono | Critério |
| :- | :- | :- |
| R19.1 Quatro chefes com poder próprio | "mais 4 boss com […] desafios e skills únicas" | §2.2, I1 a I4 |
| R19.2 Imagem e história | "com imagem, história" | §2.4, §2.5, I7 |
| R19.3 Runs diferentes | "diversos caminhos" | §2.1, I5, I6 |

## 2. Regras

### 2.1 Caminho sorteado

A luta 1 é sempre O Aprendiz. Cada uma das outras tem **dois inimigos possíveis**; a
semente escolhe um. São 16 caminhos.

| Luta | Hoje | Novo |
| -: | :- | :- |
| 1 | O Aprendiz | — |
| 2 | O Moinho | **A Traça** |
| 3 | O Agiota | **O Carteiro** |
| 4 | O Apressado | **A Professora** |
| 5 | O Espelho | **O Autor** |

- O percurso mostra os cinco desde o começo: dá para comprar pensando neles.
- O novo entra no sorteio **depois da primeira vitória sobre o par dele**. Quem nunca
  venceu O Espelho continua com o caminho atual, que ensina na ordem certa.
- Na run seguinte à abertura, o novo vem com certeza. Depois, a chance é igual.
- Nas páginas em branco, o sorteio usa todos os já abertos, menos O Aprendiz.

### 2.2 Os quatro chefes

Todos avisam antes: o que farão, onde e em quantos turnos.

**A Traça** (luta 2, 220 de vida, IA `casual`). A cada 4 turnos, **come uma peça sua**.

- Alvo: no quadrante aberto em que você está mais perto de fechar, a peça que mais falta
  faria. A peça marcada aparece com a borda roída.
- A casa volta a ficar vazia; qualquer um pode jogar nela.
- *O que faz pensar:* deixar uma trinca pronta "para depois" custa caro.
- *Resposta:* fechar antes, ou montar outra ameaça maior para servir de isca.

**O Carteiro** (luta 3, 300 de vida, IA `casual`). A cada 3 turnos, **troca o endereço**:
em vez do quadrante que o lance dele indicou, você joga no que está no envelope.

- O envelope mostra o quadrante desde o turno anterior. É o aberto em que você tem menos
  peças. Se ele fechar antes, o Carteiro escolhe outro na hora.
- *O que faz pensar:* é o único que mexe na regra de envio, o coração do jogo.
- *Resposta:* você sabe onde vai jogar, então prepare aquele quadrante.

**A Professora** (luta 4, 380 de vida, IA `competitivo`). **Não aceita resposta repetida**:
fechar do mesmo jeito que no golpe anterior causa metade do dano.

- Jeitos: reta, diagonal e dupla. A Execução nunca é cortada.
- O placar mostra o tipo "já corrigido". A conta mostra o passo "Repetida ÷2".
- Não tem golpe por turnos: a regra vale a luta toda.
- *O que faz pensar:* builds de um golpe só, como Esquadro com Caligrafia, precisam variar.
- *Resposta:* alternar. Uma reta fraca "limpa" a diagonal forte.

**O Autor** (luta 5, 850 de vida, IA `casual`, depois `competitivo`). A cada 5 turnos (4 a
partir do 2º tabuleiro), **apaga o último quadrante que você fechou**.

- O quadrante volta vazio e aberto. O dano já causado fica.
- O alvo fica marcado e muda na hora em que você fecha outro. Se você não fechou nenhum
  neste tabuleiro, o golpe falha.
- *O que faz pensar:* a linha grande, que dá a Execução, pode ser desfeita na véspera.
- *Resposta:* fechar por último um quadrante que não faz falta. Reabrir também é chance de
  bater de novo no mesmo lugar.

### 2.3 Com as outras regras

| Regra | Efeito |
| :- | :- |
| Tinta Roxa e páginas em branco | adiantam os golpes por turno; na Professora, repetir causa um terço |
| Corrente | Traça e Autor não quebram |
| Velha | peça comida e quadrante apagado não dão nem tiram Velha |
| Borracha (relíquia) | quadrante apagado pelo Autor não é empate: não causa dano |

### 2.4 História

O caderno tem dono. A Traça come as páginas, o Carteiro traz recados de alguém, a
Professora corrige o que ele escreveu, e O Autor é quem segura a caneta. Vencê-lo sugere
que o Campeão da lenda e O Autor se conheciam, e deixa o gancho para o Bicho Ruim (Ato 3).

| Inimigo | Antes | Depois de vencer |
| :- | :- | :- |
| A Traça | Um barulhinho de papel roído vem do canto da página. | "Xô! Isso aqui é de família." |
| O Carteiro | "Carta para a senhora. O endereço quem decide sou eu." | No envelope vazio, uma letra: "Continue". |
| A Professora | "De novo a mesma resposta, Ana?" | "Nota dez. Com louvor", ela resmunga. |
| O Autor | A caneta para no ar. "Eu não escrevi esse final." | "Então escreva outro", diz Dona Ana. |

### 2.5 Personagens

Pixel art 24×24 em código, 2 poses (normal e atingido), no padrão da SPEC-017 §2.5. As
amostras vão para aprovação antes de entrarem no jogo.

| Inimigo | Desenho | Luz da cena |
| :- | :- | :- |
| A Traça | mariposa gorda de asas de papel pautado, com uma mordida na borda | areia |
| O Carteiro | envelope de pernas finas, quepe azul e selo no lugar do olho | azul-marinho |
| A Professora | maçã de óculos e coque, com caneta vermelha atrás da orelha | vermelho-escuro |
| O Autor | mão enluvada saindo de um tinteiro, com um olho no punho da manga | roxo |

## 3. Contratos TypeScript

```ts
// contracts/battle.ts
export type StrikeKind = 'none' | 'rotate' | 'invert' | 'rush' | 'echo' | 'nibble' | 'redirect' | 'erase';

/** O que o golpe fará. Substitui `TechniqueUse | null` em `strikePlan` e no evento `strike`. */
export type StrikePlan =
  | TechniqueUse
  | { readonly id: 'nibble'; readonly board: number; readonly cell: number }
  | { readonly id: 'redirect'; readonly board: number }
  | { readonly id: 'erase'; readonly board: number };

// ScoreStep.source ganha 'repeat'
// BattleConfig ganha:
//   readonly repeatFactor: number;              // 1 = sem efeito; a Professora usa 0,5
// BattleState ganha:
//   readonly lastKind: HitKind | null;          // jeito do último golpe
//   readonly lastClosed: number | null;         // último quadrante fechado neste tabuleiro

// contracts/run.ts
export const ENEMY_IDS = ['aprendiz', 'moinho', 'agiota', 'apressado', 'espelho', 'traca', 'carteiro', 'professora', 'autor'] as const;
export const FIGHT_COUNT = 5; // deixa de ser o tamanho da lista
// RunState.version passa a 4 e ganha:
//   readonly path: readonly EnemyId[];          // os 5 da campanha, fixados no começo

// contracts/progress.ts
// Progress.version passa a 2 e ganha:
//   readonly beaten: readonly EnemyId[];        // união no `merge`
// A versão 1 é convertida, não descartada: `beaten` começa vazio.
```

## 4. Invariantes (critérios de aceitação)

| # | Invariante | Teste |
| :- | :- | :- |
| I1 | **Traça.** Come a peça avisada; sem peça sua em quadrante aberto, falha. | `shared/tests/battle/nibble.test.ts` |
| I2 | **Carteiro.** O quadrante ativo é o do envelope, sempre aberto. | `shared/tests/battle/redirect.test.ts` |
| I3 | **Professora.** Repetir corta uma vez, depois das relíquias; a Execução nunca. | `shared/tests/battle/repeat.test.ts` |
| I4 | **Autor.** Reabre o último fechado; o dano fica; o tabuleiro grande é refeito. | `shared/tests/battle/erase.test.ts` |
| I5 | **Caminho.** Igual para a mesma semente; só com inimigos abertos; o recém-aberto vem na run seguinte. | `shared/tests/run/path.test.ts` |
| I6 | **Progresso.** Vencer o par abre o novo uma vez; `merge` continua sem depender da ordem; a versão 1 não perde nada. | `shared/tests/progress/progress.test.ts` |
| I7 | **Tela.** Cada golpe tem aviso, movimento e narração; textos nas 20 línguas; cabe em 375 px e 1280×800. | `frontend/tests/battle/new-bosses.test.tsx` e testes da SPEC-016 |
| I8 | **Termina.** 200 lutas aleatórias por chefe chegam ao fim, mesmo com quadrantes reabertos. | `shared/tests/battle/random-play.test.ts` |

## 5. Desenho

### 5.1 Onde fica

Cada golpe novo é uma função pura em `battle/strikes.ts`, ao lado das atuais. A IA não muda:
ela recebe o tabuleiro já alterado, como hoje com o Moinho.

### 5.2 Calibragem

| Métrica | Alvo |
| :- | :- |
| Chance de passar por cada novo, em relação ao par | até 8 pontos de diferença |
| Vitória com o Velho em Grafite, com todos abertos | 25% a 50% |
| Lances por luta | até 25% a mais que o par |

## 6. Matriz de tarefas

O B0 vem primeiro. Nenhum arquivo aparece em duas tarefas.

| Task | Arquivos exatos | Done Definition |
| :- | :- | :- |
| **B0** Contratos | `shared/src/contracts/{battle,run,progress,index}.ts` | §3 revisado |
| **B1** Golpes | `shared/src/battle/{strikes,score,engine,config}.ts`, `shared/tests/battle/*` | I1 a I4 e I8 verdes |
| **B2** Caminho e progresso (após B1) | `shared/src/run/{config,endless,engine}.ts`, `shared/src/progress/engine.ts`, `shared/tests/{run,progress}/*` | I5 e I6 verdes |
| **B3** Simulação (após B2) | `shared/src/run/simulate.ts`, `shared/scripts/simulate-notebooks.ts` | §5.2 medido |
| **A1** Personagens | `frontend/src/characters/{enemies-2,index}.ts`, `docs/arte/SPEC-019-personagens.html` | dono aprova as amostras |
| **A2** Luta (após A1, B1) | `frontend/src/battle/{BattleHud,animate,sequence}.ts(x)`, `frontend/src/styles/{battle,atmosphere}.css`, `frontend/tests/battle/new-bosses.test.tsx` | I7 (luta) verde |
| **A3** Percurso (após B2) | `frontend/src/run/{RunPath,progress-storage,run-storage}.ts(x)`, `frontend/src/story/Intro.tsx` | caminho e abertura de inimigo à vista |
| **A4** Textos | `frontend/src/locales/*.json`, `docs/i18n/GLOSSARIO.md` | I7 (línguas) verde |

## 7. Done Definition global

Testes, typecheck e build verdes; §5.2 medido; no navegador, uma luta contra cada chefe
novo nos dois tamanhos de tela. O dono joga 3 runs e diz qual chefe quer reencontrar e qual
não quer.

## 8. Fora de escopo

- Relíquias, técnicas e recursos novos (§1).
- Fogueira, Atos 2 e 3, e o Bicho Ruim como chefe.
- Escolher o caminho no mapa: só vale a pena quando houver mais de um tipo de parada.

## 9. Riscos

- **A Professora punir builds prontas.** O percurso mostra os cinco desde o começo. Se
  ainda assim frustrar, o corte vai de metade para um terço a menos.
- **O Autor alongar a luta.** Quadrante reaberto atrasa o empate do tabuleiro; o I8 e a
  métrica de lances vigiam isso.
- **Mais línguas para revisar.** São cerca de 25 textos novos × 20 línguas, sem revisão
  nativa por enquanto.

## 10. Como ficou

- O estado guarda a lista de quadrantes fechados (`closed`) e o envelope lacrado (`envelope`), não só o último.
- O corte da Professora é um divisor inteiro da Força (`repeatDivisor`), arredondado para cima.
- O progresso guarda quem já foi enfrentado (`met`): o recém-aberto só é garantido na run seguinte.
- `contracts/enemies.ts` evita importação circular; campanha salva da SPEC-018 continua de onde parou.
- Os golpes ficam em `battle/strike.ts`; vidas finais da Traça e do Autor: 200 e 800.

Medido com os itens da SPEC-020 (240 runs): Traça 95% contra 94% do Moinho; Carteiro 88% contra 83% do
Agiota; Professora 77% contra 82% do Apressado; Autor 89% contra 81% do Espelho. Todos dentro dos 8 pontos.
Lances: no máximo 21% a mais que o par. Vitória geral: 55%, pela faixa nova da SPEC-020 (35% a 55%).
