# SPEC-020 — Itens da loja: relíquias, acabamentos e materiais

Fonte: pedido direto do dono (23/12/2026) ·
[ADR-015](../adr/ADR-015-campanha-roguelike-como-foco-do-produto.md) ·
emenda [SPEC-014](SPEC-014-prototipo-de-luta.md) §2.3, [SPEC-015](SPEC-015-run-com-loja-e-economia.md) §2.3 e
[SPEC-018](SPEC-018-cadernos-tintas-e-paginas-em-branco.md) §2.4

Status (23/12/2026): **Implementada**, a pedido do dono ("faça os sprites e implemente no jogo os itens de loja"). Falta o dono aprovar os desenhos (`docs/arte/SPEC-020-itens.html`) e jogar.

Objetivo: 27 itens com desenho e função próprios, para as compras de duas runs serem diferentes.
Todo número é ponto de partida (§5).

## 1. Referências

| Jogo | O que ensina | Como entra aqui |
| :- | :- | :- |
| Balatro | edição melhora um curinga que já se tem; a Negativa não ocupa espaço | acabamentos (§2.2) |
| Shogun Showdown | consumível barato resolve a próxima luta; comprar de novo sobe o nível | materiais (§2.3); níveis já existem |
| Gambonanza | item bom muda a regra numa frase | cada item cabe numa frase |

Só a ideia de cada papel serve de referência. Nomes, textos, números e desenhos são próprios.

| Requisito | Pedido | Critério |
| :- | :- | :- |
| R20.1 Cerca de 25 itens e modificadores | "cerca de 25 itens e modificadores" | 18 relíquias + 4 acabamentos + 5 materiais |
| R20.2 Desenho próprio | "terão o sprite em pixelart" | I6 |
| R20.3 Função própria e descrição clara | "cada um com sua função" | I1 a I5, I7 |
| R20.4 Balanceamento | "além do balanceamento" | §5 |

## 2. Itens

### 2.1 Relíquias (18)

Agem sozinhas a campanha toda. As 11 atuais ficam e ganham desenho; três mudaram de número (§5). As 7 novas:

| Relíquia | Efeito (níveis 1 / 2 / 3) | Papel | Abre |
| :- | :- | :- | :- |
| Régua | fechou com reta: +20 / 35 / 55 de Força | par do Esquadro | começo |
| Lupa | +5 / 9 / 14 de Força por casa vazia no quadrante que fechou | fechar depressa | começo |
| Fita Adesiva | segura 1 / 2 / 3 de dano por luta, a partir da etapa 2 (era 3 / 4 / 5; SPEC-023 §9.3) | defesa | começo |
| Bilhete Premiado | +3 / 5 / 7 de ouro por vitória | economia | começo |
| Elástico | +2 / 3 / 5 Mult por técnica já usada na luta | técnicas | 13 páginas |
| Carimbo | fechou do mesmo jeito que no golpe anterior: +2 / 3 / 5 Mult | repetição, o avesso da Professora | 30 páginas |
| Grampeador | a partir do 2º quadrante fechado no tabuleiro: +2 / 4 / 7 Mult | ficar no mesmo tabuleiro | 64 páginas |

### 2.2 Acabamentos (4)

Melhoram uma relíquia que você já tem; cada uma aceita um. A carta já diz em qual vai.

| Acabamento | Efeito |
| :- | :- |
| Verniz | +10 de Força em todo golpe |
| Purpurina | +1 Mult em todo golpe |
| Folha de Ouro | +2 de ouro por vitória |
| Papel Vegetal | a relíquia não ocupa espaço |

Verniz e Purpurina agem logo depois da relíquia, na ordem da conta.

### 2.3 Materiais (5)

Valem só na próxima luta e agem sozinhos: nenhum botão a mais na tela do celular. Um de cada por luta.

| Material | Efeito na próxima luta |
| :- | :- |
| Café | +1 de vida |
| Cola | começa com 2 Velhas guardadas |
| Apontador | o primeiro quadrante que fechar causa o dobro |
| Mata-borrão | o primeiro golpe especial do chefe demora 5 turnos a mais |
| Folha de Rascunho | o inimigo começa com 15% a menos de vida |

O Mata-borrão só aparece quando o próximo inimigo tem golpe por turnos.

### 2.4 Loja

- 5 cartas em vez de 4; a mesma loja nunca repete acabamento nem relíquia de destino. A primeira loja segue com 2 relíquias e 2 técnicas garantidas.
- Preço conforme a força, em `run/config.ts`. Revenda: metade do que se gastou, com acabamento.
- Toda carta mostra desenho, nome, efeito e preço. A luta mostra o desenho das suas relíquias.

## 3. Contratos TypeScript

```ts
// contracts/battle.ts
export const FINISH_IDS = ['verniz', 'purpurina', 'folhadeouro', 'vegetal'] as const;
// OwnedRelic ganha:   readonly finish?: FinishId;
// ScoreStep.source ganha FinishId e 'apontador'
// BattleEvent ganha:  { type: 'blocked'; amount: number }        // Fita Adesiva
// BattleConfig ganha: readonly boons: { velha: number; strikeDelay: number; firstHit: number };
// BattleState ganha:  readonly shield: number; readonly techniquesSpent: number;

// contracts/run.ts
export const SUPPLY_IDS = ['cafe', 'cola', 'apontador', 'mataborrao', 'rascunho'] as const;
// ShopCard ganha: { kind: 'finish'; id: FinishId; relic: RelicId } | { kind: 'supply'; id: SupplyId }
// Income ganha:   readonly items: number;
// RunState ganha: readonly supplies: readonly SupplyId[];         // para a próxima luta
```

## 4. Invariantes

| # | Invariante | Teste |
| :- | :- | :- |
| I1 | Cada relíquia nova age só na sua condição, nos 3 níveis. | `shared/tests/battle/relics-2.test.ts` |
| I2 | A Fita segura dano ponto a ponto e não volta entre tabuleiros. | idem |
| I3 | Acabamento: age depois da sua relíquia; Papel Vegetal libera o espaço; um por relíquia. | `shared/tests/run/items.test.ts` |
| I4 | Material vale uma luta, sobrevive a recomeçá-la e some ao vencer. | idem |
| I5 | Nenhuma carta sorteada é inútil para quem está na loja. | idem e `random-run.test.ts` |
| I6 | Todo item tem desenho de 16×16, único, só com cores da paleta. | `frontend/tests/items/items.test.tsx` |
| I7 | Loja: tipo, nome, efeito e destino na carta; nas 20 línguas; cabe em 375 px e 1280×800. | `frontend/tests/items/items.test.tsx`, testes da SPEC-016 e navegador |
| I8 | Luta: relíquia com desenho, nome para leitor de tela e dica; cada acabamento é um passo da conta. | `frontend/tests/items/items.test.tsx` |

## 5. Calibragem

Medida por `scripts/simulate-items.ts`: a mesma run com e sem o item, dado de graça no começo.

| Métrica | Alvo |
| :- | :- |
| Vitória com o Velho em Grafite, tudo aberto | 35% a 55% |
| Ganho de cada relíquia nível 1 sobre a run sem ela | nenhuma acima do dobro da média |
| Ganho de cada relíquia | nenhuma piora a run |

### 5.1 Medido (23/12/2026)

- **Campanha** (Velho, Grafite, tudo aberto, 240 runs): 55%, no topo da faixa. Capa Dura 64%, Contas 36% (antes do último corte), Nanquim 8% (idem).
- **Ganho por relíquia nível 1**, em pontos (120 a 160 runs, erro de cerca de 5): Margem e Grampeador +23,
  Cantoneira e Régua +21, Lupa +20, Esquadro +19, Cicatriz +17, Carimbo +15, Clipe +13, Emboscada +9,
  Brasa +8, Elástico +7, Fita +5, Miolo e Última Folha +4, Bilhete +3, Borracha +1, Cofrinho −5. Média perto de +12.
- **Acabamentos** desde a 1ª luta: Purpurina +23, Verniz +14, Folha de Ouro +8, Papel Vegetal +3.
- **Materiais** em todas as lutas: Folha de Rascunho +11, Apontador +9, Café +5, Cola +4, Mata-borrão +1.
- Limites: quem joga é a simulação, que não vende relíquia nem planeja em torno dela. O Cofrinho
  depende de guardar ouro, e o Mata-borrão, de saber usar os turnos. São os dois a observar jogando.

O que a medição mudou: Margem 3/5/8 → 2/4/7, Borracha 25/45/70 → 40/65/100 e Última Folha ×2/3/4 → ×3/4/5;
Purpurina e Verniz caíram; Carimbo (era Execução) e Grampeador (era trinca dupla) trocaram de condição,
porque quase nunca agiam; a Folha Extra (1 tabuleiro a mais) não ajudava e virou Folha de Rascunho.

## 6. Matriz de tarefas

| Task | Arquivos | Done |
| :- | :- | :- |
| **B1** Contratos e conta | `shared/src/contracts/{battle,run}.ts`, `shared/src/battle/{config,score,engine}.ts` | I1, I2 |
| **B2** Loja e materiais | `shared/src/run/{config,shop,items,engine,economy}.ts`, `shared/src/progress/engine.ts` | I3 a I5 |
| **B3** Simulação | `shared/src/run/simulate.ts`, `shared/scripts/simulate-items.ts` | §5 medido |
| **A1** Desenhos | `frontend/src/items/*`, `docs/arte/SPEC-020-itens.html` | I6 |
| **A2** Loja e luta | `frontend/src/run/{Shop,ShopCard,card-text}.ts(x)`, `frontend/src/battle/BattleHud.tsx`, estilos | I7 |
| **A3** Textos | `frontend/src/locales/*.json`, `docs/i18n/GLOSSARIO.md` | I7 |

## 7. Fora de escopo

- Itens que mudam as peças (saco de peças) e pacotes para escolher.
- Usar material no meio da luta: pede botão e mira; só se o dono sentir falta.
- Raridade escrita na carta: o preço já conta isso.
