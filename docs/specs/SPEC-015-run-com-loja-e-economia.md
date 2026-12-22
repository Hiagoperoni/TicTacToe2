# SPEC-015 — Run com loja, ouro e juros

Fonte:
- pedido direto do dono (22/12/2026), depois de jogar a SPEC-014;
- [ADR-015](../adr/ADR-015-campanha-roguelike-como-foco-do-produto.md), etapa 2;
- [SPEC-014](SPEC-014-prototipo-de-luta.md): a luta, que continua valendo salvo onde esta SPEC muda.

Status (22/12/2026): **Aprovada pelo dono e implementada.** Falta o dono jogar 3 runs (§7).

Objetivo: transformar a luta única numa **run de 5 lutas**. O jogador começa sem nenhum
poder, contra um inimigo fácil, e monta a própria build na loja. É o primeiro pedaço da
etapa 2 do ADR-015; atos 2 e 3, fogueira e peças especiais ficam para depois (§8).
Todo número é ponto de partida para calibrar (§5.3).

## 1. Rastreabilidade

| Requisito | Pedido do dono | Critério |
| :- | :--- | :--- |
| R15.1 Começar sem relíquia nem técnica, num nível mais fácil | "pode começar sem nenhum num level mais fácil" | I1, I2 |
| R15.2 Loja depois de cada vitória, onde se escolhem os poderes | "ao finalizar, abre a loja e escolhe os poderes" | I5, I6, I11 |
| R15.3 Saber quanto ouro tem e de onde veio | "não sei quanto tenho, como ganho dinheiro" | I3, I10 |
| R15.4 Juros: a cada 5 de ouro guardado, +1 | "a cada 5 de gold gerar +1" | I4 |
| R15.5 Cartas que aumentam o multiplicador dos poderes | "cartas que aumentam esse multiplicador nas lojas" | I7, I8 |

## 2. Regras

### 2.1 A run

| Luta | Inimigo | Golpe | Vida | IA | Tabuleiros |
| -: | :- | :- | -: | :- | -: |
| 1 | Aprendiz | nenhum | 90 | `iniciante` | 3 |
| 2 | Sentinela | nenhum | 180 | `casual` | 3 |
| 3 | O Moinho | gira 90° o quadrante com mais peças suas, a cada 4 turnos | 300 | `casual` | 3 |
| 4 | O Moinho, desperto | o mesmo, a cada 3 turnos | 450 | `competitivo` | 3 |
| 5 | O Espelho | inverte, a cada 4 turnos (3 a partir do 2º tabuleiro) | 600 | `casual`, depois `competitivo` | 3 |

- A vida do jogador volta a 4 no início de cada luta.
- Perder uma luta encerra a run. Uma run nova começa do zero.
- Vencer a 5ª luta vence a run.
- O golpe do Moinho escolhe o alvo pela mesma regra do Espelho (SPEC-014 §2.7) e também
  é anunciado. Se girar não mudar nada, o golpe falha.

### 2.2 Ouro

Começa em 0. Depois de cada vitória, nesta ordem:

| Parcela | Valor |
| :- | :- |
| **Juros** | +1 para cada 5 de ouro guardado **antes** do prêmio, no máximo +5 |
| **Prêmio** | 8 na luta 1; 6, 7 e 8 nas lutas 2, 3 e 4 |
| **Sem arranhão** | +2 se não perdeu vida na luta |

- Exemplo: sobrou 11 da última loja e você venceu a luta 3 sem perder vida:
  2 de juros + 7 + 2 = 11. Total: 22.
- O juro conta só o que sobrou da loja anterior. Guardar rende; gastar tudo, não.
- A luta 5 encerra a run, então não paga.

### 2.3 Loja

Abre depois das lutas 1 a 4, com **4 cartas** sorteadas pela semente da run.

| Carta | Preço | Efeito |
| :- | -: | :- |
| Relíquia | 5 | Ocupa um dos 3 espaços |
| Técnica | 4 | 1 uso **por luta**, recarregado a cada luta. Comprar de novo dá mais 1 uso, até 2 |
| Melhoria de relíquia | 4 (nível 2) ou 6 (nível 3) | Aumenta o efeito de uma relíquia que você já tem |
| Técnica afiada | 5 | Fechar um quadrante no mesmo turno em que usou essa técnica: +3 Mult |

- **Primeira loja:** sempre 2 relíquias e 2 técnicas. Com 8 a 10 de ouro, dá para
  comprar duas cartas baratas ou uma e guardar o resto.
- **Outras lojas:** ao menos 1 melhoria, se houver relíquia que possa subir.
- Nunca aparece carta sem efeito: relíquia que já tem, melhoria de algo que não tem ou
  que já está no máximo.
- **Trocar cartas:** 1 de ouro na primeira vez de cada loja, e +1 a cada nova troca.
- **Vender relíquia:** devolve metade do que foi gasto nela, arredondado para baixo.
- Com os 3 espaços cheios, é preciso vender antes de comprar outra relíquia.
- A ordem das relíquias pode ser mudada na loja, de graça.

### 2.4 Níveis das relíquias

| Relíquia | Nível 1 | Nível 2 | Nível 3 |
| :- | :- | :- | :- |
| Esquadro | +4 Mult | +6 | +9 |
| Cantoneira | Mult ×2 | ×3 | ×4 |
| Emboscada | +2 Mult | +4 | +7 |
| Brasa | +2 Mult por elo | +3 | +5 |
| Cicatriz | +10 Força por vida perdida | +20 | +35 |

O bônus de Técnica afiada entra na conta depois da corrente e antes das relíquias. Só
vale para fechamento, não para Execução.

### 2.5 Salvamento

A run é salva no aparelho ao entrar numa luta e a cada ação na loja. Sair no meio da
luta volta ao começo **da mesma luta**, com a mesma abertura.

## 3. Contratos TypeScript

### 3.1 `packages/shared/src/contracts/battle.ts` (emenda à SPEC-014)

```ts
export type RelicLevel = 1 | 2 | 3;
export interface OwnedRelic { readonly id: RelicId; readonly level: RelicLevel }
export interface OwnedTechnique { readonly uses: number; readonly sharp: boolean } // uses 0 = não tem

export interface BattleLoadout {
  readonly relics: readonly OwnedRelic[]; // 0 a relicSlots
  readonly techniques: Readonly<Record<TechniqueId, OwnedTechnique>>;
}

export type StrikeKind = 'none' | 'rotate' | 'invert';

// ScoreStep.source ganha 'sharp'
// BattlePhase ganha: readonly strike: StrikeKind
// BattleConfig perde techniqueUses (agora vem do loadout)
// BattleState: relics passa a readonly OwnedRelic[]; ganha readonly techniques: BattleLoadout['techniques']
//              e readonly sharpened: boolean (usou técnica afiada neste turno)
// BattleEngine.start: (loadout: BattleLoadout, seed: number, config?: BattleConfig) => BattleState
```

### 3.2 `packages/shared/src/contracts/run.ts` (novo)

```ts
export const ENEMY_IDS = ['aprendiz', 'sentinela', 'moinho', 'moinho2', 'espelho'] as const;
export type EnemyId = (typeof ENEMY_IDS)[number];

export type ShopCard =
  | { readonly kind: 'relic'; readonly id: RelicId }
  | { readonly kind: 'technique'; readonly id: TechniqueId }
  | { readonly kind: 'upgrade'; readonly id: RelicId; readonly to: 2 | 3 }
  | { readonly kind: 'sharpen'; readonly id: TechniqueId };

export interface ShopOffer { readonly card: ShopCard; readonly price: number; readonly sold: boolean }

export interface Income {
  readonly interest: number;
  readonly prize: number;
  readonly flawless: number;
}

export interface RunState {
  readonly version: 1; // do salvamento
  readonly seed: number;
  readonly fight: number; // 1..5
  readonly stage: 'fight' | 'shop' | 'won' | 'lost';
  readonly gold: number;
  readonly loadout: BattleLoadout;
  readonly spent: Readonly<Partial<Record<RelicId, number>>>; // base da revenda
  readonly offers: readonly ShopOffer[]; // vazio fora da loja
  readonly rerolls: number; // nesta loja
  readonly lastIncome: Income | null;
}

/** Ação ilegal lança RangeError, como no motor da luta. */
export interface RunEngine {
  readonly start: (seed: number) => RunState;
  readonly enemy: (run: RunState) => EnemyId;
  readonly battleConfig: (run: RunState) => BattleConfig;
  readonly battleSeed: (run: RunState) => number;
  readonly settle: (run: RunState, battle: BattleState) => RunState; // luta encerrada
  readonly canBuy: (run: RunState, offer: number) => 'ok' | 'gold' | 'slots' | 'sold' | 'gone'; // gone: melhoria de relíquia vendida
  readonly buy: (run: RunState, offer: number) => RunState;
  readonly sellPrice: (run: RunState, relic: RelicId) => number;
  readonly sell: (run: RunState, relic: RelicId) => RunState;
  readonly reorder: (run: RunState, from: number, to: number) => RunState;
  readonly rerollPrice: (run: RunState) => number;
  readonly reroll: (run: RunState) => RunState;
  readonly leaveShop: (run: RunState) => RunState;
  /** Juros que o ouro atual renderia e quanto falta para o próximo +1 (null no teto). */
  readonly interest: (gold: number) => { readonly now: number; readonly toNext: number | null };
}
```

## 4. Invariantes (critérios de aceitação)

| # | Invariante | Teste |
| :- | :--- | :--- |
| I1 | **Começo.** Run nova tem 0 de ouro, nenhuma relíquia e nenhuma técnica, na luta 1. A luta funciona com 0 relíquias. | `shared/tests/run/engine.test.ts`, `shared/tests/battle/engine.test.ts` |
| I2 | **Inimigos.** Cada luta usa a linha do §2.1. Golpe `none` nunca acontece nem é anunciado; `rotate` gira o alvo anunciado. | `shared/tests/run/enemies.test.ts`, `shared/tests/battle/strike.test.ts` |
| I3 | **Renda.** `settle` soma as três parcelas do §2.2 e guarda cada uma em `lastIncome`. O exemplo do §2.2 bate. | `shared/tests/run/economy.test.ts` |
| I4 | **Juros.** 0–4 → 0; 5–9 → 1; 25 ou mais → 5. Calculado antes do prêmio. | `economy.test.ts` |
| I5 | **Compra.** Ouro nunca fica negativo. Sem ouro, sem espaço ou já vendida: ilegal. | `shared/tests/run/shop.test.ts` |
| I6 | **Sorteio.** Mesma semente e mesmas ações dão as mesmas ofertas. Nenhuma carta sem efeito e nenhuma repetida na mesma vitrine. A primeira loja segue o §2.3. | `shop.test.ts` |
| I7 | **Níveis.** A tabela do §2.4 bate na conta. No nível 1, todos os exemplos da SPEC-014 §2.3 continuam iguais. | `shared/tests/battle/score.test.ts` |
| I8 | **Técnicas.** Recarregam a cada luta. O bônus de afiada só vale no turno do uso. | `shared/tests/battle/engine.test.ts` |
| I9 | **Salvamento.** Salvar e carregar devolve a mesma run. Dado inválido ou de outra versão é descartado sem quebrar a tela. | `frontend/tests/run/run-storage.test.ts` |
| I10 | **Ouro à vista.** Saldo sempre visível na luta e na loja. A vitória mostra cada parcela. A loja mostra o juro atual e quanto falta para o próximo +1. | `frontend/tests/run/{reward,shop}.test.tsx` |
| I11 | **Loja clara.** Cada carta mostra nome, tipo, preço, o que faz e, na melhoria, o antes e o depois. Carta que não dá para comprar diz por quê. | `frontend/tests/run/shop.test.tsx` |
| I12 | **Tela sem sobra.** Técnica que o jogador não tem não aparece na luta. | `frontend/tests/battle/battle-screen.test.tsx` |
| I13 | **Término.** 200 runs com ações legais aleatórias terminam sem erro. | `shared/tests/run/random-run.test.ts` |

## 5. Desenho

### 5.1 Motor

- `packages/shared/src/run/` é puro: importa só `contracts`, `battle` e `ai/rng`.
- As sementes da luta e da loja derivam da semente da run, do número da luta e das
  trocas; nada de relógio.

### 5.2 Tela

- Fluxo: Home → percurso das 5 lutas → luta → vitória com a renda → loja → próxima luta.
- A escolha de 3 relíquias antes da luta (`Loadout`) sai. O cartão da Home mostra
  "Continuar · luta N" quando há run salva.
- Dicas, ajuda e sequência do golpe da SPEC-014 (I17 e I18) valem para tudo que é novo.

### 5.3 Calibragem

O simulador ganha um modo de run, com dois compradores automáticos: **Gastador**
(compra tudo o que pode) e **Poupador** (só compra se sobrar o múltiplo de 5).

| Métrica | Alvo |
| :- | :- |
| Vitória na luta 1 | pelo menos 90% |
| Run completa (Gastador, jogando pelo combo) | 25% a 50% |
| Gastador e Poupador | até 15 pontos de diferença |
| Lances por run completa | 40 a 70 |

## 6. Matriz de tarefas

O B0 vem primeiro. Depois as trilhas correm em paralelo; a A3 espera a B3. Nenhum
arquivo aparece em duas tarefas.

### Trilha B — motor (`packages/shared`)

| Task | Arquivos exatos | Done Definition |
| :- | :--- | :--- |
| **B0** Contratos | `src/contracts/{battle,run,index}.ts` | contratos do §3 revisados; o typecheck volta a verde ao fim da B1 e da A1 |
| **B1** Luta com níveis e golpes | `src/battle/{config,score,strike,engine,simulate}.ts`, `scripts/simulate-battle.ts`, `tests/battle/*` | I2 (golpes), I7 e I8 verdes; testes da SPEC-014 verdes |
| **B2** Economia e loja | `src/run/{config,economy,shop}.ts`, `tests/run/{economy,shop}.test.ts` | I3–I6 verdes |
| **B3** Run (após B1 e B2) | `src/run/{engine,index}.ts`, `tests/run/{engine,enemies,random-run}.test.ts` | I1, I2 e I13 verdes |
| **B4** Simulação (após B3) | `src/run/simulate.ts`, `scripts/simulate-run.ts`, `tests/run/simulate.test.ts` | tabela do §5.3 preenchida no §9 |

### Trilha A — tela (`packages/frontend`, após o B0)

| Task | Arquivos exatos | Done Definition |
| :- | :--- | :--- |
| **A0** Textos e mock | `src/copy/{battle,run}.ts` | textos dos inimigos, cartas e níveis fora dos componentes. Sem mock: o motor real ficou pronto antes |
| **A1** Luta adaptada (após A0) | `src/battle/{use-battle.ts,BattleHud.tsx,BattleDialog.tsx,BattleHelp.tsx,TechniqueBar.tsx,ScoreBreakdown.tsx}`, `src/screens/BattleScreen.tsx`, `tests/battle/{kit,use-battle,battle-screen}.test.tsx` | I12 verde; nome e golpe do inimigo certos |
| **A2** Renda e loja (após A0) | `src/run/{Reward,Shop,ShopCard}.tsx`, `src/styles/run.css`, `src/styles/index.css`, `tests/run/{reward,shop}.test.tsx` | I10 e I11 verdes; legível a 375 px e no desktop, Claro e Escuro |
| **A3** Integração (após A1, A2 e B3) | `src/run/{use-run,run-storage}.ts`, `src/run/{RunPath,Gold}.tsx`, `src/battle/Campaign.tsx`, `src/battle/Loadout.tsx` (removido), `tests/run/run-storage.test.ts`, `tests/battle/entry.test.tsx` (`loadout.test.tsx` removido) | I9 verde; run inteira jogável a partir da Home |

## 7. Done Definition global

`npm run check` e build verdes; uma run vencida e uma perdida jogadas no navegador, com
compra, venda, melhoria, troca de cartas e retomada depois de fechar a página; modos
clássico, online e puzzles sem mudança. Depois, o dono joga 3 runs e responde se
**guardar ouro foi uma dúvida de verdade** em alguma loja.

## 8. Fora de escopo

- Atos 2 e 3, mapa com caminhos, fogueira e vida que passa de uma luta para outra.
- Peças especiais e saco de peças.
- Desbloqueios entre runs, ranking e conquistas.
- Compra com dinheiro real: o ouro existe só dentro da run (ADR-015 §7).

## 9. Resultados e riscos

**Simulação** (`npx tsx packages/shared/scripts/simulate-run.ts 100 101`, 100 runs por
comprador, mesmas sementes), sem nenhum ajuste nos números do §2:

| Métrica | Alvo | Medido | |
| :- | :- | :- | :- |
| Vitória na luta 1 | ≥ 90% | 100% | ok |
| Run completa (Gastador) | 25% a 50% | 45% | ok |
| Gastador × Poupador | ≤ 15 pontos | 11 pontos (45% × 34%) | ok |
| Lances por run vencida (mediana) | 40 a 70 | 54 | ok |

- Vitórias do Gastador por luta: 100%, 94%, 90%, 73% e 73%.
- **O juro ainda pesa pouco:** o Poupador ganha só 2 de ouro em juros por run e perde
  mais na luta 2, por chegar nela com menos poder. Ele guarda sempre a mesma reserva;
  uma pessoa escolhe a hora, então isto não prova que guardar nunca compensa.
- O maior golpe de cada run fica em torno de 300 (mediana); o máximo visto foi 1350.

- **Bola de neve:** relíquia nível 3 com corrente pode derrubar o Espelho em um golpe.
  Primeiro ajuste: preços e vida das lutas 4 e 5.
- **Juro irrelevante:** com 4 lojas, guardar pode nunca compensar. A comparação entre
  Gastador e Poupador existe para revelar isso.
- **Luta 1 sem graça:** sem relíquias a conta tem um passo só. Por isso ela é curta.
