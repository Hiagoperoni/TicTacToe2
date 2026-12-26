# SPEC-007 — Legibilidade do tabuleiro ("jogo da velha de jogos da velha") e HUD enxuto

Fonte: auditoria visual ao vivo (Chrome, desktop 800×670 e mobile 375×812, temas
Claro/Escuro) feita em 30/11/2026 sobre a entrega da [SPEC-005](SPEC-005-experiencia-polida-e-core-loop.md)
· pedido direto do dono do projeto ("o jogo grande precisa parecer um jogo da velha
grande com um jogo da velha em cada quadrante") · [ADR-008](../adr/ADR-008-direcao-visual-multiplataforma-e-assets.md).

Status: **Implementada**. Trilha A (frontend) apenas; nenhum contrato de `packages/shared` muda.

## 0. Crítica (perspectiva de um jogador que odeia jogo da velha)

| # | Crítica | Severidade |
| :- | :--- | :--- |
| C1 | **Não parece jogo da velha.** O macro é uma bandeja arredondada com 9 cartões; ninguém reconhece o "#" grande. As linhas micro (`#273042` sobre `#161b24`) são quase invisíveis — no escuro o quadrante parece um retângulo vazio. | Crítica |
| C2 | **Affordance invertida.** Quadrantes inativos recebem `opacity: .42` sobre o fundo `--line-macro` e ficam *mais claros* que o ativo (escuro); no tema Claro viram blocos cinza-lama. O olho vai para onde **não** se pode jogar. O ativo tem só um contorno fino de 2,5 px. | Crítica |
| C3 | **HUD estoura no mobile.** 7 botões de texto em uma linha: a 375 px "Som", "Escuro" e ⚙ saem da tela. Som/Tema estão duplicados (HUD e Ajustes); "Claro" significa "mudar para claro", o que é ambíguo. | Alta |
| C4 | **Placar sem sentido.** "X 1 · O 2" não diz que são quadrantes nem quem é você e quem é a IA. | Média |
| C5 | **Turno quase invisível.** "Sua vez (X)" com 13 px, cinza, sem a marca colorida. | Média |
| C6 | **Instrução numérica.** "Jogue no quadrante 4" exige que o jogador numere a grade de cabeça. | Média |
| C7 | **Preview de destino feio.** O hover pinta o quadrante de destino com bege 16 % sobre cinza (lama); compete com o quadrante ativo. | Média |
| C8 | **Quadrante conquistado poluído.** A linha local atravessa o carimbo gigante (o "O" com um traço por baixo parece um "Ø"). | Média |
| C9 | **Acessibilidade.** Células fora do quadrante jogável ficam focáveis e anunciadas como jogáveis; só o CSS bloqueia (`pointer-events`). | Média |
| C10 | **Estatística críptica na Home.** "0V · 0 sequência". | Baixa |
| C11 | **Ações primárias longe do polegar.** Desfazer/Reiniciar ficam no topo, longe da zona do polegar no mobile; sobra espaço vazio embaixo do tabuleiro. | Baixa |

## 1. Rastreabilidade (requisito → crítica)

| ID | Requisito | Crítica |
| :- | :--- | :--- |
| R7.1 | O macro é desenhado como um **"#" grande**: 2 traços verticais + 2 horizontais, pontas arredondadas, sem moldura externa. Cada quadrante é um **"#" pequeno** com o mesmo desenho, em escala e espessura menores. Os traços vêm de um único componente `GridLines` e as medidas, de tokens CSS. | C1 |
| R7.2 | Contraste: o quadrante ativo ganha fundo suave de destaque (`--accent-active-soft`) e traço micro em `--accent-active`. Inativos **esmaecem em direção ao fundo do canvas** (sem fundo próprio), nunca ficam mais claros. Na jogada livre, todos os abertos são destacados. | C2 |
| R7.3 | HUD: `Menu` · placar · `Ajustes`. Som e tema ficam só em Ajustes. Desfazer/Reiniciar vão para uma barra de ações abaixo do tabuleiro. Os ícones são SVG inline vindos de um catálogo (`ui/icons.tsx`), sem asset externo. Nada estoura a 320 px. | C3, C11 |
| R7.4 | Placar com papéis: "Você/IA" (vs IA) ou "X/O" (2 jogadores), cada um com a marca colorida e a contagem de quadrantes; `aria-label` explícito. | C4 |
| R7.5 | Banner de turno com a marca do jogador da vez (SVG colorido), em 15 px e com peso 700. | C5 |
| R7.6 | Instrução espacial: "Jogue no quadrante **central**", "**canto superior esquerdo**" etc. Nomes vêm de uma tabela de dados em `copy/pt-br.ts`; nenhum número solto. | C6 |
| R7.7 | Preview de destino: contorno tracejado em `--accent-preview`, **sem preenchimento**. | C7 |
| R7.8 | Quadrante finalizado: marcas e linha local a 18 %/35 % de opacidade, sob o carimbo. | C8 |
| R7.9 | Célula não jogável recebe `aria-disabled="true"` e `data-playable="false"`. O clique continua chegando ao handler para dar feedback de jogada inválida (shake/som). Quadrante finalizado continua `disabled`. | C9 |
| R7.10 | Home: "N vitórias · sequência M" (singular/plural pelo catálogo). | C10 |

## 2. Contratos TypeScript (internos ao frontend)

```ts
// packages/frontend/src/copy/pt-br.ts — catálogo de textos (i18n-ready, sem strings soltas na UI nova)
export const QUADRANT_NAMES: readonly string[]; // 9 nomes espaciais, índice = board
export function quadrantName(board: number): string; // RangeError fora de 0..8
export function pluralize(n: number, one: string, many: string): string;
export const COPY: {
  readonly hud: { readonly menu: string; readonly settings: string; readonly undo: string; readonly reset: string; readonly you: string; readonly ai: string };
  readonly hint: { readonly playIn: (board: number) => string; readonly free: string; readonly sendsTo: (board: number) => string; readonly sendsFree: string };
  readonly home: { readonly stats: (wins: number, streak: number) => string };
};

// packages/frontend/src/ui/grid-lines.tsx — "#" desenhado em SVG (macro e micro)
export type GridLinesVariant = 'macro' | 'micro';
export interface GridLinesProps { readonly variant: GridLinesVariant }
export function GridLines(props: GridLinesProps): JSX.Element; // 4 <line>, data-testid="grid-lines-<variant>"

// packages/frontend/src/ui/icons.tsx — ícones SVG inline por id
export type IconId = 'menu' | 'settings' | 'undo' | 'reset';
export function Icon(props: { readonly id: IconId }): JSX.Element;

// packages/frontend/src/ui/quadrant.tsx — nova prop
export interface QuadrantProps { /* ... */ readonly isPlayable: boolean }
```

Tokens novos em `styles/tokens.css` (os dois temas): `--line-macro-width`,
`--line-micro-width`, `--grid-inset` (recuo das pontas, em % do viewBox) e
`--line-micro-active`.

## 3. Tarefas (Trilha A, sem colisão)

| # | Arquivos exatos | Done Definition |
| :- | :--- | :--- |
| A1 | `src/copy/pt-br.ts` · `tests/copy/pt-br.test.ts` | 9 nomes únicos; `quadrantName(9)` lança `RangeError`; `pluralize` correto. |
| A2 | `src/ui/grid-lines.tsx` · `src/ui/board.tsx` · `src/ui/quadrant.tsx` · `src/ui/cell.tsx` · `src/styles/board.css` · `src/styles/tokens.css` · `tests/ui/board.test.tsx` | O DOM tem 1 `grid-lines-macro` e 9 `grid-lines-micro`; células fora do quadrante ativo têm `aria-disabled="true"` e, ao serem clicadas, chamam `onInvalidMove`; a dica usa o nome espacial. |
| A3 | `src/ui/icons.tsx` · `src/screens/GameScreen.tsx` · `src/screens/HomeScreen.tsx` · `src/styles/screens.css` · `tests/ui/game-screen.test.tsx` | O HUD tem exatamente 3 controles no topo (menu, placar, ajustes); Desfazer/Reiniciar ficam na barra inferior; o placar diz "Você"/"IA" no modo vs IA. |
| A4 | Validação visual | Screenshots a 375×812 e 800×670 nos dois temas: "#" reconhecível, ativo mais destacado que os inativos, nada fora da tela. |

## 4. Done Definition global

`npm run check` verde (typecheck + testes + `check-limits`) e A4 registrada no PR.

## 5. Fora de escopo

Redesenho da Home, i18n de outros idiomas (o catálogo já deixa preparado) e
mudanças de domínio ou IA.
