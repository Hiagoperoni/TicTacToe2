# SPEC-005 — Experiência polida, design system minimalista e core loop jogável

Fontes: [`docs/prd/PRD.md`](../prd/PRD.md) §1.2, §2, §4.2, §7.1, §7.3,  
[`docs/tdd/TDD.md`](../tdd/TDD.md) §1.2 e §6.3,  
[`base/05-ux-mobile-gamefeel-ai-harness.md`](base/05-ux-mobile-gamefeel-ai-harness.md),  
[`base/08-game-design-arquitetura.md`](base/08-game-design-arquitetura.md),  
[`ADR-005`](../adr/ADR-005-estrutura-monorepo-packages.md) · [`ADR-008`](../adr/ADR-008-direcao-visual-multiplataforma-e-assets.md).

Papel no roadmap: **Passo 1 — Jogo base publicável (evolução da [`SPEC-003`](SPEC-003-interface-jogavel.md))**.  
Status: **Implementada (aguardando validação visual ao vivo no Chrome)**.

---

## 0. Rastreabilidade (requisito → origem)

| ID | Requisito | Origem |
| :--- | :--- | :--- |
| R5.1 | Correção dos bugs críticos de produção: `WorkerAi` real no app (removendo `FakeAi` da UI de produção, `Map` por instância e `dispose()`), `synth.ts` com `new AudioContext()` real + receitas musicais completas (arpejo, acorde, clique, erro, mute), `local-session.ts` com `try/catch` anti-soft-lock (`aiError`), atraso humanizado da IA (250–450 ms, injetável em testes), seed aleatória por partida em produção, correção do screen shake preso e remoção de código morto (`auto-zoom.ts`, `motion.ts` não usado, componentes ociosos em `highlights.tsx`) | Auditoria técnica · PRD §4.2 · base05 §2.2 |
| R5.2 | Design System **"Minimalismo Tátil Polido"** com **Tema Claro** (padrão) e **Tema Escuro** alternável (respeitando `prefers-color-scheme` na 1ª visita), contraste WCAG AA, tipografia geométrica limpa, destaque persistente da última jogada e badge clara de `Free Move` | ADR-008 §2 · Decisão do dono |
| R5.3 | Ergonomia separada por dispositivo: **Desktop** (grade 9×9 sempre inteira, **1 clique** para jogar, hover tático destacando quadrante de destino, setas + Enter/Esc); **Mobile** (modo configurável entre **toque direto** e **Zoom Inteligente com mini-mapa macro 3×3 sincronizado** + 2-step corrigido onde tocar noutra célula troca a seleção em 1 toque) | ADR-008 §3 · PRD §7.3 · base05 §1.1–1.2 |
| R5.4 | Game Feel a 60 FPS: animação progressiva do traço SVG de X e O (`stroke-dashoffset`), linha animada sobre trincas vencedoras (micro e macro), camada Canvas 2D dedicada a partículas sutis na conquista de quadrante e vitória global, física spring fluida, respeito integral a `prefers-reduced-motion` e `HapticsPort` | PRD §7.1 · base05 §2.1 · ADR-008 §2 |
| R5.5 | Core Loop e telas completas cabendo em `100dvh` sem rolagem: **Home** (`vs IA` com dificuldade + escolha de lado `X`/`O`, `2 Jogadores Local`, `Como Jogar` interativo em 3 passos, streak local e tema/som), **Partida** (placar macro, turno/IA pensando, Desfazer no modo casual/2P, Reiniciar, Som/Tema/Config) e **Pós-Jogo** (resumo, linha vencedora visível ao fundo, atualização de streak e revanche em 1 toque) | PRD §2 · base08 · Decisão do dono |
| R5.6 | Persistência local Zero-PII via porta `PreferencesPort`: preferências (`theme`, `soundEnabled`, `hapticsEnabled`, `mobileInputMode`, `difficulty`) e estatísticas locais (`wins`, `losses`, `draws`, `currentStreak`, `bestStreak`) | PRD §1.2 (Zero-PII) · ADR-008 |
| R5.7 | Helper puro de linha vencedora em `packages/shared/src/domain/` (`winningLineCells`) para desenhar a linha da trinca vencedora (micro e macro) mantendo zero regra de jogo no frontend | AGENTS.md (Domínio puro) |
| R5.8 | Limites e governança: arquivos `.ts/.tsx` ≤ 300 linhas, `strict` sem `any`/`@ts-ignore`/`TODO`, bundle inicial < 2 MB, allowlist de assets de publicação em `scripts/check-limits.mjs` | ADR-008 §4 · PRD §7.1 |
| R5.9 | Gate E2E Playwright em navegador real (Desktop `1280×800` e Mobile `390×844`) validando partida completa contra `WorkerAi` real, troca de tema, `AudioContext` sem exceção e zero `pageerror` | ADR-008 §5 · TDD §6.3 |

---

## 1. Contratos TypeScript (fronteira client ↔ engine/plataforma)

**Task 0 (pré-dispatch):** os arquivos abaixo em `packages/shared/src/contracts/` são criados/atualizados junto com a aprovação desta SPEC e ficam **read-only** para as Trilhas A e B após o dispatch (`AGENTS.md`).

### 1.1 `packages/shared/src/contracts/ai-worker.ts` (evolução retrocompatível)

Adiciona `dispose?()` ao `AiPort` para liberar o Web Worker ao desmontar o app/sessão:

```ts
export interface AiPort {
  readonly request: (request: AiRequest) => Promise<AiResponse>;
  readonly dispose?: () => void;
}
```

### 1.2 `packages/shared/src/contracts/game-session.ts` (evolução retrocompatível)

Adiciona suporte a escolha de lado (`humanPlayer`), `undo()`, tratamento explícito de falha da IA (`aiError`) e sinalização do quadrante recém-conquistado (`lastCapturedBoard`):

```ts
import type { GameState, Move, Player } from '../domain';
import type { Difficulty } from '../ai/difficulty';

export type MatchMode = 'vs-ai' | 'local-2p';

export interface GameSnapshot {
  readonly state: GameState;
  readonly mode: MatchMode;
  readonly difficulty: Difficulty;
  readonly humanPlayer: Player;
  readonly turn: Player;
  /** true enquanto a IA calcula: a UI bloqueia toques do jogador humano. */
  readonly aiPending: boolean;
  readonly aiError: string | null;
  readonly canUndo: boolean;
  readonly lastMove: Move | null;
  readonly lastCapturedBoard: number | null;
}

export interface ResetOptions {
  readonly seed?: number;
  readonly difficulty?: Difficulty;
  readonly mode?: MatchMode;
  readonly humanPlayer?: Player;
}

export interface GameSession {
  readonly subscribe: (listener: () => void) => () => void;
  readonly getSnapshot: () => GameSnapshot;
  /** Jogada do jogador atual. Ilegal lança RangeError e não muda o snapshot. */
  readonly play: (move: Move) => void;
  readonly undo: () => void;
  readonly reset: (options?: ResetOptions) => void;
  readonly setDifficulty: (difficulty: Difficulty) => void;
}
```

### 1.3 `packages/shared/src/contracts/preferences.ts` (novo)

```ts
import type { Difficulty } from '../ai/difficulty';

export type ThemeId = 'light' | 'dark';
export type MobileInputMode = 'direct' | 'zoom-two-step';

export interface UserPreferences {
  readonly theme: ThemeId;
  readonly soundEnabled: boolean;
  readonly hapticsEnabled: boolean;
  readonly mobileInputMode: MobileInputMode;
  readonly defaultDifficulty: Difficulty;
}

export interface LocalStats {
  readonly wins: number;
  readonly losses: number;
  readonly draws: number;
  readonly currentStreak: number;
  readonly bestStreak: number;
}

export interface PreferencesPort {
  readonly loadPreferences: () => UserPreferences;
  readonly savePreferences: (prefs: UserPreferences) => void;
  readonly loadStats: () => LocalStats;
  readonly saveStats: (stats: LocalStats) => void;
}
```

### 1.4 `packages/shared/src/contracts/feedback.ts` (novo)

```ts
export type HapticEvent = 'tap' | 'confirm' | 'quadrantWin' | 'victory' | 'error';

export interface HapticsPort {
  readonly trigger: (event: HapticEvent) => void;
}
```

### 1.5 `packages/shared/src/contracts/index.ts`

Reexportar os tipos novos de `preferences.ts` e `feedback.ts` mantendo todas as exportações atuais.

---

## 2. Design System — "Minimalismo Tátil Polido" (Claro & Escuro)

### 2.1 Paleta de Cores e Tokens Semânticos

| Token | Tema Claro (padrão) | Tema Escuro | Uso semântico |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#F6F7FA` | `#0D1117` | Fundo principal da janela |
| `--bg-surface` | `#FFFFFF` | `#161B24` | Superfície dos quadrantes e cards |
| `--bg-elevated` | `#EEF1F6` | `#1F2633` | Modais, chips e mini-mapa |
| `--text-primary` | `#111827` | `#F3F4F6` | Títulos, placar e ações principais |
| `--text-secondary` | `#5B6475` | `#9CA3AF` | Rótulos, dicas e estado secundário |
| `--line-micro` | `#DCE2EC` | `#273042` | Divisórias internas 3×3 |
| `--line-macro` | `#242C3A` | `#475569` | Divisórias do macro-tabuleiro |
| `--mark-x` | `#2563EB` | `#60A5FA` | Jogador X (traço, carimbo, badge) |
| `--mark-x-soft` | `rgb(37 99 235 / 0.12)` | `rgb(96 165 250 / 0.16)` | Fundo sutil de quadrante vencido por X |
| `--mark-o` | `#E14B32` | `#FB7185` | Jogador O (traço, carimbo, badge) |
| `--mark-o-soft` | `rgb(225 75 50 / 0.12)` | `rgb(251 113 133 / 0.16)` | Fundo sutil de quadrante vencido por O |
| `--accent-active` | `#0EA5E9` | `#38BDF8` | Quadrante ativo obrigatório + foco |
| `--accent-preview` | `#D97706` | `#FBBF24` | Quadrante de destino (hover/seleção) |
| `--last-move-bg` | `rgb(14 165 233 / 0.12)` | `rgb(56 189 248 / 0.16)` | Realce persistente da última célula jogada |

### 2.2 Regras Visuais Obrigatórias

1. **Tipografia:** `--font-sans: 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif` com `font-variant-numeric: tabular-nums` no placar e contadores.
2. **Hierarquia do tabuleiro:** separação nítida entre linhas macro (`3px` sólidas com gap de respiro) e micro (`1px` sutil); quadrantes não elegíveis reduzem opacidade para `0.42` sem apagar o histórico; `Free Move` ilumina os quadrantes abertos com borda tracejada sutil e badge explicativa.
3. **Semiótica instantânea (< 0,5 s):**
   - **Onde jogar agora:** borda ativa luminosa suave (pulso sutil `1.2 Hz`, estático com `prefers-reduced-motion`).
   - **Última jogada:** célula destacada com fundo `--last-move-bg` e ponto/anel indicador até o lance seguinte.
   - **Para onde o lance manda o oponente:** no hover (Desktop) ou na pré-seleção (Mobile), o quadrante de destino acende `--accent-preview` no tabuleiro principal ou no mini-mapa 3×3; se o destino estiver resolvido, indica `"Jogada livre"`.
   - **Quadrante finalizado:** marcações internas ficam suaves (`0.28` opacidade), linha corta a trinca vencedora e o glifo macro central (`X`, `O` ou `—` para empate) aparece em destaque limpo.
4. **Camada de celebração (`fx-canvas.tsx`):** Canvas 2D sobreposto (`pointer-events: none`) emite 12–18 partículas geométricas discretas nas cores `--mark-x`/`--mark-o` ao conquistar quadrante e celebração contida na vitória global — sem poluição visual.

---

## 3. Matriz de tarefas paralelas (sem colisão de arquivos)

### Task 0 (pré-dispatch, read-only após aprovação)

- Arquivos: `packages/shared/src/contracts/{ai-worker.ts,game-session.ts,preferences.ts,feedback.ts,index.ts}` · `scripts/check-limits.mjs` (allowlist de ícones/manifest/fontes em `packages/frontend/public/{icons,fonts}` e `packages/frontend/resources`).
- Done Definition: `npm run check` verde com os contratos tipados e sem alteração de comportamento legado.

### Trilha B — Domínio e Sessão Pura (`packages/shared`, sem UI)

| # | Arquivos exatos | Depende de | Done Definition |
| :--- | :--- | :--- | :--- |
| B1 | `packages/shared/src/domain/bitboard.ts` · `packages/shared/src/domain/index.ts` · `packages/shared/tests/domain/bitboard.test.ts` | Task 0 | `winningLineCells(mask): readonly [number, number, number] \| null` retorna a trinca vencedora exata (ou `null`); 100% das 8 trincas testadas; zero dependências externas. |
| B2 | `packages/shared/src/session/local-session.ts` · `packages/shared/tests/session/local-session.test.ts` | Task 0 | Suporte a `humanPlayer: 1 \| 2` (se `2`, IA joga 1º lance no reset/init), `undo()` imutável (desfaz par humano+IA em `vs-ai`, 1 lance em `local-2p`), `try/catch` em `runAi` preenchendo `aiError` e destravando `aiPending = false`, `lastCapturedBoard`, atraso mínimo humanizado configurável (`minAiDelayMs`, default `0` em testes quando injetado, `280` ms padrão para app). |

### Trilha A — Cliente, Design System, UX e E2E (`packages/frontend`, sem tocar em `packages/shared/src` ou `packages/backend`)

| # | Arquivos exatos | Depende de | Done Definition |
| :--- | :--- | :--- | :--- |
| A1 | `packages/frontend/src/session/worker-ai.ts` · `packages/frontend/src/audio/{synth.ts,recipes.ts}` · `packages/frontend/src/platform/{web-preferences.ts,web-haptics.ts}` · `packages/frontend/tests/audio/synth.test.ts` · `packages/frontend/tests/session/worker-ai.test.ts` | Task 0 | `WorkerAi` com `Map` por instância + `dispose()`; `synth.ts` instancia `new AudioContext()` de verdade, suporta `setMuted()`, toca arpejo em `quadrantWin` e acorde em `gameOverWin`; teste unitário valida chamadas reais aos nós Web Audio com construtor mockado; `WebPreferences` (`localStorage` sob try/catch Zero-PII) e `WebHaptics` (`navigator.vibrate` seguro). |
| A2 | `packages/frontend/index.html` · `packages/frontend/src/styles/{tokens.css,base.css,board.css,screens.css,motion.css,index.css}` | Task 0 | Design System Claro + Escuro (`[data-theme="dark"]` / `:root`) sem `Georgia`, layout 100% encaixado em `100dvh` (360×640 e 1280×800 sem scroll), animações `stroke-dashoffset` e `@media (prefers-reduced-motion: reduce)` completo. |
| A3 | `packages/frontend/src/ui/{board.tsx,quadrant.tsx,cell.tsx,marks.tsx,mini-map.tsx,win-line.tsx,highlights.tsx,keyboard-nav.ts}` · `packages/frontend/src/ui/interaction/{two-step.ts,viewport.ts}` · remoção de `auto-zoom.ts` e `motion.ts` mortos · `packages/frontend/tests/ui/{board.test.tsx,interaction.test.tsx,highlights.test.tsx}` | B1, A2 | Desktop: grade 9×9 fixa + 1 clique + hover de destino; Mobile: suporte a `'direct'` e `'zoom-two-step'` com `MiniMap` 3×3 sincronizado; 2-step troca de célula em 1 toque ao clicar noutra célula; destaque da última jogada e `WinLine` SVG sobre trincas locais/macro. |
| A4 | `packages/frontend/src/ui/fx-canvas.tsx` · `packages/frontend/tests/ui/fx-canvas.test.tsx` | A2 | Overlay Canvas 2D 60 FPS com pool simples de partículas para conquista de quadrante e vitória global, respeitando `prefers-reduced-motion` e redimensionando por `ResizeObserver` com DPR. |
| A5 | `packages/frontend/src/screens/{HomeScreen.tsx,GameScreen.tsx,TutorialModal.tsx,ResultModal.tsx,SettingsModal.tsx}` · `packages/frontend/src/session/use-game-session.ts` · `packages/frontend/src/App.tsx` · `packages/frontend/tests/session/use-game-session.test.tsx` | B2, A1, A3, A4 | Core loop completo com `WorkerAi` real em produção (`FakeAi` só em `mocks/` e testes), seed aleatória por partida (`crypto.getRandomValues` / `Date.now`), seleção de modo/dificuldade/lado, tutorial 3 passos, modal de fim de jogo, placar/streak persistido, mudo e troca de tema Claro/Escuro funcionando ponta a ponta. |
| A6 | `packages/frontend/playwright.config.ts` · `packages/frontend/e2e/game.spec.ts` · `packages/frontend/package.json` (script `test:e2e`) | A5 | Playwright testa em Chromium Desktop (`1280×800`) e Mobile (`390×844`): abertura da Home, início de partida `vs-ai` contra `WorkerAi` real, resposta válida da IA, alternância Claro/Escuro, ausência de `pageerror` e clique sem exceção de áudio. |

---

## 4. Casos de teste obrigatórios

1. **`packages/shared/tests/domain/bitboard.test.ts`:** `winningLineCells` valida todas as 8 trincas possíveis e retorna `null` quando não há linha fechada.
2. **`packages/shared/tests/session/local-session.test.ts`:**
   - erro em `ai.request()` preenche `aiError` e volta `aiPending` para `false` (sem soft-lock);
   - `humanPlayer: 2` faz a IA jogar o primeiro lance automaticamente;
   - `undo()` restaura estado anterior (2 lances em `vs-ai`, 1 em `local-2p`) e bloqueia quando vazio ou `aiPending`;
   - `lastCapturedBoard` aponta o quadrante conquistado no último lance ou `null`.
3. **`packages/frontend/tests/audio/synth.test.ts`:** testa `createSynth()` com construtor `AudioContext` simulado verificando criação de osciladores/filtros/ganhos, `resume()` e modo silenciado (`muted`), além do fallback `null`.
4. **`packages/frontend/tests/session/worker-ai.test.ts`:** valida isolamento entre instâncias de `WorkerAi` e limpeza no `dispose()`.
5. **`packages/frontend/tests/ui/interaction.test.tsx`:**
   - modo Desktop (`direct`): 1 clique aplica a jogada imediatamente sem esconder os outros 8 quadrantes;
   - modo Mobile (`zoom-two-step`): 1º toque abre o foco exibindo o `MiniMap` macro 3×3; tocar em outra célula troca a seleção em 1 toque; tocar na mesma célula confirma;
   - última jogada (`data-last-move="true"`) visível na célula correta.
6. **`packages/frontend/e2e/game.spec.ts` (Playwright):**
   - Desktop 1280×800: iniciar `vs IA`, clicar 1×, aguardar jogada do `WorkerAi` real (turno volta ao jogador e `moveCount >= 2`), alternar tema Claro/Escuro, abrir tutorial;
   - Mobile 390×844: verificar ausência de overflow horizontal/vertical (`scrollHeight <= innerHeight`), fluxo de zoom com mini-mapa visível e confirmação em 2 toques;
   - Zero erros no console/página (`pageerror === 0`).

---

## 5. Done Definition global

- `npm run check` (`tsc --noEmit`, `vitest run`, `node scripts/check-limits.mjs`) 100% verde.
- `npm --workspace=@ttt/frontend run build` verde com bundle JS+CSS inicial bem abaixo de 2 MB.
- `npm --workspace=@ttt/frontend run test:e2e` verde em Desktop e Mobile.
- Zero `FakeAi` no caminho de produção de `App.tsx`; zero `any`, `@ts-ignore` ou `TODO`; arquivos `.ts/.tsx` ≤ 300 linhas.

---

## 6. Fora de escopo desta spec

- Manifesto PWA, Service Worker offline e empacotamento nativo Capacitor para Android/iOS (`SPEC-006`).
- Multiplayer autoritativo online e salas WebSocket (`SPEC-004`).
- Economia F2P, moedas, skins pagas e pagamentos (`base/04`, `base/06`).
- Analisador MCTS pós-jogo e variantes `FOG_OF_WAR` / `CHAOS_BLOCKED_CELLS` / Pie Rule (`base/01`, `base/08` — specs futuras).
