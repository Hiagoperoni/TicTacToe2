# SPEC-032 — Partida com poderes contra a IA

- **Status**: aprovada pelo dono em 27/12/2026; pronta, falta o dono jogar (§10)
- **Origem**: pedido do dono em 27/12/2026; etapa 1 do [plano do online](base/10-plano-online-e-poderes.md)
- **Decisão**: [ADR-022](../adr/ADR-022-poderes-fora-da-historia.md)
- **Depende de**: SPEC-009 (replay), SPEC-011 (IA), SPEC-027 e SPEC-030 (técnicas), ADR-017 (idiomas e acessibilidade)

## 1. O que muda para quem joga

Em **Jogo clássico → Contra a IA** aparece a escolha **Normal** ou **Com poderes**. Com poderes, a partida é a clássica e, três vezes, a
tela oferece quatro cartas: escolhe-se uma, guarda-se e usa-se quando quiser. A IA recebe as mesmas cartas, escolhe e usa também.

## 2. Regras

### 2.1 Oferta
- R1. No começo dos turnos **4, 9 e 14 de cada um**, antes de qualquer outra ação, aparecem quatro cartas. Escolher uma é obrigatório.
- R2. As quatro cartas da 1ª, 2ª e 3ª oferta são **as mesmas para os dois**. Quem joga primeiro também escolhe primeiro.
- R3. As cartas saem da semente da partida. As quatro são diferentes, e saem de **oito** poderes: Rasgo e Inversão ficam só na
  História (§8). A **Bombinha** aparece no máximo uma vez por partida; as demais podem voltar.
- R4. A escolha é pública: a mão dos dois fica à vista o tempo todo.

### 2.2 Uso
- R5. Cada carta vale um uso. Usa-se no próprio turno, antes da peça, sem gastar o turno. **No máximo uma por turno.**
- R6. A carta escolhida só pode ser usada **a partir do turno seguinte de quem a escolheu**.
- R7. O efeito é o da técnica na História (SPEC-027 §2.1, SPEC-030 §2.3), sem dano, corrente ou Velha.
- R8. É ilegal o uso que não muda nada, que deixa os dois lados com trinca no mesmo quadrante ou que deixa **os dois com três quadrantes
  em linha**. O último caso é novo: hoje `stateFromBoards` daria a vitória ao X.
- R9. O **Cadeado** dura quatro lances, contando o de quem o usou. Se só sobrarem quadrantes trancados, a tranca cede.

### 2.3 Fim
- R10. Vence quem alinha três quadrantes, com peça ou com poder: um poder pode encerrar a partida sem lance. Se o poder alinhar só os do
  outro, o outro vence. O desempate por travamento é o clássico.
- R11. Toda partida acaba: só a Bombinha devolve casas, e sai no máximo uma vez para cada lado. São **até 97 lances**.

### 2.4 Desfazer
- R12. Desfazer volta ao começo do seu turno anterior, antes da escolha e do poder daquele turno. As cartas continuam as mesmas: desfazer não sorteia de novo. O botão fica também na oferta.

## 3. IA

| Nível | Escolhe a carta | Usa o poder |
|---|---|---|
| Iniciante | ao acaso | 1 turno em 4, em alvo legal ao acaso |
| Casual | ao acaso, com preferência pela forte | olha metade dos turnos e testa 6 usos |
| Difícil | a que mais ajuda na posição de agora | olha todos os turnos e testa 12 usos |
| Mestre | igual ao Difícil | testa todos os usos |

- I1. Em qualquer nível **menos o Iniciante**, quando ela olha os poderes e há um que vence na hora, ela o usa.
- I2. Testar um uso é aplicar, buscar com poucas iterações e comparar com não usar. Só usa se o ganho passar de uma margem, para não gastar a carta à toa.
- I3. A busca do lance é a de hoje. Ela não prevê poderes futuros, nem os dela nem os seus. É um limite aceito nesta etapa.
- I4. Mesma semente e mesmo orçamento de iterações dão o mesmo turno. O turno inteiro leva até 250 ms num PC comum, fora do fio da tela.

## 4. Tela

- T1. **Oferta**: painel abaixo do tabuleiro, no lugar das ações, em 2×2. Não cobre o tabuleiro: escolher depende da posição. Cada carta tem desenho,
  nome e uma frase. Tocar seleciona e mostra a frase inteira; "Escolher" confirma.
- T2. **Mãos**: a sua embaixo do tabuleiro, a da IA em cima, só com ícones. Carta nova aparece com "no próximo turno"; usada some.
- T3. **Usar**: igual à História — tocar na carta, mirar no tabuleiro ou nos nove botões, ver a prévia, confirmar. Reaproveita `TechniquePicker`.
- T4. **IA usando**: faixa com o desenho e o nome do poder, alvo marcado por 1,2 s, tabuleiro novo e só então a peça dela. Tocar pula.
- T5. A partida clássica não ganha nenhum elemento na tela.
- T6. Leitor de tela: a oferta anuncia as quatro cartas, e cada escolha e uso dizem quem, qual e onde. Tudo se faz por teclado; o foco vai para a
  oferta quando ela abre e volta ao tabuleiro quando fecha.
- T7. Movimento reduzido: faixa parada e tabuleiro trocado sem animação.
- T8. As cenas da Dona Ana na luta ficam só na História.
- T9. Vitórias com poderes contam em estatística própria; a sequência do clássico não muda.
- T10. Textos nas 20 línguas. A Bombinha ganha frase própria: a da História fala em dano.

## 5. Replay

- P1. "Rever partida" mostra cada escolha, uso e lance como um passo, na tela de replay que já existe.
- P2. O link é `#replay=2.<semente em base 36>.<ações>`. Links `1.` continuam abrindo como hoje.
- P3. Ações: lance `<quadrante><casa>`; escolha `c<0-3>`; uso `u<poder><alvos>`, com `<poder>` = posição em `TECHNIQUE_IDS`.
  Exemplo: `c2` escolhe a terceira carta e `u208` é a Permuta entre os quadrantes 0 e 8.
- P4. Partida com poderes não oferece "Copiar PGN".

## 6. Contratos

`packages/shared/src/contracts/versus.ts` (novo; read-only depois de aprovado). `OfferRound`, `VersusEngine` e `VersusAiPort` são as fronteiras entre as trilhas.

```ts
import type { Difficulty } from '../ai/difficulty';
import type { GameState, Move, Player } from '../domain';
import type { TechniqueId, TechniqueUse, Timed } from './battle';

export type RuleSet = 'classic' | 'powers';
export type OfferRound = 0 | 1 | 2;
export type Offer = readonly [TechniqueId, TechniqueId, TechniqueId, TechniqueId];

export interface HeldPower {
  readonly id: TechniqueId;
  /** Turno do dono em que passa a valer. */
  readonly readyAt: number;
}

export type VersusAction =
  | { readonly kind: 'choose'; readonly option: 0 | 1 | 2 | 3 }
  | { readonly kind: 'use'; readonly use: TechniqueUse }
  | { readonly kind: 'move'; readonly move: Move };

export interface VersusState {
  readonly seed: number;
  readonly game: GameState;                              // a vez é `game.player`
  readonly turns: Readonly<Record<Player, number>>;      // turnos já terminados de cada um
  readonly hands: Readonly<Record<Player, readonly HeldPower[]>>;
  /** Oferta esperando a escolha de `game.player`; `null` = pode usar ou jogar. */
  readonly offer: { readonly round: OfferRound; readonly cards: Offer } | null;
  readonly usedThisTurn: boolean;
  readonly seals: readonly Timed[];                      // `turns` conta lances
}

export interface VersusEngine {
  readonly start: (seed: number) => VersusState;
  /** Lança `RangeError` se ilegal ou fora de fase; nunca muda o estado recebido. */
  readonly apply: (state: VersusState, action: VersusAction) => VersusState;
  readonly canUse: (state: VersusState, use: TechniqueUse) => boolean;
  /** Tabuleiro resultante para a prévia; `null` se ilegal. */
  readonly preview: (state: VersusState, use: TechniqueUse) => GameState | null;
  readonly offerOf: (seed: number, round: OfferRound) => Offer;
  readonly replay: (seed: number, actions: readonly VersusAction[]) => readonly VersusState[];
}

export interface VersusAiRequest {
  readonly id: number;
  readonly state: VersusState;
  readonly difficulty: Difficulty;
  readonly seed: number;
}
export interface VersusAiResponse {
  readonly id: number;
  /** O turno inteiro, na ordem: escolha, uso e lance, só o que houver. */
  readonly actions: readonly VersusAction[];
}
export interface VersusAiPort {
  readonly request: (request: VersusAiRequest) => Promise<VersusAiResponse>;
  readonly dispose?: () => void;
}

export interface VersusSnapshot {
  readonly state: VersusState;
  readonly actions: readonly VersusAction[];
  readonly humanPlayer: Player;
  readonly difficulty: Difficulty;
  readonly aiPending: boolean;
  readonly aiError: string | null;
  readonly canUndo: boolean;
  readonly lastMove: Move | null;
}
export interface VersusSession {
  readonly subscribe: (listener: () => void) => () => void;
  readonly getSnapshot: () => VersusSnapshot;
  readonly act: (action: VersusAction) => void;
  readonly undo: () => void;
  readonly retryAi: () => void;
  readonly dispose: () => void;
}
```

Mudanças em contratos que existem, todas opcionais para quem já os usa:

```ts
// match-record.ts — `moves` continua com os lances; `versus` é a fonte do replay quando presente
interface MatchRecord { readonly versus?: { readonly seed: number; readonly actions: readonly VersusAction[] } }
// notation/replay.ts — o que levou ao quadro, quando não foi um lance
interface ReplayFrame { readonly action?: VersusAction }
// preferences.ts — sem argumento = clássico
interface PreferencesPort {
  readonly loadStats: (rules?: RuleSet) => LocalStats;
  readonly saveStats: (stats: LocalStats, rules?: RuleSet) => void;
}
```

Números em `versus/config.ts`: turnos de oferta, cartas fortes, duração da tranca, espera da carta nova. Nenhum fica no motor ou na tela.

## 7. Tarefas

A **tarefa 0** vem antes das duas trilhas: `contracts/versus.ts`, as três mudanças acima, as exportações em `contracts/index.ts`, os textos nas
20 línguas de `src/locales/` e `docs/i18n/GLOSSARIO.md`. As línguas entram juntas porque o teste delas falha se uma ficar para trás.
Depois, nenhum arquivo aparece em duas tarefas.

### Trilha B — motor e IA (`packages/shared`)

| # | Arquivos | Pronto quando |
|---|---|---|
| B1 | `src/versus/{config,offer,engine,index}.ts` · `tests/versus/{offer,engine}.test.ts` | R1 a R11 com um teste cada; 2.000 partidas ao acaso terminam em até 97 lances sem estado inválido; a mesma semente e as mesmas ações dão o mesmo fim |
| B2 | `src/versus/ai.ts` · `tests/versus/ai.test.ts` | I1 em posições montadas para cada poder que pode vencer; I4 com iterações fixas; nunca devolve ação ilegal em 200 partidas por nível |
| B3 | `src/versus/session.ts` · `tests/versus/session.test.ts` | R12; resposta atrasada da IA é descartada; erro da IA não trava e `retryAi` retoma |
| B4 | `src/versus/record.ts` · `tests/versus/record.test.ts` (fora de `notation/`, que só pode depender de `domain`) | ida e volta de 200 partidas; link adulterado dá erro, não exceção; os testes dos links `1.` passam sem edição |
| B5 | `scripts/simulate-versus.ts` | tabela da §8 |

### Trilha A — tela (`packages/frontend`)

| # | Arquivos | Pronto quando |
|---|---|---|
| A1 | `src/mocks/fake-versus.ts` · `src/worker/versus.worker.ts` · `src/session/{versus-worker-ai,use-versus}.ts` · testes | a tela roda inteira com o mock; o worker só transporta |
| A2 | `src/versus/{PowerOffer,PowerHand,PowerBanner}.tsx` · `src/styles/{versus,index}.css` · testes | T1, T2 e T4; oferta sem rolagem em 375×667 |
| A3 | `src/versus/{VersusScreen,VersusLayer,VersusResult}.tsx` · `src/app/Layers.tsx` · testes | partida completa por toque, só por teclado e com movimento reduzido; T5 a T7 |
| A4 | `src/home/MatchSetup.tsx` · `src/screens/HomeScreen.tsx` · `src/App.tsx` · `src/platform/{web-preferences,create-platform}.ts` · `src/session/use-local-stats.ts` · testes | escolha na entrada; T9; `App.tsx` até 300 linhas (hoje tem 290) |
| A5 | `src/screens/ReplayScreen.tsx` · `src/ui/move-list.tsx` · `src/replay/match-record.ts` · testes | P1 e P4 |

**Integração**, depois das duas: trocar o mock pelo motor em A3, conferir em 375×812 e 1280×800, claro e escuro, e rodar o axe na tela nova.

## 8. Equilíbrio

`npx tsx packages/shared/scripts/simulate-versus.ts` mede cada poder sozinho (um lado tem um uso, o outro nada), 400 partidas por poder, lados
alternados, margem de 5 pontos. A referência é o **jogador médio**: nota 85% das boas jogadas e lembra do poder em metade dos turnos,
como na SPEC-031. O nível Difícil entra como teto.

- Meta: nenhum poder passa de **60%** com o jogador médio, e as duas pessoas com poderes ficam entre 45% e 55%, seja quem for que comece.
- Na medição rápida do plano, com um bot fraco, Rasgo deu 74%, Inversão 72% e Bombinha 64%, contra 56% sem poder. **É provável que os dois primeiros precisem de ajuste.**
- Ordem dos ajustes, um por vez, medindo de novo: (1) carta forte só vale dois turnos depois da escolha; (2) limitar o alvo: Rasgo não
  abre quadrante que o adversário fechou no lance anterior, Inversão só com até seis peças no quadrante; (3) tirar o poder do sorteio.
- Se sobrarem menos de oito poderes, parar e perguntar ao dono.

Medido em 27/12/2026, jogador médio, 400 partidas por linha:

| Poder | Vitórias de quem tem | Com os ajustes 1 e 2 | Decisão |
|---|---|---|---|
| nenhum | 50% | | |
| Rasgo | 78% | 75% | fora do sorteio |
| Inversão | 72% | 75% | fora do sorteio |
| Carrossel | 61% | | fica: dentro da margem |
| Permuta, Atalho | 60% | | ficam |
| Bombinha | 59% | | fica |
| Giro | 58% | | fica |
| Queda | 57% | | fica |
| Bagunça | 56% | | fica |
| Cadeado | 52% | | fica |

Os ajustes 1 e 2 não bastaram e foram desfeitos; ficou o 3. Sobraram oito poderes.

Partida de verdade, com ofertas para os dois (1.600 partidas, margem de 2 pontos): 5,4 usos por partida, 51 lances na mediana e 79 no
máximo. **Quem começa vence 57%**, acima da meta de 55%: ele escolhe e usa primeiro. Contra a IA fica assim; antes de valer pontos
(SPEC-033), testar carta que já vale no mesmo turno para quem joga em segundo.

## 9. Fora daqui

- Online com poderes (SPEC-033), pontos e elos (SPEC-034 e 035).
- Dois jogadores no mesmo aparelho com poderes, relógio contra a IA e partida salva ao fechar o jogo.
- Poderes novos: são as dez técnicas que já existem.

## 10. Falta, depois de pronta

O dono jogar três partidas em dois níveis e dizer se as três ofertas chegam na hora certa e se a IA usa os poderes de um jeito que se entende.
