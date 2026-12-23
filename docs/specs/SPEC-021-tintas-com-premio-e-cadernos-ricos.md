# SPEC-021 — Tintas com prêmio, cadernos ricos e compras à mostra

Fonte: retorno do dono depois de jogar (23/12/2026) · emenda
[SPEC-018](SPEC-018-cadernos-tintas-e-paginas-em-branco.md) §2.1–2.2 e
[SPEC-020](SPEC-020-itens-da-loja.md) §2.3

Status (23/12/2026): **Implementada**, a pedido do dono. Falta ele jogar de novo.

## 1. Rastreabilidade

| Pedido do dono | Resposta |
| :- | :- |
| "comprei dois poderes na primeira loja e só veio o primeiro" | §2.4, I6 e I7 |
| "achei muitas [tintas] e sem uma mínima bonificação" | §2.1, I1 e I3 |
| "alguns textos estão sem um acabamento" | §2.3, I5 |
| "os cadernos podem ter mais coisas, apenas 2 pontos achei pouco" | §2.2, I2 |

## 2. Regras

### 2.1 Tintas: de seis para quatro

Cada tinta soma o seu peso **e** o seu prêmio aos das anteriores. O prêmio em páginas é o total, não soma.

| Tinta | Peso | Prêmio na campanha | Páginas a mais ao vencer |
| :- | :- | :- | -: |
| 1. Grafite | nenhum | nenhum | 0 |
| 2. Azul | inimigos com 25% a mais de vida | +1 de ouro por prêmio de luta | 3 |
| 3. Vermelha | 1 vida a menos | 1 carta a mais na loja | 6 |
| 4. Nanquim | inimigos pensam um nível acima; golpes 1 turno antes | 1 espaço a mais para relíquias | 10 |

Verde e Roxa saíram. Progresso salvo: 1→1; 2, 3 e 4→2; 5→3; 6→4. A run em curso segue na equivalente.

### 2.2 Cadernos

| Caderno | Vantagens | Preços |
| :- | :- | :- |
| **Velho** | 3 de ouro no começo; primeira troca de cada loja grátis | nenhum |
| **de Receitas** | 1 uso de cada técnica; todo material custa 1 | inimigos +60% de vida; loja sem técnicas |
| **de Contas** | 5 de ouro no começo; juros até +10 | prêmios de luta pagam 1 a menos |
| **de Caligrafia** | começa com o Esquadro; diagonal com o dobro de Força | reta com metade; inimigos +15% de vida |
| **de Rascunho** | loja com 6 cartas; trocar custa sempre 1 | relíquia não se vende; melhorias custam 1 a mais |
| **de Capa Dura** | 5 vidas; começa com a Fita Adesiva | corrente sem Mult; inimigos +15% de vida |
| **Rasgado** | Execução com o dobro de Força; 1 espaço a mais para relíquias | 2 tabuleiros por luta |

### 2.3 Textos

- As frases de cadernos e tintas saem dos números do motor (`frontend/src/run/rule-facts.ts`): não há como o texto divergir da regra.
- A tinta fala do caderno escolhido: no de Rascunho, a Vermelha diz "7 cartas".
- Vantagem e preço em colunas, com selo de cor e sinal. Regras da campanha em cartão, com desenhos.

### 2.4 Compras

- Dois toques antes de a tela se redesenhar perdiam a primeira compra: a ação agora vale sobre a run mais nova, e a repetida é ignorada.
- Materiais agiam na luta sem aparecer nela. Agora têm desenho no painel (borda tracejada), dica e linha na ajuda.

## 3. Contratos

- `contracts/progress.ts`: `INKS = [1, 2, 3, 4]`, `INK_FROM_SIX`, `Progress.version` 3 (lê 1 e 2).
- `contracts/run.ts`: `RunState.version` 5; `RunRules` ganha `startGold`, `startRelics`, `freeReroll`, `shopSize`, `supplyPrice`, `upgradeExtra` e `pageBonus`.

## 4. Invariantes

| # | Invariante | Teste |
| :- | :- | :- |
| I1 | A tinta N aplica peso e prêmio de 1 a N. | `shared/tests/run/inks.test.ts` |
| I2 | Cada caderno muda exatamente o que o §2.2 diz. | `shared/tests/run/notebooks.test.ts` |
| I3 | As páginas a mais vêm só na 5ª vitória, uma vez. | `progress.test.ts`, `run-end.test.tsx` |
| I4 | Progresso e run salvos antes são convertidos. | `progress.test.ts`, `run-storage.test.ts` |
| I5 | A tela mostra todos os pontos de cada caderno e tinta. | `notebook-picker.test.tsx` |
| I6 | Toques seguidos compram tudo o que o ouro paga. | `progress-storage.test.tsx` |
| I7 | Todo material comprado aparece na luta. | `items.test.tsx` |

## 5. Medido (23/12/2026, 120 campanhas por célula, erro de cerca de 5 pontos)

| Velho, por tinta | Grafite | Azul | Vermelha | Nanquim |
| :- | -: | -: | -: | -: |
| Vitórias | 63% | 47% | 33% | 13% |

| Grafite, por caderno | Velho | Receitas | Contas | Caligrafia | Rascunho | Capa Dura | Rasgado |
| :- | -: | -: | -: | -: | -: | -: | -: |
| Vitórias | 63% | 64% | 58% | 59% | 52% | 59% | 58% |

Grafite ficou acima dos 35% a 55% da SPEC-020: com quatro degraus, o primeiro serve de entrada.
Cadernos a 12 pontos entre si. O simulador nunca troca cartas nem vende: Velho e Rascunho podem
render mais na mão de uma pessoa.
