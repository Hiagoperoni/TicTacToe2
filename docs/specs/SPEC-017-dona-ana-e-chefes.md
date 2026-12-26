# SPEC-017 — Dona Ana, "Deu Velha" e três chefes com regra própria

Fonte: pedido direto do dono (22/12/2026) ·
[ADR-016](../adr/ADR-016-historia-do-caderno-e-chefes-com-regra-propria.md) ·
emenda [SPEC-014](SPEC-014-prototipo-de-luta.md) e [SPEC-015](SPEC-015-run-com-loja-e-economia.md)

Status (22/12/2026): **Aprovada pelo dono.** Começa depois da
[SPEC-016](SPEC-016-idiomas-e-acessibilidade.md).

Objetivo: dar motivo e rosto à campanha, fazer a defesa valer e trocar inimigos
genéricos por chefes que obrigam a pensar diferente. Todo número é ponto de partida (§5.3).

## 1. Rastreabilidade

| Requisito | Pedido do dono | Critério |
| :- | :- | :- |
| R17.1 Senhorinha em pixel art, presa no caderno | "uma velha senhorinha em pixelart…" | I9, I10 |
| R17.2 História do maior jogador, preso pelo bicho ruim | "era a história do maior jogador…" | §2.4, I9 |
| R17.3 Algo que muda o jogo enquanto se joga | "um vírus que vai mudando o jogo" | a tinta: §2.3 |
| R17.4 Espelho usa o mesmo poder | "o espelho podendo usar o mesmo poder" | I3, I4 |
| R17.5 Chefe que joga duas vezes | "poder fazer duas jogadas" | I5 |
| R17.6 Chefes únicos, com profundidade | "conceitos e poderes únicos" | §2.3, I6, §5.3 |

## 2. Regras

### 2.1 "Deu Velha"

Bloquear é negar a trinca: é fazer dar velha.

- Jogar na casa que completaria uma trinca do inimigo naquele quadrante dá **+1 Velha**.
- Quadrante que termina empatado, por lance de qualquer um, enche a Velha até o máximo.
- Máximo de **3**. Um lance dá no máximo +1, mesmo bloqueando duas linhas.
- O próximo golpe ganha **+1 Mult por Velha** e gasta todas. Na conta, entra depois da
  corrente e antes da técnica afiada.
- Um lance que bloqueia **e** fecha usa a Velha que acabou de ganhar.
- Ela passa de um tabuleiro para outro e zera a cada luta. Bloquear continua quebrando a
  corrente: atacar em série ou defender e guardar é a escolha.
- Técnica não gera Velha.

Exemplo: 2 Velhas guardadas, trinca reta, sem corrente nem relíquia:
30 × (1 + 2) = **90**, contra 30 sem elas.

### 2.2 As cinco lutas

| Luta | Inimigo | Regra própria | Vida | IA |
| -: | :- | :- | -: | :- |
| 1 | O Aprendiz | nenhuma | 90 | `iniciante` |
| 2 | O Moinho | gira o seu quadrante mais cheio, a cada 4 turnos | 220 | `casual` |
| 3 | O Agiota | cobra ouro | 300 | `casual` |
| 4 | O Apressado | joga duas vezes | 420 | `competitivo` |
| 5 | O Espelho | copia a sua última técnica | 600 | `casual`, depois `competitivo` |

Sentinela e Moinho desperto saem. Cada luta segue com até 3 tabuleiros.

### 2.3 Os três chefes

**O Agiota.** Cada quadrante que ele fecha tira 1 de vida, como sempre, **e 3 de ouro**.
Se você tiver menos de 3, ele leva o que houver e tira **mais 1 de vida**.

- O ouro levado não volta.
- Vencê-lo paga **juros em dobro** sobre o ouro que sobrou, até +10.
- *O que faz pensar:* chegar sem ouro é perigoso; chegar com muito rende. É a luta em
  que guardar vale a pena, ponto fraco medido na SPEC-015 §9.
- *Resposta:* bloquear, já que ele só cobra quando fecha.

**O Apressado.** A cada 4 turnos (3 a partir do 2º tabuleiro), joga **duas vezes seguidas**.

- O segundo lance obedece à regra normal: vai para o quadrante que o primeiro indicou.
- Depois, a contagem recomeça. Se o primeiro lance encerra o tabuleiro ou a luta, não há
  segundo.
- *O que faz pensar:* no turno anterior, a casa em que você joga decide onde ele começa.
- *Resposta:* mandá-lo para um quadrante em que ele não tem duas peças alinhadas.

**O Espelho.** A cada 4 turnos (3 a partir do 2º tabuleiro), repete contra você **a última
técnica que você usou** nesta luta. Se você não usou nenhuma, ele inverte.

| Copiada | Alvo |
| :- | :- |
| Inversão ou Giro | o seu quadrante aberto com mais peças (regra atual) |
| Permuta | a troca que deixa você com menos linhas de dois quadrantes no tabuleiro maior; empate: a que dá mais ao Espelho; depois, a de menor posição |

- A Permuta dele nunca completa uma linha: desfaz a sua, mas não vence sozinha.
- *O que faz pensar:* toda técnica usada vira ameaça. Usar um Giro fraco por último é
  uma isca.
- *Resposta:* escolher qual técnica usar por último, ou não deixar peças concentradas.

**Aviso.** Os três avisam antes, no mesmo lugar do golpe atual: o que vão fazer, onde e em
quantos turnos. No Espelho, o aviso mostra a técnica copiada e muda na hora em que você
usa outra. No Agiota, mostra o preço de cada quadrante.

### 2.4 História

Abertura em 5 quadros, uma vez por aparelho, com **Pular** sempre visível. Pode ser revista
no percurso da campanha.

| Quadro | Texto (fonte, pt-BR) |
| -: | :- |
| 1 | No sótão, Dona Ana encontra um caderno coberto de pó. |
| 2 | Nele está a história do Campeão, o maior jogador da velha que já existiu. |
| 3 | Um dia, ele desafiou o Bicho Ruim. A última página está em branco. |
| 4 | Quando ela toca a folha, a tinta sobe pelos dedos e a puxa para dentro. |
| 5 | Para sair, só há um jeito: vencer, página por página. |

Uma fala curta antes e depois de cada luta, sempre pulável:

| Inimigo | Antes | Depois de vencer |
| :- | :- | :- |
| O Aprendiz | "Primeira página. Comece devagar", diz uma anotação na margem. | "Boa. Rabisquei uns truques por aí. Use." |
| O Moinho | A folha gira sozinha. Segure firme. | "Ele girava até eu ficar tonto." |
| O Agiota | "Nesta página, tudo tem preço." | "Nunca devi nada a ninguém", diz Dona Ana. |
| O Apressado | A tinta ainda está molhada: ele não espera a vez. | "Pressa é inimiga da trinca." |
| O Espelho | Do outro lado da folha, alguém copia seus gestos. | A página vira. Há mais tinta adiante. |

Derrota: "A tinta seca. O caderno volta à primeira página."

### 2.5 Personagens

- **Dona Ana:** 24×24 pixels, no canto da luta, em 5 poses: calma, contente (causou dano),
  dolorida (perdeu vida), esperta (ganhou Velha) e atenta (golpe no próximo turno).
- **Inimigos:** 24×24, 2 poses: normal e atingido. Aparecem na luta e no percurso.
- Paleta curta, em tokens, legível no Claro e no Escuro. As poses reforçam avisos que já
  existem em texto, então os desenhos são decorativos para o leitor de tela.
- Não diminuem o tabuleiro a 375 px. Se faltar altura, o retrato encolhe.

## 3. Contratos TypeScript

### 3.1 `packages/shared/src/contracts/battle.ts` (emenda)

```ts
export type StrikeKind = 'none' | 'rotate' | 'invert' | 'rush' | 'echo';

// ScoreStep.source ganha 'velha'

// BattleEvent: 'strike' passa a carregar a ação; dois eventos novos
//   | { type: 'strike'; kind: StrikeKind; use: TechniqueUse | null }  // null: falhou, ou 'rush'
//   | { type: 'velha'; gained: number; cause: 'block' | 'tie' }
//   | { type: 'goldStolen'; amount: number }

export interface Greed {
  readonly steal: number;      // ouro por quadrante fechado
  readonly brokeDamage: number; // vida a mais se faltar ouro
}

// BattleConfig ganha:
//   readonly velha: { readonly max: number; readonly mult: number };
//   readonly greed: Greed | null;
// BattleState ganha:
//   readonly velha: number;
//   readonly purse: number;                       // ouro levado para a luta
//   readonly lastTechnique: TechniqueId | null;   // nesta luta
//   readonly rushing: boolean;                    // falta o segundo lance do chefe

// BattleEngine:
//   start: (loadout, seed, config?, purse?: number) => BattleState;   padrão 0
//   strikePlan: (battle) => TechniqueUse | null;                      substitui strikeTarget
```

Com `rushing`, `game.player` continua 2 depois do primeiro lance. Quem chama só precisa
seguir a regra que já existe: se a vez é 2, a IA joga.

### 3.2 `packages/shared/src/contracts/run.ts` (emenda)

```ts
export const ENEMY_IDS = ['aprendiz', 'moinho', 'agiota', 'apressado', 'espelho'] as const;
// RunState.version passa a 2. Run salva na versão 1 é descartada (SPEC-015 I9).
// settle usa battle.purse como ouro guardado e o fator de juros do inimigo.
```

### 3.3 `packages/frontend/src/characters/types.ts` (novo)

```ts
export type HeroPose = 'calm' | 'happy' | 'hurt' | 'clever' | 'alert';
export type EnemyPose = 'idle' | 'hit';
/** 24 linhas de 24 caracteres; cada caractere é uma cor da paleta, '.' é vazio. */
export interface Sprite<Pose extends string> {
  readonly palette: Readonly<Record<string, string>>; // caractere → token CSS
  readonly poses: Readonly<Record<Pose, readonly string[]>>;
}
```

## 4. Invariantes (critérios de aceitação)

| # | Invariante | Teste |
| :- | :- | :- |
| I1 | **Velha.** Ganho por bloqueio e por empate, limite, um por lance, gasto no golpe, passagem entre tabuleiros e zero em luta nova, conforme §2.1. O exemplo dá 90. | `shared/tests/battle/velha.test.ts` |
| I2 | **Conta antiga.** Com 0 Velha, todos os exemplos das SPECs 014 e 015 continuam iguais. | `shared/tests/battle/score.test.ts` |
| I3 | **Espelho copia.** Usa a última técnica da luta; sem nenhuma, inverte. O plano muda na ação em que o jogador usa outra. | `shared/tests/battle/echo.test.ts` |
| I4 | **Permuta do Espelho.** Segue o critério do §2.3 e nunca completa linha para ninguém. Sem troca possível, falha. | `echo.test.ts` |
| I5 | **Dois lances.** Exatamente dois, o segundo no quadrante indicado pelo primeiro; nenhum se o tabuleiro ou a luta acabou; a contagem recomeça depois. | `shared/tests/battle/rush.test.ts` |
| I6 | **Agiota.** Cobra só ao fechar; ouro nunca negativo; vida extra só se faltar ouro; juros em dobro só nesta luta e até +10. | `shared/tests/battle/greed.test.ts`, `shared/tests/run/economy.test.ts` |
| I7 | **Aviso cumprido.** O que `strikePlan` anuncia é o que acontece, em 200 lutas aleatórias. | `shared/tests/battle/random-play.test.ts` |
| I8 | **Término.** 200 runs aleatórias terminam sem erro; run da versão 1 é descartada sem quebrar a tela. | `shared/tests/run/random-run.test.ts`, `frontend/tests/run/run-storage.test.ts` |
| I9 | **Abertura.** Aparece uma vez, pula em um toque ou tecla, pode ser revista. Falas nunca impedem de jogar. | `frontend/tests/story/story.test.tsx` |
| I10 | **Desenhos.** Toda pose tem 24×24 e só usa cores da paleta. A pose segue o §2.5. | `frontend/tests/characters/sprites.test.tsx` |
| I11 | **Clareza.** A Velha guardada fica à vista e aparece como passo da conta. Cada chefe tem aviso, dica e entrada na ajuda. | `frontend/tests/battle/bosses.test.tsx` |
| I12 | **Línguas e acesso.** Todo texto novo está nas 20 línguas; cada evento novo é anunciado; nada depende só de cor ou animação. | testes da SPEC-016 |

## 5. Desenho

### 5.1 Motor

- `strike.ts` passa a ter um plano por tipo de golpe; o motor só executa o plano.
- Velha, cobrança e segundo lance são passos do próprio motor, sem estado fora de
  `BattleState`.
- A IA reaproveita a árvore de busca entre turnos, mas só depois de conferir a posição
  exata, inclusive de quem é a vez. No segundo lance seguido ela recomeça a busca. A B1
  cobre isso com um teste.

### 5.2 Tela

- Velha: três marcas ao lado da corrente. Ao bloquear, a casa pisca e a marca acende.
- Ouro da luta mostra a bolsa atual, e o roubo aparece como número saindo dela.
- No segundo lance do Apressado há uma pausa curta, para se ver que foram dois.

### 5.3 Calibragem

Mesmos alvos da SPEC-015 §5.3, com os compradores automáticos passando a valorizar o
bloqueio, e mais estes:

| Métrica | Alvo |
| :- | :- |
| Vitória em cada luta de 2 a 5 | 65% a 95% |
| Lutas vencidas em que a Velha entrou em ao menos um golpe | pelo menos 50% |
| Dano extra vindo da Velha | 10% a 30% do total |
| Gastador e Poupador | até 8 pontos de diferença (hoje 11) |

Ponto de partida medido em 22/12/2026: bots que não ganham nada por isso já bloqueiam
0,9 vez por luta, e há bloqueio possível em 28% dos lances.

## 6. Matriz de tarefas

O B0 vem primeiro. Nenhum arquivo aparece em duas tarefas.

### Trilha B — motor (`packages/shared`)

| Task | Arquivos exatos | Done Definition |
| :- | :- | :- |
| **B0** Contratos | `src/contracts/{battle,run}.ts` | §3 revisado |
| **B1** Regras da luta | `src/battle/{config,score,strike,engine}.ts`, `tests/battle/{helpers,score,strike,engine,opening,velha,echo,rush,greed,random-play}*.ts` | I1–I7 verdes |
| **B2** Run (após B1) | `src/run/{config,economy,engine}.ts`, `tests/run/{economy,engine,enemies,random-run}.test.ts` | I6 (juros) e I8 verdes |
| **B3** Simulação (após B2) | `src/battle/simulate.ts`, `src/run/simulate.ts`, `scripts/simulate-{battle,run}.ts`, `tests/{battle,run}/simulate.test.ts` | §5.3 preenchido no §9 |

### Trilha A — tela (`packages/frontend`, após o B0)

| Task | Arquivos exatos | Done Definition |
| :- | :- | :- |
| **A1** Personagens | `src/characters/{types.ts,PixelSprite.tsx,hero.ts,enemies.ts}`, `src/styles/characters.css`, `tests/characters/sprites.test.tsx` | I10 verde; aprovados pelo dono numa página de amostra |
| **A2** História | `src/story/{Intro,Line}.tsx`, `src/story/story-storage.ts`, `src/styles/story.css`, `tests/story/story.test.tsx` | I9 verde |
| **A3** Luta (após B1) | `src/battle/*`, `src/screens/BattleScreen.tsx`, `src/styles/{battle,battle-fx}.css`, `tests/battle/*` | I11 verde |
| **A4** Integração (após A1–A3 e B2) | `src/run/{RunPath,Reward,use-run,run-storage}.ts(x)`, `src/styles/{run,index}.css`, `tests/run/*` | run inteira com história a partir da Home |
| **A5** Textos | `src/locales/*.json`, `docs/i18n/GLOSSARIO.md` | I12 verde |

## 7. Done Definition global

`npm run check` e build verdes. No navegador: uma run vencida e uma perdida, com cada chefe
agindo ao menos uma vez, a 375 px e no desktop, Claro e Escuro, em português e em uma
língua da direita para a esquerda. Depois o dono joga 3 runs e responde se **mudou o jeito
de jogar** contra cada chefe.

## 8. Fora de escopo

- A Borracha, O Campeão e O Bicho Ruim: atos 2 e 3.
- Peças especiais, mapa com caminhos e fogueira.
- Outras protagonistas, vozes e música.

## 9. Riscos

- **O Agiota punir quem já está mal.** Quem chega sem ouro perde 2 de vida por quadrante,
  de um total de 4. Primeiro ajuste: vida dele ou o valor cobrado.
- **A Velha render mais que atacar.** O alvo de 10% a 30% do dano existe para pegar isso.
- **O Apressado parecer injusto.** O aviso e a pausa são parte da regra, não enfeite.
- **Quem estiver no meio de uma run** ao atualizar perde essa run.

### 9.1 Calibragem medida (22/12/2026)

200 runs por comprador (`simulate-run.ts 100 101` e `100 901`), com o Moinho em 220 de vida
(em 200 ele era vencido em cerca de 95%, no limite do alvo).

| Métrica | Gastador | Poupador | Alvo |
| :- | -: | -: | :- |
| Run vencida | 46% | 45% | Gastador 25–50%; até 8 pontos entre os dois |
| Luta 1 | 100% | 100% | pelo menos 90% |
| Luta 2 (Moinho) | 95% | 91% | 65–95% |
| Luta 3 (Agiota) | 76% | 89% | 65–95% |
| Luta 4 (Apressado) | 80% | 66% | 65–95% |
| Luta 5 (Espelho) | 80% | 85% | 65–95% |
| Lutas vencidas com Velha | 83% | 86% | pelo menos 50% |
| Dano vindo da Velha | 31% | 31% | 10–30% |

O dano da Velha ficou um ponto acima do alvo. Fica assim até o dono jogar: o robô bloqueia
sempre que pode, e o primeiro ajuste, se preciso, é o máximo de 3.

### 9.2 Situação e desvios

- Todas as tarefas prontas (A1–A5, B0–B3). Desenhos aprovados pelo dono em 22/12/2026.
- Falta o §7: o dono jogar 3 runs e dizer se mudou o jeito de jogar contra cada chefe; e a
  revisão nativa das traduções.
- A abertura não aparece para quem está retomando uma run.
- A fala de antes some no primeiro lance, por isso não precisa de botão Pular.
- Arquivos a mais que a matriz: `src/battle/velha.ts`, `src/characters/palette.ts`,
  `src/battle/{VelhaMarks.tsx,warning.ts}`, `src/characters/poses.ts`.
- Na loja, a previsão de juros mostra o valor comum; o dobro do Agiota está no texto dele.
