# Ideias para depois do jogo pronto

Anotadas a pedido do dono em 23/12/2026. **Nada daqui está em desenvolvimento**: cada ideia
só vira SPEC quando o jogo base estiver pronto e o dono pedir.

## 1. Três DLCs

- **DLC 1 — Elementos.** Peças de elementos diferentes, com interações diferentes entre si.
  Poderes como jogar em cima de uma peça, peças que se anulam e fazer uma peça mais forte.
- **DLC 2 e DLC 3.** Temas a definir pelo dono.

## 2. Modo impossível contra quem usa IA

Detectar se o jogador está usando uma IA para jogar por ele. Quando isso acontecer:

- O chefe fala algo como: "Usando outra inteligência para jogar por você? Então elevaremos o nível".
- O chefe passa ao modo mais difícil, seja qual for a fase, e pode soltar poderes em todas as rodadas.
- Vencer fica praticamente impossível: chance de 0,0001 (confirmar com o dono se é fração ou %).
- Só 5 combinações de habilidades compradas vencem, sorteadas a cada partida.
- A IA que está jogando não pode conseguir descobrir quais são.

### A resolver quando virar SPEC

- **Detecção confiável.** Não punir por engano quem joga muito bem, joga só pelo teclado ou
  usa leitor de tela (ADR-017).
- **Segredo das combinações.** Hoje a run roda inteira no aparelho, com semente: quem lê o
  código ou a memória consegue achar as combinações. Escondê-las de verdade pede servidor.
- **Idiomas.** A fala do chefe entra em todas as línguas.

## 3. Mapa da campanha em ilhas

> Virou a [SPEC-023](../SPEC-023-mapa-em-ilhas.md), que responde o que estava "a resolver".

Vem **depois de fechar a identidade visual** (SPEC-022, etapas 4 a 7) e **antes** do item 4.
Referência do dono: Shogun Showdown.

- O mapa não é todo visível: o jogador vê só as **2 escolhas** seguintes.
- Escolha típica: lutar por mais ouro contra um **lacaio** do chefe, com dificuldade ajustada ao progresso, ou ir para a **loja**. Depois vem o chefe.
- Cada chefe tem a sua **ilha**; o jogador escolhe qual quer enfrentar.
- **Miniboss**: lacaio reforçado, com habilidades não muito complexas.
- Cada ponto de chefe já explica o que ele faz, então a luta não precisa repetir.

Ordem de base:

> lacaio → loja → primeiro chefe → loja → duas ilhas, escolhe uma → lacaio → loja → miniboss → loja → chefe

Ilhas mais difíceis podem somar lacaios e minibosses, no máximo **2 a 3** a mais, conforme o lugar do mapa dentro do caderno, para não cansar.

### Lojas do mapa

Cada loja oferece **duas** destas opções, em combinações que variam:

- habilidade que o jogador ainda não tem;
- subir o nível de uma que ele já tem;
- cura de vida, só se ele perdeu vida: paga em ouro, **uma por rodada**;
- bônus de Velha;
- bônus de Corrente;
- bônus de jogada: itens novos, a criar, que aumentam o multiplicador de cada tipo de jogada.

### A resolver quando virar SPEC

- Hoje a vida volta ao máximo em cada luta (SPEC-015). A cura só faz sentido se o dano passar a acumular entre lutas.
- O que é "rodada" no limite da cura: uma loja, uma ilha ou a campanha inteira.
- A ordem de base escrita pelo dono tem caminhos fixos; definir em que pontos aparece a escolha entre lacaio e loja.

## 4. Tirar a inocência do jogo: controle de combo

Virou a [SPEC-024](../SPEC-024-controle-de-combo.md).

Contadores e verificadores medem se o combo do jogador está forte demais. Conforme o desempenho,
a loja pode oferecer habilidades menos boas, para ninguém ficar extremamente forte e vencer todos os chefes com facilidade.
Vem **depois do mapa**, porque as lojas novas mudam esse equilíbrio.

### A resolver quando virar SPEC

- A loja deve oferecer opções diferentes sem parecer que castiga quem montou um bom combo.
- O ajuste precisa ser repetível com a mesma semente (regra do projeto) e medido no simulador de campanhas.
