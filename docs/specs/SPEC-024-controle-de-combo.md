# SPEC-024 — Controle de combo na loja

Fonte: pedido direto do dono (23/12/2026), anotado em
[`base/09-ideias-para-depois.md`](base/09-ideias-para-depois.md) §4 ·
emenda [SPEC-015](SPEC-015-run-com-loja-e-juros.md) §2.3 e [SPEC-023](SPEC-023-mapa-em-ilhas.md) §2.5

Status (23/12/2026): **Aprovada e construída.** Falta o dono jogar (§7). O que mudou em relação ao texto aprovado está na §8.

Objetivo: ninguém fica forte a ponto de passear pelos chefes, e quem monta um bom combo não se sente castigado.

## 1. Requisitos

| Requisito | Pedido do dono | Critério |
| :- | :- | :- |
| R24.1 Medir o combo | "colocar contadores e verificadores" | §2.1, I1 |
| R24.2 Loja reage | "a loja pode oferecer habilidades menos boas" | §2.2, I2, I3 |
| R24.3 Ninguém dispara | "para ninguém ficar extremamente forte e vencer todos os chefes com facilidade" | §5 |
| R24.4 Sem cara de castigo | a resolver em base/09 §4 | §2.3, I4, I5 |

### 1.1 O que a simulação mostrou

Protótipo descartável sobre o motor de hoje. "Força" é quantas vezes o golpe médio ficou maior que o do começo.
O jogador **comum** compra sem plano fixo; o **especialista** compra sempre o que mais aumenta a força, vende a relíquia fraca e troca cartas.

| Loja | Vitórias do especialista | Vitórias do comum | Força no último chefe: mediana e máxima do especialista |
| :- | -: | -: | -: |
| Hoje | 69% | 53% | 6,3 e 16,7 |
| Regulagem leve | 59% | 54% | 5,0 e 8,0 |
| **Regulagem média (recomendada)** | **51%** | **51%** | **4,2 e 6,6** |
| Regulagem dura | 43% | 53% | 3,9 e 5,6 |

São 100 a 180 campanhas por célula, com margem de erro de 7 a 10 pontos.

- **O problema existe.** O especialista chega ao fim com o dobro da força do comum, e acima de força 5,7 vence 97% ou mais dos últimos chefes.
- **A regulagem média iguala os dois** e quase não mexe com o jogador comum.
- **A dura passa do ponto**: o especialista vence menos que o comum, ou seja, jogar bem vira prejuízo.
- Os combos que estouram quase sempre têm Cantoneira, com Régua, Clipe, Elástico ou Lupa.

## 2. Regras

### 2.1 Força do combo

- Calculada com a própria conta de dano do jogo, sobre uma lista fixa de golpes comuns: linha reta e diagonal; canto, lado e centro; com e sem Corrente.
- Conta relíquias, níveis, acabamentos e folhas. **Não conta** técnicas, materiais, vida e ouro guardado, além do que uma relíquia use.
- Sai do estado da campanha: nada novo é salvo, e a mesma semente dá sempre a mesma loja.

### 2.2 Combo afiado

> Limites atuais: 1,8 / 3 / 4,5 (SPEC-031 §2.5).

| Etapa | Afiado a partir de |
| :- | -: |
| 1 | 1,4 |
| 2 | 2,2 |
| 3 | 3,5 |

- Com o combo afiado, a loja deixa de sortear cartas que aumentariam a força em mais de **10%**.
- Entram no lugar as outras da mesma banca: relíquias de outro estilo, técnicas, materiais e melhorias menores.
- Cada banca sorteia entre pelo menos 3 cartas (ou todas, se tiver menos). Faltando cartas suaves, entram as menos fortes.
- A troca de cartas segue a mesma regra. Vender uma relíquia e trocar as cartas refaz a conta.
- Nas páginas em branco a regra **desliga**: lá a vida dos chefes já cresce, e o combo forte é a graça.

### 2.3 Sem cara de castigo

- Preços, prêmios, juros e chefes não mudam. Nada que o jogador já tem perde força.
- A loja avisa em uma linha: "Combo afiado! Você já bate forte, então a loja traz outras ideias."
- O aviso vale para as cartas à venda: comprar não o muda, trocar as cartas sim.
- O aviso é positivo, com o desenho do apontador, e o leitor de tela o anuncia ao entrar.

## 3. Contratos

`packages/shared/src/contracts/run.ts`:

```ts
export interface ComboInfo {
  /** Golpe médio de agora dividido pelo do começo; 1 = sem combo. */
  readonly power: number;
  /** Passou do limite da etapa: a loja varia as cartas. */
  readonly sharp: boolean;
}

// RunEngine ganha:
//   readonly combo: (run: RunState) => ComboInfo;
```

`RunState` não muda, e o salvamento continua na versão 6. Os limites e o corte ficam em `run/config.ts`.

## 4. Invariantes (viram teste)

| # | Invariante |
| :- | :- |
| I1 | Sem relíquias e sem folhas, força = 1; subir nível ou folha nunca diminui a força |
| I2 | Mesma campanha ⇒ mesmas cartas; com combo não afiado, a loja é idêntica à de hoje |
| I3 | Combo afiado ⇒ carta que passa de +10% só entra para a banca ter 3 opções, da menos forte para cima |
| I4 | A loja continua com 4 cartas ou mais quando as bancas têm isso, e nenhum preço muda |
| I5 | Aviso visível e anunciado só com combo afiado, nas 20 línguas |
| I6 | Nas páginas em branco, a loja é idêntica à de hoje |

## 5. Tarefas

| # | Trilha | Tarefa | Arquivos | Pronto quando |
| :- | :- | :- | :- | :- |
| 1 | B | Medida da força | `contracts/run.ts`, `run/combo.ts`, `run/config.ts`, `run/engine.ts`, `tests/run/combo.test.ts` | I1 verde |
| 2 | B | Sorteio da loja | `run/shop.ts`, `tests/run/shop-combo.test.ts` | I2, I3, I4 e I6 verdes |
| 3 | B | Comprador especialista e medição | `run/simulate.ts`, `scripts/simulate-combo.ts` | 400 campanhas por perfil: especialista de 45% a 60%, comum de 45% a 55% |
| 4 | A | Aviso e ajuda da loja | `run/Shop.tsx`, `styles/run.css`, `locales/*`, `mocks/` | I5 verde; cabe em 375 px e 1280×800 |

A tarefa 4 usa um `combo` falso até a 1 ficar pronta. 2 e 3 vêm depois da 1.

## 6. Fora desta SPEC

- Regular relíquias uma a uma. Cantoneira e Régua rendem demais também fora de combo; se ainda sobrarem depois desta regra, viram ajuste próprio.
- Chefes que ficam mais fortes conforme o jogador. É mais fácil de perceber como castigo.

## 7. Aceite do dono

Jogar 3 campanhas, uma delas buscando o combo mais forte possível, e dizer se a loja pareceu variada ou injusta.

## 8. O que mudou na construção

- **Bancas com pelo menos 3 opções.** No teste, 1 em cada 6 lojas com combo afiado abria com só 2 ou 3 cartas, o que parecia castigo. Agora a banca se completa com as menos fortes.
- **Sem "?" próprio na loja.** Ela não tem esse botão; a frase do aviso já explica a regra.

Medição final, com 400 campanhas por perfil (`scripts/simulate-combo.ts`, margem de 5 pontos):

| Jogador | Vitórias | Meta | Força no último chefe: mediana, 90% e máxima |
| :- | -: | -: | -: |
| Comum | 50% | 45% a 55% | 2,9 · 4,1 · 6,1 |
| Especialista | 54% | 45% a 60% | 4,4 · 5,7 · 7,3 |
