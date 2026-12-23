# ADR-020 — Mapa em ilhas e vida que acumula

Status: **Aceito** (23/12/2026) · Pedido direto do dono · SPEC: [SPEC-023](../specs/SPEC-023-mapa-em-ilhas.md)

## Contexto

A campanha é uma fila de cinco lutas com loja entre elas. O caminho muda pelo sorteio (SPEC-019), mas o
jogador não escolhe nada: só compra. O dono pediu um mapa no estilo de Shogun Showdown, com duas escolhas
à vista, lacaios, minibosses, ilhas de chefe e cura paga.

Hoje a vida volta ao máximo em toda luta. Com isso, a cura não teria o que curar e enfrentar um lacaio a
mais seria ouro sem risco.

## Decisão

1. **O caminho vira um mapa de pontos**, gerado inteiro pela semente e revelado aos poucos.
2. **O dano acumula dentro da ilha** e a vida volta ao máximo ao entrar na ilha seguinte.
3. **A cura é uma por ilha**, paga em ouro.
4. **A campanha tem três etapas**, e não quatro ou cinco: é o que cabe sem cansar (SPEC-023 §1.1).
5. **As melhorias de jogada, Velha e Corrente são da run** e não ocupam espaço de relíquia.

## Consequências

- Emenda a SPEC-015 (vida cheia por luta, cinco lutas) e a SPEC-019 (caminho sorteado).
- Relíquias que contam vida perdida (Cicatriz, Última Folha) ficam mais fortes: entram na calibração.
- O salvamento muda de versão. Run em andamento é convertida, nunca apagada.
- A tela de percurso atual é substituída pelo mapa.

## Alternativas descartadas

- **Vida cheia em toda luta**: 94% de vitórias na simulação e nenhuma razão para curar ou evitar luta.
- **Vida única para a campanha inteira**: um erro cedo condena a run uma hora depois; irrita em vez de desafiar.
- **Mapa todo visível**: o dono pediu só duas escolhas; também não caberia legível em 375 px.
