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

## 3. Mapa da campanha

O jogador escolhe para onde vai num mapa. Cada ponto de chefe já explica o que ele faz, então
a luta não precisa repetir (no celular, a explicação já fica num botão ao lado da foto).
Vem **depois de fechar a identidade visual** (SPEC-022, etapas 4 a 7).
