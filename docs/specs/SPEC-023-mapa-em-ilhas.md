# SPEC-023 — Mapa em ilhas, lacaios e lojas variadas

Fonte: pedido direto do dono (23/12/2026), anotado em
[`base/09-ideias-para-depois.md`](base/09-ideias-para-depois.md) §3 ·
[ADR-020](../adr/ADR-020-mapa-em-ilhas-e-vida-que-acumula.md) ·
emenda [SPEC-015](SPEC-015-run-com-loja-e-juros.md) e [SPEC-019](SPEC-019-quatro-chefes-novos-e-caminho-sorteado.md) ·
telas: [`docs/arte/SPEC-023-mapa.html`](../arte/SPEC-023-mapa.html)

Status (23/12/2026): **Aprovada e construída.** Falta o dono jogar (§7). O que mudou em relação ao texto aprovado está na §9.

Objetivo: o jogador decide para onde vai, e cada decisão troca risco por recompensa. Todo número
abaixo é ponto de partida (§5.2).

## 1. Requisitos

| Requisito | Pedido do dono | Critério |
| :- | :- | :- |
| R23.1 Só duas escolhas à vista | "o mapa nao pode ser completamente visivel, tendo apenas 2 escolhas" | §2.2, I2 |
| R23.2 Lacaio por ouro ou loja | "lutar por mais dinheiro contra um lacaio do boss […] ou ir para a loja" | §2.2, §2.3, I3 |
| R23.3 Ilhas de chefe | "'ilhas' dos boss, onde o jogador escolhe pra qual quer enfrentar" | §2.1, I1 |
| R23.4 Miniboss | "lacaios buffados com skills nao tao complexas" | §2.3, I4 |
| R23.5 Loja com duas bancas | "a loja seria composta por duas das opções" | §2.5, I5 |
| R23.6 Cura paga, uma por rodada | "podendo comprar apenas uma por rodada" | §2.4, I6 |
| R23.7 Bônus de jogada, Velha e Corrente | "que aumente o multiplicador das jogadas" | §2.6, I7 |
| R23.8 Não cansar | "adicione um no maximo 2-3" | §1.1, §2.1, I1 |
| R23.9 O ponto do chefe explica o chefe | "ao chegar no ponto do boss, ja terá explicado o que ele faz" | §2.7, I8 |

### 1.1 O que a simulação mostrou

Protótipo descartável sobre o motor de hoje, com o jogador simulado "cuidadoso" e as mesmas sementes em
cada variante. São amostras pequenas: servem para escolher o rumo, não para calibrar.

| Variante | Runs | Vitórias | Lutas | Lances |
| :- | -: | -: | -: | -: |
| Hoje: cinco lutas, vida cheia (outro perfil: "combo") | 48 | 48% | 5 | 51 a 58 |
| Quatro etapas, vida cheia em toda luta | 16 | 94% | 12 | 124 |
| Quatro etapas, dano acumula na ilha, com cura | 40 | 70% | 12 | 116 |
| Quatro etapas, dano acumula na ilha, sem cura | 40 | 75% | 12 | 116 |
| Igual, e o jogador sempre luta no desvio | 40 | 93% | 15 | 125 |
| **Três etapas, dano acumula na ilha, com cura** | 40 | 78% | **9** | **87** |

- **Quatro etapas dobram a run.** Três já crescem uns 60% sobre hoje; é o teto que eu recomendo.
- **O dano precisa acumular.** Com vida cheia, mais lutas só deixam o jogador mais forte.
- **Lutar no desvio vale demais** com prêmio de 4 mais juros. Por isso o lacaio não paga juros (§2.3).
- **A cura não mostrou efeito** (70% contra 75% está dentro do erro). Ela vale pela segurança que dá, e o preço se ajusta na calibração.
- **Reduzir a vida do lacaio não encurta a luta**: caiu de 9 para 8 ou 9 lances, porque fechar o primeiro quadrante já leva isso. Por isso o lacaio começa com peças suas no tabuleiro (§2.3); falta medir.
- **Está fácil**: a meta é de 35% a 55%. Os chefes sobem na calibração.

## 2. Regras

### 2.1 A campanha em três etapas

> A ordem dos pontos, os prêmios e as vidas mudaram na [SPEC-028](SPEC-028-ilhas-curtas-e-chefes-em-cena.md) §2.1.

| Etapa | Pontos, na ordem | Chefe |
| :- | :- | :- |
| 1. Primeira página | lacaio → loja → chefe → loja | O Aprendiz |
| 2. Ilha | **escolhe 1 de 2 ilhas** → lacaio → desvio → miniboss → desvio → chefe → loja | Moinho, Traça, Agiota, Carteiro, Apressado ou Professora |
| 3. Última ilha | **escolhe 1 de 2 ilhas** → lacaio → desvio → lacaio → miniboss → desvio → chefe | Espelho ou Autor |

- É a ordem escrita pelo dono, com a segunda ilha repetindo a forma da primeira e um lacaio a mais.
- São **9 lutas** obrigatórias. Cada desvio pode somar mais uma: no máximo 2 por ilha, e só se o jogador quiser.
- As duas ilhas da etapa 2 são sorteadas entre os chefes já abertos. Uma é **calma**; a outra é **perigosa**: chefe com 20% mais vida e 3 de ouro a mais no prêmio.
- Chefe que ainda não foi aberto (SPEC-019) aparece como ilha coberta de tinta, sem poder ser escolhida, com a condição para abrir. Sempre há pelo menos uma ilha livre.
- As **páginas em branco** seguem como hoje, com um desvio antes de cada chefe. A vida volta ao máximo a cada página.

### 2.2 O que se vê

- Pontos já visitados, o atual e **as próximas opções**, no máximo duas. O resto é mancha de tinta.
- O nome da etapa e "faltam N pontos até o chefe" ficam sempre à vista: a surpresa é do conteúdo, não do tamanho.
- Cada opção diz o que oferece **antes** do toque: a loja mostra as duas bancas; o lacaio mostra vida e ouro.
- Escolher é tocar e confirmar. Depois de confirmado, não volta.

### 2.3 Lacaios e minibosses

São **borrões**: gotas da tinta que cada chefe pingou, com um objeto dele.

| | Lacaio | Miniboss | Chefe |
| :- | -: | -: | -: |
| Tabuleiros | 1 a 3, como hoje | igual | igual |
| Vida: etapa 1 / 2 / 3 | 80 / 140 / 300 | — / 260 / 580 | 120 / 270 a 460 / 1030 a 1050 |
| Poder | nenhum | o golpe do chefe, 2 turnos mais lento | o dele |
| IA | iniciante, iniciante, casual | casual | a de hoje |
| Quadrantes que começam com uma peça sua a mais | 4 | 0 | 0 |
| Prêmio | 4 e 1 material | 5 (8 na ilha perigosa) | 8 |
| Juros | não | não | sim |

- Miniboss de chefe sem golpe por turnos usa uma versão leve da regra dele: o do Agiota rouba 1 de ouro; o da Professora corta a Força repetida em um terço.
- **Sem dano** continua rendendo 2 de ouro só contra miniboss e chefe.

### 2.4 Vida

- O dano **acumula dentro da ilha**. A vida volta ao máximo ao entrar em outra ilha ou página.
- **Cura**: +1 de vida por 4 de ouro, **uma por ilha**. Só aparece para quem perdeu vida.
- "Rodada", no pedido do dono, foi lida como **ilha**: por loja seria cura demais; por campanha, de menos.
- Cadernos e tintas que mudam a vida máxima continuam valendo.

### 2.5 Loja com duas bancas

Cada loja sorteia **duas** bancas diferentes, com 2 ou 3 cartas cada:

| Banca | O que vende | Quando pode sair |
| :- | :- | :- |
| Novidades | relíquias e técnicas que ele não tem | sempre |
| Reforço | melhorar relíquia, afiar técnica, acabamento | se há o que melhorar |
| Cuidado | cura e materiais | se perdeu vida e ainda não curou nesta ilha |
| Velha | as duas folhas da Velha | se falta nível |
| Corrente | as duas folhas da Corrente | se falta nível |
| Jogadas | folhas de jogada | se falta nível |

- A **primeira loja** é sempre Novidades e Jogadas, para apresentar os dois tipos de compra.
- **Trocar cartas** refaz as cartas das duas bancas, não as bancas.
- Materiais também podem sair em Novidades, para não dependerem de ter perdido vida.
- Loja depois do chefe é fixa. No desvio, quem escolhe o lacaio perde aquela loja.

### 2.6 Folhas de exercício

Itens novos. Valem pela run inteira, não ocupam espaço de relíquia e não se vendem. Até três níveis cada.

| Folha | Efeito por nível | Preço por nível |
| :- | :- | :- |
| Reta | +1 Mult ao fechar em linha reta | 5 / 8, dois níveis |
| Diagonal | +1 Mult ao fechar na diagonal | 4 / 5 / 6 |
| Dupla | +4 Mult ao fechar duas linhas de uma vez | 3 / 4 / 5 |
| Final | +3 Mult na Execução | 4 / 5 / 6 |
| Velha forte | cada Velha guardada dá +1 Mult a mais | 6 / 9, dois níveis |
| Velha funda | guarda +1 Velha | 3 / 4 / 5 |
| Corrente forte | cada elo dá +1 Mult a mais | 6 / 9, dois níveis |
| Corrente firme | começa a luta com 1 elo | 4, nível único |

A conta do golpe mostra a folha como um passo próprio, com nome e desenho.

### 2.7 Telas

- **Mapa** (substitui o percurso): o caderno aberto. As ilhas são manchas de papel limpo num mar de tinta, ligadas por linha tracejada. Dona Ana marca o ponto atual.
- **PC**: mapa à esquerda; à direita, a ficha da opção em foco. **Celular**: mapa em cima, as duas opções embaixo, ao alcance do polegar.
- **Ficha do chefe**: retrato, vida, o que ele faz e uma dica. É a mesma informação do "?" da luta, que continua lá para consulta.
- **Loja**: duas bancas com placa própria.
- A luz do sol e da lua cai sobre o mapa como no resto do caderno (SPEC-022 §2.3).
- Teclado: setas entre as opções, Enter escolhe. Leitor de tela: "Opção 1 de 2, loja: Novidades e Cuidado".

## 3. Contratos

`packages/shared/src/contracts/map.ts` (novo):

```ts
/**
 * Mapa da campanha (SPEC-023 §3 · ADR-020): etapas com ilhas de chefe e desvios. A tela só
 * conhece `MapView`; o que não está nela aparece como tinta.
 */

import { z } from 'zod';
import { ENEMY_IDS, type EnemyId } from './enemies';
import type { SupplyId } from './supplies';

/** Bancas da loja: cada loja abre com duas. */
export const STALL_IDS = ['novelty', 'level', 'care', 'velha', 'chain', 'plays'] as const;
export type StallId = (typeof STALL_IDS)[number];

/** Etapas da campanha; daí em diante, cada etapa é uma página em branco. */
export const STAGE_COUNT = 3;

/** Lacaio, miniboss e chefe. */
export const FOE_RANKS = ['minion', 'elite', 'boss'] as const;
export type FoeRank = (typeof FOE_RANKS)[number];
export interface FightNode {
  readonly kind: 'fight';
  readonly rank: FoeRank;
  readonly enemy: EnemyId;
}
export type MapNode = FightNode | { readonly kind: 'shop' };

/** Uma opção (ponto fixo) ou duas (desvio). */
export type MapStep = readonly [MapNode] | readonly [MapNode, MapNode];
export type IslandRisk = 'calm' | 'dangerous';

export interface Island {
  readonly boss: EnemyId;
  readonly risk: IslandRisk;
  readonly steps: readonly MapStep[];
}

export interface MapStage {
  /** Uma na primeira etapa; nas outras, uma ou duas para escolher. */
  readonly islands: readonly [Island] | readonly [Island, Island];
  /** Chefe ainda não aberto, mostrado coberto de tinta. */
  readonly locked: EnemyId | null;
}

export type Branch = 0 | 1;

export interface MapPlace {
  /** 0 a 2 na campanha; acima disso, páginas em branco. */
  readonly stage: number;
  /** `null`: escolhendo a ilha. */
  readonly island: Branch | null;
  /** Opção tomada em cada passo já vencido desta ilha. */
  readonly trail: readonly Branch[];
  /** Opção do passo da vez; `null` enquanto se está no mapa. */
  readonly branch: Branch | null;
}

export type MapChoice =
  | { readonly kind: 'island'; readonly boss: EnemyId; readonly risk: IslandRisk; readonly life: number }
  | (FightNode & { readonly life: number; readonly prize: number; readonly loot: SupplyId | null })
  | { readonly kind: 'shop'; readonly stalls: readonly StallId[] };

export interface MapView {
  /** Quantos passos a ilha tem, contando os que ainda não se vê; 0 escolhendo a ilha. */
  readonly steps: number;
  /** 1 ou 2 no mapa; vazio dentro de uma luta ou loja. */
  readonly choices: readonly MapChoice[];
  readonly visited: readonly MapNode[];
  /** Chefe da ilha; `null` enquanto se escolhe. */
  readonly boss: EnemyId | null;
  /** Passos antes do chefe, sem contar o dele; `null` sem ilha ou com o chefe já vencido. */
  readonly stepsToBoss: number | null;
  readonly locked: EnemyId | null;
}

const enemy = z.enum(ENEMY_IDS);
const branch = z.union([z.literal(0), z.literal(1)]);
const node = z.discriminatedUnion('kind', [z.object({ kind: z.literal('fight'), rank: z.enum(FOE_RANKS), enemy }), z.object({ kind: z.literal('shop') })]);
const island = z.object({ boss: enemy, risk: z.enum(['calm', 'dangerous']), steps: z.array(z.union([z.tuple([node]), z.tuple([node, node])])).min(1) });

export const MapStageSchema = z.object({ islands: z.union([z.tuple([island]), z.tuple([island, island])]), locked: enemy.nullable() });
export const MapPlaceSchema = z.object({ stage: z.number().int().min(0), island: branch.nullable(), trail: z.array(branch), branch: branch.nullable() });
```

Mudanças em `contracts/run.ts` e `contracts/battle.ts`:

```ts
export const SHEET_IDS = ['straight', 'diagonal', 'double', 'execution', 'velhaMult', 'velhaMax', 'chainMult', 'chainStart'] as const;
export type SheetId = (typeof SHEET_IDS)[number];
export type SheetLevel = 0 | 1 | 2 | 3;

export interface RunState extends RunSetup {
  readonly version: 6;
  readonly map: readonly MapStage[]; // no lugar de `path` e `fight`
  readonly place: MapPlace;
  readonly stage: 'map' | 'fight' | 'shop' | 'turn' | 'won' | 'lost';
  readonly life: number; // dentro da ilha
  readonly healed: boolean; // já curou nesta ilha
  readonly sheets: Readonly<Record<SheetId, SheetLevel>>;
  readonly stalls: readonly StallId[]; // vazio fora da loja
  // …os demais campos continuam
}

// ShopCard ganha: { kind: 'sheet'; id: SheetId; to: 1 | 2 | 3 } | { kind: 'heal' }
// RunEngine ganha: view(run): MapView · choose(run, choice: 0 | 1): RunState
// BattleConfig ganha: startLife: number · startChain: number · sheets: Record<SheetId, SheetLevel>
```

**Conversão do salvamento 5 → 6.** Guarda ouro, relíquias, técnicas, materiais, caderno e tinta. Luta 1 vira
o começo da etapa 1; lutas 2 e 3, o da etapa 2; lutas 4 e 5, o da etapa 3; página em branco continua na mesma página.

## 4. Invariantes (viram teste)

| # | Invariante |
| :- | :- |
| I1 | Mesma semente e mesmo conjunto aberto ⇒ mesmo mapa; três etapas, 9 lutas fixas e no máximo 2 desvios por ilha |
| I2 | `view` nunca devolve mais de 2 opções nem conteúdo depois delas |
| I3 | Escolher o lacaio no desvio pula aquela loja, e o contrário também |
| I4 | O golpe do miniboss é o do chefe da ilha, 2 turnos mais lento; lacaio não tem golpe |
| I5 | Toda loja tem duas bancas diferentes, nenhuma vazia e nenhuma carta inútil |
| I6 | A vida só sobe com cura ou troca de ilha; no máximo uma cura por ilha; nunca passa do máximo |
| I7 | Folha muda só o golpe dela, e a soma dos passos da conta bate com o dano |
| I8 | Toda ilha que se pode escolher mostra vida e regra do chefe antes da escolha |
| I9 | Salvamento 5 abre como 6 sem perder ouro nem itens; dado inválido não trava a tela |
| I10 | Toda tela nova passa em 375×667, 812×375 e 1280×800 nas 20 línguas, com teclado e contraste AA |

## 5. Tarefas

O contrato (T0) entra primeiro e fica somente leitura. Depois, as trilhas correm sem se esperar.

| # | Trilha | Tarefa | Arquivos | Pronto quando |
| :- | :- | :- | :- | :- |
| T0 | — | Contratos e mapa de mentira | `shared/src/contracts/{map,run,battle}.ts`, `frontend/src/mocks/map.ts` | tipos e Zod compilam; o mock cobre ilha, desvio, loja e chefe |
| B1 | B | Gerar o mapa e andar nele | `shared/src/run/{map,view}.ts`, `tests/run/map.test.ts` | I1, I2, I3 |
| B2 | B | Lacaio, miniboss e vida que acumula | `shared/src/run/{foes,engine}.ts`, `shared/src/battle/engine.ts` | I4, I6 |
| B3 | B | Folhas na conta do golpe | `shared/src/battle/{score,config}.ts`, `shared/src/run/sheets.ts` | I7 |
| B4 | B | Loja com duas bancas | `shared/src/run/{shop,stalls}.ts` | I5 |
| B5 | B | Simulador do mapa e calibração | `shared/src/run/simulate.ts`, `shared/scripts/simulate-map.ts` | §5.2 |
| A1 | A | Borrões e folhas em pixel art | `frontend/src/characters/blots.ts`, `frontend/src/items/sheets.ts` | 9 lacaios, 9 minibosses e 8 folhas |
| A2 | A | Tela do mapa | `frontend/src/run/{MapScreen,MapChoice,BossCard}.tsx`, `frontend/src/pixel/map-art.ts`, `styles/map.css` | I2, I8, I10 com o mock |
| A3 | A | Loja com bancas | `frontend/src/run/{Shop,Stall}.tsx` | I5, I10 com o mock |
| A4 | A | Textos nas 20 línguas | `frontend/src/locales/*.json` | nenhuma chave faltando |
| A5 | — | Ligar tudo e converter o salvamento | `frontend/src/run/{run-storage,RunApp}.ts*` | I9; run inteira jogada no navegador |

### 5.2 Calibração

| Medida | Meta |
| :- | :- |
| Vitórias do jogador cuidadoso no caderno Velho, tinta 1 | 35% a 55% |
| Diferença entre sempre loja e sempre lacaio no desvio | até 8 pontos |
| Lances de uma run vencida, sem desvios de luta | até 90 |
| Lances de um lacaio | mediana até 6 |
| Cada chefe vencido por quem chega nele | 70% a 95% |
| Cada folha no nível 3, dada de graça | de +3 a +15 pontos |

São pelo menos 200 runs por variante. Se o lacaio não cair para 6 lances, a etapa 3 perde o lacaio a mais.

## 6. Riscos

| Risco | Resposta |
| :- | :- |
| Run longa demais no celular | sair e voltar em qualquer ponto; teto de 90 lances na §5.2 |
| Desvio com resposta óbvia | bancas à vista e meta de 8 pontos |
| Folhas mais relíquias criam combo sem limite | três níveis por folha; o controle de combo vem depois do mapa |
| Cicatriz e Última Folha fortes com pouca vida | medidas à parte na calibração |

## 7. Pronto para o dono

O dono joga 3 runs, uma delas no celular, e responde: a escolha no desvio foi difícil? Alguma luta sobrou?

## 8. Fora do escopo

Controle de combo (vem depois do mapa), mais de três etapas, eventos sem luta, chefes novos e as etapas 5 a 7 da SPEC-022.

## 9. Como ficou

### 9.1 Diferenças para o texto aprovado

- Os 3 de ouro a mais da ilha perigosa saem do miniboss, para o risco pagar antes do chefe.
- O lacaio deixa cair 1 material, mostrado antes da escolha. Só ouro não competia com a loja.
- Lacaio não conta como página lida.
- Reta, Velha forte e Corrente forte têm dois níveis; Dupla e Final ficaram mais fortes.
- A ilha fechada só aparece quando há menos de dois chefes abertos para a etapa.
- As páginas em branco começam por uma loja fixa. A banca Cuidado não sai depois do chefe, porque a ilha seguinte já cura.
- Corrente firme vale até o primeiro quadrante fechado, sem gastar antes.

### 9.2 Medidas (jogador simulado cuidadoso, 200 campanhas por linha; cadernos e tintas, 120)

| Medida | Meta | Resultado |
| :- | :- | :- |
| Vitórias: sempre loja / sempre lacaio / misto | 35% a 55%, até 8 de diferença | 50% / 49% / 55% |
| Jogador novo (só chefes e relíquias iniciais) | — | 69% |
| Lances de uma campanha vencida, sem desvio de luta | até 90 | 80 |
| Lances de um lacaio | até 6 | 3 a 5 |
| Chefes vencidos por quem chega (Aprendiz: 100%) | 70% a 95% | 67% a 88% na rota de loja |
| Cadernos na tinta 1 | — | 39% a 49% |
| Caderno Velho nas tintas 1 a 4 | cai a cada tinta | 49 / 34 / 25 / 15% |
| Folha no nível máximo, de graça desde o começo | +3 a +15 pontos | Reta +21, Velha forte +27, Corrente forte +12, Dupla 0, Final 0 |

**Fora da meta:** Reta e Velha forte passam do teto; Dupla e Final não ajudam o jogador simulado, que não
procura essas jogadas. A Régua dada de graça vale +29. As três contas ficam para o controle de combo.

### 9.3 Pedidos do dono jogando no celular (23/12/2026)

| Pedido | Resposta |
| :- | :- |
| "a informação não fecha ao clicar novamente no ícone de '!'" | o segundo toque fecha; tocar fora também |
| "mostrar como está o quadrante que o adversário vai jogar" | miniatura desse quadrante ao lado do mapinha, com a casa escolhida, sem sair do zoom |
| "fita adesiva é extremamente roubado" | segura 1 / 2 / 3 de dano (era 3 / 4 / 5) e só aparece a partir da etapa 2; de graça desde o começo vale +5 pontos de vitória. O Caderno de Capa Dura, que começa com ela, passou de 15% para 5% de vida a mais nos inimigos |
| "o menu inicial está pouco estilizado" | cartaz com o título "Campanha", o Clássico em segundo e um desenho em cada botão |
