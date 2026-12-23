# SPEC-018 — Cadernos, tintas e páginas em branco

Fonte: pedido direto do dono (22/12/2026) ·
[ADR-015](../adr/ADR-015-campanha-roguelike-como-foco-do-produto.md) §7 ·
emenda [SPEC-015](SPEC-015-run-com-loja-e-economia.md) e [SPEC-017](SPEC-017-dona-ana-e-chefes.md)

Status (23/12/2026): **Implementada**, aprovada em 22/12/2026. Falta o dono jogar 3 cadernos
(§7). O que mudou em relação ao aprovado está no §10.

Objetivo: dar motivo para jogar de novo depois de vencer, e fazer toda run valer algo,
mesmo a perdida. Todo número é ponto de partida (§5.2).

## 1. Rastreabilidade

| Requisito | Pedido do dono | Critério |
| :- | :- | :- |
| R18.1 Formas de jogar diferentes | "no Balatro temos baralhos com características especiais" | §2.1, I1, I2 |
| R18.2 Próxima dificuldade depois de zerar | "qual a próxima dificuldade ou obstáculo?" | §2.2, I3, I4 |
| R18.3 Continuar depois do último chefe | "tentando passar da última parte" | §2.3, I5 |
| R18.4 Recompensa até onde chegou | "sendo recompensado até onde chegou" | §2.4, I6, I7 |

## 2. Regras

### 2.1 Cadernos

> Emendado pela [SPEC-021](SPEC-021-tintas-com-premio-e-cadernos-ricos.md) §2.2: cada caderno tem mais pontos.

Antes da run, o jogador escolhe um caderno. Cada um muda **como** se joga: sempre uma
vantagem e um preço.

| Caderno | Vantagem | Preço |
| :- | :- | :- |
| **Velho** | nenhuma | nenhum |
| **de Receitas** | começa com 1 uso de cada técnica | inimigos com 50% a mais de vida, e a loja não vende técnicas |
| **de Contas** | juros até +10 | os prêmios de luta pagam 1 a menos |
| **de Caligrafia** | diagonal vale o dobro de Força | linha reta vale metade |
| **de Rascunho** | trocar cartas custa sempre 1 | relíquia não pode ser vendida |
| **de Capa Dura** | 5 vidas | a corrente não dá Mult |
| **Rasgado** | a Execução tem o dobro de Força | 2 tabuleiros por luta em vez de 3 |

### 2.2 Tintas

> Substituído pela [SPEC-021](SPEC-021-tintas-com-premio-e-cadernos-ricos.md) §2.1: são quatro, cada uma com prêmio.

A dificuldade é a tinta. Vencer com um caderno abre a tinta seguinte **naquele caderno**.
Cada tinta soma a sua regra às anteriores.

| Tinta | O que acrescenta |
| :- | :- |
| 1. Grafite | nada: é o jogo da SPEC-017 |
| 2. Azul | inimigos com 15% a mais de vida |
| 3. Verde | vencer sem arranhão não paga mais ouro |
| 4. Roxa | golpes especiais chegam 1 turno antes (mínimo 2) |
| 5. Vermelha | 1 vida a menos |
| 6. Nanquim | os inimigos pensam um nível acima |

São 7 cadernos × 6 tintas: 42 vitórias diferentes. O percurso mostra um selo da maior
tinta vencida em cada caderno.

### 2.3 Páginas em branco

Vencer a 5ª luta **conta como vitória na hora**. Depois, o jogador escolhe: encerrar ou
virar a página e seguir sem fim, com a mesma build.

- A 5ª luta passa a pagar prêmio e a abrir a loja quando se escolhe seguir.
- Cada luta nova sorteia, pela semente, um inimigo entre os de 2 a 5, sem repetir o anterior.
- A vida cresce 35% a cada página: 810, 1.094, 1.476…
- A cada 3 páginas, o golpe especial chega 1 turno antes (mínimo 2).
- Perder aqui não tira a vitória. Fica o recorde de páginas do caderno.

### 2.4 Páginas lidas

**Cada luta vencida é uma página lida**, em qualquer run, vencida ou não. O total nunca
diminui e abre coisas novas:

| Total de páginas | Abre |
| -: | :- |
| 3 | relíquia Miolo |
| 6 | Caderno de Receitas |
| 10 | relíquia Clipe |
| 15 | Caderno de Contas |
| 20 | relíquia Margem |
| 26 | Caderno de Caligrafia |
| 33 | relíquia Cofrinho |
| 41 | Caderno de Rascunho |
| 50 | relíquia Borracha |
| 60 | Caderno de Capa Dura |
| 72 | relíquia Última Folha |
| 85 | Caderno Rasgado |

- Ao fim da run, a tela mostra as páginas ganhas, o que abriu e quanto falta para o próximo.
- **Atalho por mérito:** a primeira vitória na campanha abre na hora o próximo caderno da lista
  e deixa o jogador sempre um caderno à frente da tabela.
- O que se abre aumenta as **opções**, nunca o poder inicial (ADR-015 §7). Nada disso é
  vendido por dinheiro.

Relíquias novas, que passam a aparecer na loja depois de abertas:

| Relíquia | Efeito | Nível 1 | 2 | 3 |
| :- | :- | :- | :- | :- |
| Miolo | fechou o quadrante central | Mult ×2 | ×3 | ×4 |
| Clipe | por quadrante seu vizinho de lado ao que fechou | +2 Mult | +3 | +5 |
| Margem | fechou quadrante do meio de um lado | +3 Mult | +5 | +8 |
| Cofrinho | a cada 5 de ouro guardado | +1 Mult | +2 | +3 |
| Borracha | quadrante empatado causa dano | 25 | 45 | 70 |
| Última Folha | com 1 vida | Mult ×2 | ×3 | ×4 |

## 3. Contratos TypeScript

### 3.1 `packages/shared/src/contracts/progress.ts` (novo)

```ts
export const NOTEBOOK_IDS = ['velho', 'receitas', 'contas', 'caligrafia', 'rascunho', 'capadura', 'rasgado'] as const;
export type NotebookId = (typeof NOTEBOOK_IDS)[number];
export type Ink = 1 | 2 | 3 | 4 | 5 | 6;

export interface NotebookRecord {
  readonly bestInk: Ink | 0;     // maior tinta vencida
  readonly bestPage: number;     // recorde nas páginas em branco
}

/** Progresso entre runs. Um documento só, para caber na nuvem de cada loja. */
export interface Progress {
  readonly version: 1;
  readonly pagesRead: number;
  readonly notebooks: Readonly<Partial<Record<NotebookId, NotebookRecord>>>;
}

export type Unlock =
  | { readonly kind: 'relic'; readonly id: RelicId }
  | { readonly kind: 'notebook'; readonly id: NotebookId };

export interface ProgressEngine {
  readonly empty: Progress;
  readonly unlocked: (progress: Progress) => readonly Unlock[];
  readonly pending: (progress: Progress) => readonly UnlockStep[]; // o que falta abrir, em ordem
  readonly relicPool: (progress: Progress) => readonly RelicId[];
  readonly notebooks: (progress: Progress) => readonly NotebookId[];
  readonly topInk: (progress: Progress, notebook: NotebookId) => Ink; // maior tinta disponível
  readonly record: (progress: Progress, before: RunState, after: RunState) => Progress; // após cada `settle`
  /** Junta dois aparelhos: fica o maior de cada campo. */
  readonly merge: (a: Progress, b: Progress) => Progress;
}
```

### 3.2 Emendas

```ts
// contracts/run.ts
//   RunState.version passa a 3 e ganha:
//     readonly notebook: NotebookId; readonly ink: Ink;
//     readonly relicPool: readonly RelicId[];  // fixado no começo: a run não muda no meio
//     readonly notebookPool: readonly NotebookId[]; // abertos no começo, para dizer o que a run abriu
//   stage ganha 'turn' (venceu a 5ª: encerrar ou virar a página)
//   RunEngine.start: (seed, options?: { notebook; ink; relicPool }) => RunState
//   RunEngine ganha: turnPage(run) e finish(run)
// contracts/battle.ts
//   RELIC_IDS ganha 'miolo' | 'clipe' | 'margem' | 'cofrinho' | 'borracha' | 'ultimafolha'
//   BattleConfig ganha: chainMult: boolean. Caligrafia e Rasgado usam a `base` que já existia.
```

## 4. Invariantes (critérios de aceitação)

| # | Invariante | Teste |
| :- | :- | :- |
| I1 | **Cadernos.** Cada linha do §2.1 muda exatamente o que diz. O Velho com Grafite é idêntico à run da SPEC-017. | `shared/tests/run/notebooks.test.ts` |
| I2 | **Escolha clara.** Cada caderno mostra vantagem, preço e selo; o fechado diz quantas páginas faltam. | `frontend/tests/run/notebook-picker.test.tsx` |
| I3 | **Tintas somam.** A tinta N aplica as regras de 1 a N. | `shared/tests/run/inks.test.ts` |
| I4 | **Abertura de tinta.** Só vencer na maior tinta disponível abre a seguinte, e só naquele caderno. | `shared/tests/progress/progress.test.ts` |
| I5 | **Sem fim.** Vitória registrada antes de virar a página; sequência igual para a mesma semente; 200 runs aleatórias terminam. | `shared/tests/run/endless.test.ts` |
| I6 | **Toda run conta.** Luta vencida soma 1 página, uma vez só, mesmo fechando o jogo e voltando. O total nunca diminui. | `progress.test.ts`, `frontend/tests/run/progress-storage.test.ts` |
| I7 | **Fim de run.** Mostra páginas ganhas, o que abriu e o próximo. | `frontend/tests/run/run-end.test.tsx` |
| I8 | **Juntar aparelhos.** `merge` dá o mesmo resultado em qualquer ordem e repetido. | `progress.test.ts` |
| I9 | **Relíquias.** A tabela do §2.4 bate; relíquia fechada nunca aparece na loja. | `shared/tests/battle/score.test.ts`, `shared/tests/run/shop.test.ts` |
| I11 | **Cena.** Cada chefe tem a sua luz; apanhar, golpe especial e golpe grande (35% da vida ou mais) movem a cena; tudo some com movimento reduzido. | `frontend/tests/battle/bosses.test.tsx` |
| I10 | **Línguas, acesso e controle.** Textos nas 20 línguas; escolha por teclado, controle e toque. | testes da SPEC-016 |

## 5. Desenho

### 5.1 Onde fica

- `packages/shared/src/progress/` é puro, como a run. O aparelho guarda um documento; a
  sincronização das lojas ([ADR-018](../adr/ADR-018-steam-ios-e-android-como-alvos.md))
  só precisa chamar `merge`.
- Caderno e tinta são dados que alteram a configuração. O motor da luta não os conhece.

### 5.2 Calibragem

O simulador joga cada caderno em cada tinta.

| Métrica | Alvo |
| :- | :- |
| Vitória com o Velho em Grafite | 25% a 50% |
| Vitória em Nanquim | 3% a 12% |
| Cada tinta em relação à anterior | mais difícil, nunca mais de 15 pontos |
| Entre cadernos, na mesma tinta | até 12 pontos |
| Páginas em branco por vitória | mediana de 2 a 4 |

Os bots jogam pior que uma pessoa com prática: o alvo serve para comparar, não para
prever a taxa real.

## 6. Matriz de tarefas

O B0 vem primeiro. Nenhum arquivo aparece em duas tarefas.

| Task | Arquivos exatos | Done Definition |
| :- | :- | :- |
| **B0** Contratos | `shared/src/contracts/{progress,run,battle,index}.ts` | §3 revisado |
| **B1** Luta | `shared/src/battle/{config,score,engine}.ts`, `shared/tests/battle/*` | I9 (conta) verde; SPECs anteriores verdes |
| **B2** Run (após B1) | `shared/src/run/{config,economy,engine,shop,notebooks,inks,endless}.ts`, `shared/tests/run/*` | I1, I3, I5 e I9 verdes |
| **B3** Progresso | `shared/src/progress/{index,engine}.ts`, `shared/tests/progress/*` | I4, I6 e I8 verdes |
| **B4** Simulação (após B2) | `shared/src/run/simulate.ts`, `shared/scripts/simulate-run.ts` | §5.2 preenchido no §9 |
| **A1** Escolha | `frontend/src/run/NotebookPicker.tsx`, `frontend/src/styles/notebooks.css`, `frontend/tests/run/notebook-picker.test.tsx` | I2 verde |
| **A2** Fim de run | `frontend/src/run/{RunEnd,PagesRead}.tsx`, `frontend/tests/run/run-end.test.tsx` | I7 verde |
| **A3** Integração (após A1, A2, B2, B3) | `frontend/src/run/{use-run,run-storage,progress-storage,RunPath}.ts(x)`, `frontend/src/battle/Campaign.tsx`, `frontend/tests/run/{progress-storage,run-storage}.test.ts` | run completa com caderno, tinta e páginas em branco |
| **A4** Textos | `frontend/src/locales/*.json`, `docs/i18n/GLOSSARIO.md` | I10 verde |

## 7. Done Definition global

`npm run check` e build verdes; §5.2 medido; no navegador, uma vitória que abre tinta, uma
derrota que abre item e duas páginas em branco. O dono joga 3 cadernos diferentes e diz se
pareceram jogos diferentes.

## 8. Fora de escopo

- Caderno do dia (mesma semente para todos) e placares: depois, com contas.
- Atos 2 e 3, fogueira e saco de peças.
- Conquistas da Steam, App Store e Google Play: na publicação (ADR-018).

## 9. Riscos

- **Caderno que só troca número não dá vontade de jogar de novo.** O portão é o §7: se
  dois parecerem iguais, um deles muda ou sai.
- **Combinações demais para calibrar.** São 42; o simulador cobre todas e só as que saírem
  do alvo são ajustadas à mão.
- **Liberar devagar demais.** 85 páginas são de 20 a 30 runs. Se for lento, encurta-se a tabela.

## 10. Resultado

### 10.1 Medido em 23/12/2026

`scripts/simulate-notebooks.ts`, 150 campanhas por célula. O bot joga "com cuidado": fecha,
ameaça, bloqueia e usa técnica quando rende, sem calcular combos. Três jeitos de comprar:
gasta tudo, guarda para juros ou põe técnicas na frente.

| Caderno, tinta Grafite | Vitórias |
| :- | -: |
| Velho | 41% |
| de Receitas | 44% |
| de Contas | 31% |
| de Caligrafia | 43% |
| de Rascunho | 43% |
| de Capa Dura | 49% |
| Rasgado | 42% |

| Velho, por tinta | Grafite | Azul | Verde | Roxa | Vermelha | Nanquim |
| :- | -: | -: | -: | -: | -: | -: |
| Vitórias | 41% | 26% | 18% | 23% | 16% | 2% |

- **No alvo:** Velho em Grafite; todos os cadernos a até 10 pontos do Velho.
- **Fora do alvo:** entre Contas e Capa Dura são 18 pontos, acima dos 12. O bot não planeja
  juros, então Contas deve render mais na mão de uma pessoa; a confirmar com o dono.
- **Fora do alvo:** Nanquim ficou em 2% (alvo de 3% a 12%). É a última tinta, e o bot não
  calcula combos.
- **No alvo:** páginas em branco com mediana de 2 por vitória (90 campanhas com o Velho e 90
  com o de Capa Dura).
- Roxa acima de Verde está dentro da margem de erro (cerca de 8 pontos).

### 10.2 Crítica jogando pela tela

Um robô jogou pela interface real, no ritmo normal: 8 campanhas completas com os 7 cadernos,
em 375×812 escuro e 1280×800 claro, com 4 vitórias e 4 derrotas, mais uma luta final e duas
páginas em branco depois das últimas correções. Nenhum erro no console. As telas foram
avaliadas por captura. As 20 línguas foram varridas a 375×667.

| O que incomodava | O que foi feito |
| :- | :- |
| Fundo chapado: a luta não parecia estar dentro de um caderno | página pautada, luz da cor de cada chefe, folha com sombra sob o tabuleiro |
| Retratos pequenos e parados | maiores, com respiro, salto ao atacar e tranco ao apanhar |
| Todo golpe tinha o mesmo peso | golpe de 35% da vida ou mais ganha cor, clarão e tremor próprios |
| Não se sabia em que luta se estava | "Luta 2 de 5" na abertura |
| "Nova tinta" ao lado de "Você já abriu tudo"; recorde 0 na derrota | cada frase só aparece quando informa algo |
| Botão de Permuta fora da tela em 4 línguas; aviso do golpe em duas linhas; rolagem lateral ao tremer | corrigidos |
| Quem vencia caía sempre na 1ª página em branco | a vida das páginas voltou à tabela do §2.3 |
| O caminho é sempre o mesmo | proposta na [SPEC-019](SPEC-019-quatro-chefes-novos-e-caminho-sorteado.md) |

Movimento e brilho continuam desligáveis em Ajustes. Falta o julgamento de uma pessoa: robô
mede ritmo e defeito, não diversão.

### 10.3 O que mudou em relação ao aprovado

| Ponto | Aprovado | Ficou | Por quê |
| :- | :- | :- | :- |
| Receitas | 2 espaços de relíquia | inimigos +50% de vida, loja sem técnicas | vencia 68% a 82%: até uma técnica grátis já compensava o espaço |
| Contas | prêmio −2 | prêmio −1 | vencia 19% |
| Capa Dura | 6 vidas | 5 vidas | vencia 57% |
| O Apressado | 420 de vida | 380 | era onde mais se caía (65%) |
| O Espelho | 600 de vida | 850 | a luta final era a mais fácil depois da 2ª (90%) |
| Técnica na loja | 4 de ouro | 5 | comprar técnica primeiro ganhava de tudo |
| Run salva da versão anterior | — | recomeça | o formato mudou (versão 3) |
