# SPEC-014 — Protótipo de luta: chefe, combo e técnicas

Fonte:
- pedido direto do dono (22/12/2026);
- **[ADR-015](../adr/ADR-015-campanha-roguelike-como-foco-do-produto.md)**: decisões desta SPEC;
- [SPEC-001](SPEC-001-regras-e-bitboards.md) e [SPEC-002](SPEC-002-mcts.md): regras e IA, reaproveitadas sem alteração.

Status (22/12/2026): **Implementada; portão de diversão aprovado pelo dono (§9).**

- Trilha B (B0–B4): motor e simulação prontos (I1–I10, I15 e I16).
- Trilha A (A1–A4): tela pronta e jogada no navegador (375 px Escuro, desktop Claro).
- Emenda do dono (22/12/2026): tabuleiro começa em disputa e o jogador tem 4 de vida.
- Emenda pós-portão: o dono não percebia os poderes agindo; entraram a sequência do golpe e as dicas (I17 e I18).
- Próxima etapa: [SPEC-015](SPEC-015-run-com-loja-e-economia.md).

Objetivo: responder a uma pergunta, **"fechar um quadrante com combo contra um chefe
é divertido?"**, com o mínimo de código. É uma luta só: 1 chefe, 5 relíquias e
3 técnicas. Todo número abaixo é ponto de partida para calibrar (§4.4).

## 1. Rastreabilidade

| Requisito | Origem | Critério |
| :- | :--- | :--- |
| R14.1 Fechar quadrante causa `Força × Mult`; linha no macro causa Execução | ADR-015 §1 | I1–I3 |
| R14.2 Cinco relíquias que mudam a conta, aplicadas na ordem dos espaços | ADR-015 §4 | I2 |
| R14.3 Técnicas: inverter, girar e trocar quadrantes | pedido do dono · ADR-015 §4 | I4–I5 |
| R14.4 Vida dos dois lados e tabuleiros sucessivos | ADR-015 §2 | I6–I7 |
| R14.5 Chefe com golpe determinístico e anunciado | ADR-015 §3 | I8 |
| R14.6 Luta determinística e isolada do jogo clássico | ADR-015 §5 | I9–I10 |
| R14.7 Tela que explica de onde veio o dano | ADR-015 §1 | I11–I14 |
| R14.8 Medir duração e equilíbrio por simulação | ADR-015 §6 | I15 |

## 2. Regras da luta

O jogador é sempre X e começa cada tabuleiro. O chefe é O.

### 2.1 Turno

1. **Jogador:** pode usar **uma** técnica, que não gasta o turno. Depois joga uma peça
   pela regra clássica.
2. **Chefe:** joga uma peça pela regra clássica. Depois a contagem do golpe diminui 1;
   ao chegar a 0, o golpe acontece e a contagem recomeça.

### 2.2 Dano do jogador

| Fechamento | Força | Mult |
| :- | -: | -: |
| Trinca reta (linha ou coluna) | 30 | 1 |
| Trinca diagonal | 30 | 2 |
| Trinca dupla (2 ou mais linhas com a mesma peça) | 60 | 3 |
| Execução (linha no macro) | 100 | 3 |

- **Corrente:** cada fechamento em turnos seguidos do jogador é um elo. O primeiro
  fechamento não dá bônus; o segundo seguido dá +1 Mult, o terceiro +2, e assim por
  diante. Um turno sem fechar zera a corrente. A Execução usa os elos do momento.
- **Ordem da conta:** base, depois corrente, depois relíquias da esquerda para a direita.
- **Dois golpes:** a peça que fecha o quadrante e alinha o macro causa primeiro o dano
  do fechamento e depois o da Execução.
- Quadrante empatado não causa dano a ninguém.

### 2.3 Relíquias (o jogador escolhe 3 das 5 e a ordem)

| Id | Nome | Efeito |
| :- | :--- | :--- |
| `esquadro` | Esquadro | Fechamento que contém diagonal, inclusive duplo: +4 Mult |
| `cantoneira` | Cantoneira | Fechamento num quadrante de canto: Mult ×2 |
| `emboscada` | Emboscada | Fechamento que manda o chefe para um quadrante aberto onde você pode fechar trinca no próximo lance: +2 Mult |
| `brasa` | Brasa | Cada elo com bônus vale +2 Mult a mais |
| `cicatriz` | Cicatriz | +10 de Força por ponto de vida perdido |

Na Execução, só Brasa e Cicatriz valem.

**Exemplos de referência (viram testes):**

| Situação | Conta | Dano |
| :- | :--- | -: |
| Reta, sem relíquia | 30 × 1 | 30 |
| Diagonal, sem relíquia | 30 × 2 | 60 |
| Diagonal com Esquadro | 30 × (2 + 4) | 180 |
| Diagonal no canto, Esquadro antes de Cantoneira | 30 × ((2 + 4) × 2) | 360 |
| Diagonal no canto, Cantoneira antes de Esquadro | 30 × (2 × 2 + 4) | 240 |
| Reta, segundo fechamento seguido, com Brasa | 30 × (1 + 1 + 2) | 120 |
| Reta com Cicatriz e 2 de vida perdida | (30 + 20) × 1 | 50 |
| Execução com um elo de bônus, sem relíquia | 100 × (3 + 1) | 400 |

### 2.4 Técnicas (1 uso de cada por luta)

| Id | Nome | Efeito | Alvo |
| :- | :--- | :--- | :--- |
| `invert` | Inversão | Troca X por O no quadrante | 1 quadrante aberto |
| `rotate` | Giro | Gira o quadrante 90° no sentido horário | 1 quadrante aberto |
| `swap` | Permuta | Troca dois quadrantes de lugar, com peças e dono | 2 quadrantes diferentes, abertos ou não |

- Técnica que não muda nenhuma peça de lugar ou de dono é ilegal.
- **O destino é a posição, não o conteúdo.** Se o quadrante obrigatório passar a estar
  resolvido depois de uma Permuta, a jogada fica livre. Jogada livre continua livre.
- Técnica não conta como fechamento. Uma Permuta pode formar linha no macro: a do
  jogador causa Execução e a do chefe causa o dano de linha. Se formar as duas, a do
  jogador resolve primeiro.

### 2.5 Dano do chefe e vida

- **Jogador:** 4 de vida. O chefe fechar um quadrante tira 1; linha no macro tira mais 3.
  Com 4 de vida, a linha do chefe é sempre fatal.
- **Chefe:** 600 de vida, sem recuperação entre tabuleiros.

### 2.6 Início e fim do tabuleiro, e fim da luta

- **Abertura em disputa:** todo tabuleiro começa com um X e um O sorteados em cada
  quadrante. A semente da luta define o sorteio. O jogador começa, com jogada livre.

- **Vitória:** a vida do chefe chega a 0, em qualquer momento.
- **Derrota:** a vida do jogador chega a 0 ou o 3º tabuleiro termina com o chefe vivo.
- **Próximo tabuleiro:** se houver linha no macro ou todos os quadrantes resolvidos, e
  ninguém tiver vencido, começa outro tabuleiro. Vida e usos de técnica continuam;
  corrente e contagem do golpe recomeçam.
- O desempate clássico por travamento **não** vale aqui: tabuleiro travado sem linha
  não causa Execução.

### 2.7 Chefe: O Espelho

- **Golpe:** inverte o quadrante aberto com mais peças do jogador. No empate, o de menor
  índice.
- **Anúncio:** a tela mostra quantos turnos faltam e qual quadrante seria o alvo
  **agora**. O alvo muda com o tabuleiro, então o jogador pode desviá-lo ou preparar um
  quadrante cheio de O para virar seu.
- Sem quadrante aberto com peça do jogador, o golpe falha.
- Se a peça do chefe encerra o tabuleiro, não há golpe nesse turno.

| Tabuleiro | Golpe a cada | IA |
| :- | :- | :- |
| 1º | 4 turnos do chefe | `casual` |
| 2º e 3º | 3 turnos do chefe | `competitivo` |

## 3. Contratos TypeScript

### 3.1 `packages/shared/src/contracts/battle.ts` (novo, propriedade desta SPEC)

```ts
import type { Difficulty } from '../ai/difficulty';
import type { GameState, Move } from '../domain';

export const RELIC_IDS = ['esquadro', 'cantoneira', 'emboscada', 'brasa', 'cicatriz'] as const;
export type RelicId = (typeof RELIC_IDS)[number];

export const TECHNIQUE_IDS = ['invert', 'rotate', 'swap'] as const;
export type TechniqueId = (typeof TECHNIQUE_IDS)[number];

export type TechniqueUse =
  | { readonly id: 'invert' | 'rotate'; readonly board: number }
  | { readonly id: 'swap'; readonly a: number; readonly b: number };

export type HitKind = 'straight' | 'diagonal' | 'double' | 'execution';

/** Um passo da conta, para a tela animar de onde veio o dano. */
export interface ScoreStep {
  readonly source: 'base' | 'chain' | RelicId;
  readonly force: number; // valores acumulados DEPOIS deste passo
  readonly mult: number;
}

export interface ScoredHit {
  readonly kind: HitKind;
  readonly board: number | null; // null na Execução
  readonly steps: readonly ScoreStep[]; // só passos que mudaram a conta; o 1º é 'base'
  readonly damage: number;
}

export type BattleEvent =
  | { readonly type: 'bossHit'; readonly hit: ScoredHit }
  | { readonly type: 'playerHit'; readonly amount: number; readonly cause: 'quadrant' | 'line' }
  | { readonly type: 'techniqueUsed'; readonly use: TechniqueUse }
  | { readonly type: 'strike'; readonly board: number | null } // null = golpe falhou
  | { readonly type: 'nextBoard'; readonly boardNumber: number }
  | { readonly type: 'ended'; readonly result: 'won' | 'lost' };

export interface BattlePhase {
  readonly strikeEvery: number;
  readonly difficulty: Difficulty;
}

export interface BattleConfig {
  readonly playerLife: number;
  readonly bossLife: number;
  readonly relicSlots: number;
  readonly openingPieces: number; // de cada lado, por quadrante (0 a 2)
  readonly techniqueUses: Readonly<Record<TechniqueId, number>>;
  readonly quadrantDamage: number;
  readonly lineDamage: number;
  readonly base: Readonly<Record<HitKind, { readonly force: number; readonly mult: number }>>;
  /** Uma entrada por tabuleiro; o tamanho é o máximo de tabuleiros. */
  readonly phases: readonly BattlePhase[];
}

export interface BattleState {
  readonly config: BattleConfig;
  readonly seed: number; // abertura dos tabuleiros
  readonly relics: readonly RelicId[];
  readonly game: GameState;
  readonly boardNumber: number; // 1..phases.length
  readonly playerLife: number;
  readonly bossLife: number;
  readonly chain: number; // fechamentos seguidos, contando o último
  readonly techniqueUses: Readonly<Record<TechniqueId, number>>;
  readonly techniqueUsedThisTurn: boolean;
  readonly strikeIn: number;
  readonly status: 'fighting' | 'won' | 'lost';
  readonly lossReason: 'life' | 'boards' | null;
  /** Eventos da última ação, em ordem. */
  readonly events: readonly BattleEvent[];
}

/** Fronteira tela ↔ motor. Ações ilegais lançam RangeError, como `applyMove`. */
export interface BattleEngine {
  readonly start: (relics: readonly RelicId[], seed: number, config?: BattleConfig) => BattleState;
  readonly playMove: (battle: BattleState, move: Move) => BattleState; // jogador
  readonly bossMove: (battle: BattleState, move: Move) => BattleState; // chefe + golpe
  readonly useTechnique: (battle: BattleState, use: TechniqueUse) => BattleState;
  readonly canUse: (battle: BattleState, use: TechniqueUse) => boolean;
  /** Tabuleiro resultante, para a prévia; null se ilegal. */
  readonly previewTechnique: (battle: BattleState, use: TechniqueUse) => GameState | null;
  readonly strikeTarget: (battle: BattleState) => number | null;
}
```

A vez é `battle.game.player` (1 = jogador, 2 = chefe). O chefe pensa pela `AiPort`
existente, com `state: battle.game` e a dificuldade da fase.

### 3.2 `packages/shared/src/battle/` (puro: depende só de `domain`, `contracts` e do PRNG `ai/rng`)

```ts
// config.ts
export const BATTLE_CONFIG: BattleConfig; // todos os números do §2
// techniques.ts
export function applyTechnique(game: GameState, use: TechniqueUse): GameState | null; // null = ilegal
// score.ts
export interface HitContext {
  readonly kind: HitKind;
  readonly board: number | null;
  readonly hasDiagonal: boolean;
  readonly ambush: boolean;   // condição da Emboscada
  readonly links: number;     // elos com bônus = max(0, chain - 1)
  readonly lifeLost: number;
}
export function scoreHit(ctx: HitContext, relics: readonly RelicId[], config: BattleConfig): ScoredHit;
// opening.ts
export function openingState(seed: number, boardNumber: number, pieces: number): GameState;
// strike.ts
export function mirrorTarget(game: GameState): number | null;
// engine.ts
export const battleEngine: BattleEngine;
```

## 4. Invariantes (critérios de aceitação)

| # | Invariante | Teste |
| :- | :--- | :--- |
| I1 | **Tipo do fechamento.** Reta, diagonal e dupla são reconhecidas; dupla tem prioridade. Quadrante empatado e quadrante fechado pelo chefe não causam dano no chefe. | `shared/tests/battle/engine.test.ts` |
| I2 | **Conta.** Todos os exemplos do §2.3 batem. A ordem das relíquias muda o resultado. `damage` = `force × mult` do último passo. | `shared/tests/battle/score.test.ts` |
| I3 | **Corrente e Execução.** A corrente cresce em turnos seguidos e zera num turno sem fechamento. Fechar alinhando o macro gera dois `bossHit`, nessa ordem. | `engine.test.ts` |
| I4 | **Técnicas puras.** Não alteram o estado recebido, `player` nem `moveCount`. Preservam o total de casas ocupadas. Inverter duas vezes, girar quatro vezes e permutar duas vezes devolvem as mesmas peças. | `shared/tests/battle/techniques.test.ts` |
| I5 | **Limites das técnicas.** Uma por turno e um uso por luta. São ilegais: alvo resolvido em Inversão e Giro, alvos iguais na Permuta, técnica sem efeito, fora da vez e luta encerrada. Permuta que resolve o destino libera a jogada; Permuta que alinha o macro segue o §2.4. | `techniques.test.ts`, `engine.test.ts` |
| I6 | **Fim da luta.** Vida nunca fica negativa. Chefe a 0 encerra na hora, sem aplicar mais nada. Depois do fim, toda ação lança `RangeError`. | `engine.test.ts` |
| I7 | **Tabuleiros.** Linha ou travamento abre o próximo conforme o §2.6. Travamento sem linha não gera Execução. O fim do último tabuleiro com o chefe vivo dá `lost` com `lossReason: 'boards'`. | `engine.test.ts` |
| I8 | **Golpe.** Acontece exatamente a cada `strikeEvery` jogadas do chefe, no alvo que `strikeTarget` informa depois da peça dele. Falha sem alvo e não ocorre quando o tabuleiro acaba. | `shared/tests/battle/strike.test.ts`, `engine.test.ts` |
| I9 | **Determinismo e término.** A mesma sequência de ações dá o mesmo `BattleState`. Em 500 lutas com ações legais aleatórias e semente fixa, todas terminam e nenhum quadrante tem casa com X e O. | `shared/tests/battle/random-play.test.ts` |
| I10 | **Isolamento.** Nenhum arquivo de `domain/`, `ai/`, `notation/` ou do backend muda. `battle/` não importa nada além de `domain`, `contracts` e `ai/rng`. | revisão do diff |
| I11 | **Preparação.** Só começa com 3 relíquias diferentes; a ordem escolhida aparece e pode ser mudada. | `frontend/tests/battle/loadout.test.tsx` |
| I12 | **HUD.** Mostra as duas vidas com número, tabuleiro atual, corrente, relíquias em ordem, contagem do golpe e o alvo atual pelo nome do quadrante. | `frontend/tests/battle/battle-screen.test.tsx` |
| I13 | **Conta visível.** Cada `bossHit` mostra o tipo, os passos em ordem e o dano final. Com movimento reduzido, mostra o resultado direto. | `battle-screen.test.tsx` |
| I14 | **Fluxo.** Técnica pede alvo, mostra a prévia e só aplica ao confirmar; cancelar não gasta uso. Na vez do chefe tudo trava. Resposta da IA que chega depois de sair é ignorada. Falha da IA mostra "Tentar de novo". O fim oferece "Lutar de novo" e "Trocar relíquias". | `frontend/tests/battle/use-battle.test.tsx`, `battle-screen.test.tsx` |
| I15 | **Simulação reproduzível.** A mesma semente gera o mesmo relatório. | `shared/tests/battle/simulate.test.ts` |
| I16 | **Abertura.** Um X e um O por quadrante, nenhum quadrante fechado, vez de X com jogada livre. Mesma semente, mesma abertura; cada tabuleiro tem a sua. | `shared/tests/battle/opening.test.ts` |
| I17 | **Sequência do golpe.** Os passos da conta aparecem um por vez no meio do tabuleiro e a relíquia que age acende. A vida só cai quando o dano chega, com o valor perdido à vista. Chefe e janelas esperam o fim; tocar no tabuleiro pula. Técnica e golpe do chefe movem o quadrante, salvo com movimento reduzido. | `battle-screen.test.tsx`, `use-battle.test.tsx` |
| I18 | **Poderes explicados.** Relíquia, corrente e técnica mostram dica com mouse, toque ou foco. A da técnica diz se pode ser usada agora e por que não. O botão "?" abre a conta, as relíquias e as técnicas. | `battle-screen.test.tsx` |

## 5. Desenho

### 5.1 Motor (Trilha B)

- `playMove` e `bossMove` chamam `applyMove` do domínio e comparam o macro antes e
  depois. As linhas do fechamento saem de `WIN_LINES`.
- **Cuidado:** `applyMove` marca `wonX`/`wonO` também no desempate por travamento.
  Para saber se houve linha, usar `hasLine(macroX)` e `hasLine(macroO)`, nunca `status`.
- As técnicas reconstroem a posição com `stateFromBoards`, repassando `player` e
  `moveCount`. Essa função lança erro se `activeBoard` já estiver resolvido, então o
  destino é normalizado antes.
- Quadrante aberto não tem trinca de ninguém; por isso Inversão e Giro nunca fecham
  quadrante, e o macro só muda na Permuta.

### 5.2 Tela (Trilha A)

- Reaproveita `Board` sem alterar, com `disabled` fora da vez.
- **Alvo de técnica:** seletor 3×3 próprio, porque o `Board` só aceita jogadas legais.
  A prévia usa `previewTechnique` num `Board` desabilitado.
- **Entrada:** cartão "Campanha · protótipo" na Home, ao lado do Desafio do dia. A tela
  abre em `Layers`, como os puzzles.
- **Limite de linhas:** `App.tsx` tem 295 linhas e o CI barra acima de 300. A integração
  passa por `Layers` e por um hook de rota.
- Sair descarta a luta; não há salvamento.
- Som e vibração usam as receitas existentes.

### 5.3 Simulação e calibragem (Trilha B)

O script joga lutas completas com semente fixa e `timeBudgetMs: 0`, para as 10
combinações de relíquias, com dois jogadores automáticos:

- **Clássico:** joga para vencer o tabuleiro e ignora dano e técnicas.
- **Combo:** prefere o fechamento de maior dano disponível e usa técnica quando ela o
  aumenta; sem fechamento, joga como o Clássico.

| Métrica | Alvo |
| :- | :- |
| Lances do jogador por luta (mediana do Combo) | 10 a 15 |
| Vitórias do Combo, somando as builds | 40% a 70% |
| Vantagem do Combo sobre o Clássico | pelo menos 15 pontos percentuais |
| Diferença entre a melhor e a pior build | no máximo 30 pontos percentuais |

Os alvos não travam o CI. Fora deles, ajusta-se **só** `config.ts`, e o resultado final
vai para o §9. Robô não mede diversão: isso é o portão do §7.

## 6. Matriz de tarefas

O B0 vem primeiro. Depois as trilhas correm em paralelo, e nenhum arquivo aparece em
duas tarefas.

### Trilha B — motor (`packages/shared`)

| Task | Arquivos exatos | Done Definition |
| :- | :--- | :--- |
| **B0** Contrato | `src/contracts/battle.ts`, `src/contracts/index.ts` | typecheck verde |
| **B1** Técnicas e golpe | `src/battle/{techniques,strike}.ts`, `tests/battle/{techniques,strike}.test.ts` | I4 verde; regras de alvo de I5 e I8 verdes |
| **B2** Conta | `src/battle/{config,score}.ts`, `tests/battle/score.test.ts` | I2 verde |
| **B3** Motor (após B1 e B2) | `src/battle/{engine,opening,index}.ts`, `tests/battle/{engine,opening,random-play}.test.ts` | I1, I3 e I5–I10 verdes |
| **B4** Simulação (após B3) | `src/battle/simulate.ts`, `scripts/simulate-battle.ts`, `tests/battle/simulate.test.ts` | I15 verde; tabela do §5.3 preenchida no §9 |

`simulate.ts` é a exceção à regra de imports do I10: também usa `ai`, e não é
exportado por `battle/index.ts`.

### Trilha A — tela (`packages/frontend`, após o B0)

| Task | Arquivos exatos | Done Definition |
| :- | :--- | :--- |
| **A0** Textos | `src/copy/battle.ts` | textos fora dos componentes. Sem mock: o motor real já existia, e os testes o iniciam em posições montadas (`tests/battle/kit.tsx`) |
| **A1** Sessão (após A0) | `src/battle/use-battle.ts`, `tests/battle/use-battle.test.tsx` | parte de sessão do I14 verde |
| **A2** Preparação (após A0) | `src/battle/Loadout.tsx`, `tests/battle/loadout.test.tsx` | I11 verde |
| **A3** Luta (após A0) | `src/screens/BattleScreen.tsx`, `src/battle/{BattleHud,BattleDialog,ScoreBreakdown,TechniqueBar}.tsx`, `src/styles/battle.css`, `src/styles/index.css`, `tests/battle/battle-screen.test.tsx` | I12–I14 verdes; legível a 375 px e no desktop, Claro e Escuro |
| **A4** Integração (após A1–A3 e B3) | `src/battle/Campaign.tsx`, `src/app/Layers.tsx`, `src/App.tsx`, `src/styles/screens.css` (Home rola em tela baixa), `tests/battle/entry.test.tsx` | a Home abre a luta com o `battleEngine` real e a IA real; `App.tsx` com no máximo 300 linhas |

## 7. Done Definition global e portão de diversão

**Técnica:** `npm run check` e build do frontend verdes; uma luta completa jogada no
navegador, com vitória e com derrota; modos clássico, online e puzzles sem mudança.

**Portão (decisão do dono):** jogar pelo menos 5 lutas, com 3 builds diferentes, e
responder:

1. Deu vontade de jogar outra logo depois?
2. Alguma relíquia mudou onde você jogou?
3. O golpe do Espelho fez você mudar de plano?
4. Você entendeu de onde veio cada dano?
5. A luta teve duração boa?

Segue para a run completa com "sim" na 1 e em pelo menos três das outras. Caso
contrário, ajusta-se o núcleo e repete-se o teste **antes** de criar conteúdo.

## 8. Fora de escopo

- Peças especiais, saco de peças, loja, fogueira, mapa e moedas.
- Outros chefes, desbloqueios e salvamento da luta.
- IA que entende vida, relíquias e golpes.
- Replay de luta, conquistas, ranking e qualquer parte online.
- Mudança do PRD e da Home além do cartão (ADR-015, etapa 4).

## 9. Resultados e riscos

**Simulação da versão atual** (`npx tsx packages/shared/scripts/simulate-battle.ts 16 600 4 both 101`,
160 lutas por jogador automático):

| Métrica | Alvo | Medido | |
| :- | :- | :- | :- |
| Lances por luta (mediana do Combo) | 10 a 15 | 13 | ok |
| Vitórias do Combo | 40% a 70% | 73% | pouco acima |
| Vantagem do Combo sobre o Clássico | ≥ 15 pontos | 52 pontos (73% × 21%) | ok |
| Melhor × pior build (Combo) | ≤ 30 pontos | 32 pontos (88% × 56%, só 16 lutas por build) | no limite |

As duas piores (56%) combinam Emboscada e Brasa, as relíquias que menos agem.

**Primeira versão, com tabuleiro vazio e 6 de vida** (`… 16 600 6 both 101`, antes da emenda,
160 lutas por jogador automático, as mesmas 16 sementes em cada build):

| Métrica | Alvo | Medido | |
| :- | :- | :- | :- |
| Lances por luta (mediana do Combo) | 10 a 15 | 21 | fora |
| Vitórias do Combo | 40% a 70% | 81% | fora |
| Vantagem do Combo sobre o Clássico | ≥ 15 pontos | 60 pontos (81% × 21%) | ok |
| Melhor × pior build (Combo) | ≤ 30 pontos | 13 pontos (só 16 lutas por build) | ok |

- **O combo sustenta o jogo:** ignorar o dano quase sempre perde.
- **A vida do chefe não resolve a duração.** Com 200 de vida a luta ainda leva 19
  lances: o tempo está na abertura, antes do primeiro fechamento.
- **Origem da emenda:** começar cada tabuleiro com uma peça de cada lado por quadrante,
  sorteadas por semente. Num experimento com 80
  lutas do Combo por cenário, a mediana caiu para 16 lances (jogador com 6 de vida) e 13
  (com 4), com 76% e 71% de vitórias. Com duas peças de cada lado, a luta acaba em 4.
- **Relíquias que agem pouco:** Emboscada em 3% a 7% dos golpes do Combo e Brasa em 9%
  a 15%. O robô não planeja para ativá-las, então o portão decide se mudam.
- Ninguém perdeu por esgotar os 3 tabuleiros.

**Portão de diversão (22/12/2026): aprovado para seguir.** O dono teve vontade de jogar
outra. Respostas diretas às perguntas 2, 3 e 5 não foram dadas; a 4 foi **não**: ele não
percebeu os poderes agindo, quanto dano deram nem o que as técnicas fazem. A correção são
I17 e I18. O resto do retorno (começar sem poderes, loja, ouro com juros e melhorias)
virou a SPEC-015.

- **Duração:** se a luta passar de 15 lances, o primeiro ajuste é a vida do chefe.
- **Corrente rara:** fechar em turnos seguidos pode quase não acontecer e deixar a
  Brasa inútil. Ajuste candidato: tolerar um turno sem fechar.
- **Execução dominante:** 300 de dano contra 600 de vida pode fazer o jogo clássico
  bastar. A comparação Combo contra Clássico existe para revelar isso.
- **Chefe explorável:** a IA não prevê o próprio golpe nem as técnicas. No protótipo,
  aceita-se.
