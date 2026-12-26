# SPEC-012 — Skins (Madeira, Pixel Art, Papel e Lápis) e animações com profundidade

Fonte:
- [PRD](../prd/PRD.md) §Zero Pay-to-Win (monetização estética: skins);
- [`base/04`](base/04-economia-f2p.md) (cosmético básico "Skin de Peça");
- pedido direto do dono (06/12/2026): animações fluidas e elegantes, sombra discreta,
  profundidade e realidade, "sem perder o tom de jogo";
- *motion design skill* (LottieFiles/motion-design-skill, MIT) — tabelas de duração,
  easing, princípios de Disney adaptados, coreografia e acessibilidade;
- **[ADR-014](../adr/ADR-014-skins-procedurais-e-linguagem-de-movimento.md)**.

Status (06/12/2026): **Implementada** (Trilha B: contrato; Trilha A: skins + motion).

## 0. Crítica do estado atual

| # | Crítica | Severidade |
| :- | :--- | :--- |
| C1 | A peça "aparece": traço desenhado sem peso, sem queda, sem sombra. Não há sensação de objeto. | Alta |
| C2 | Um único visual. O PRD vende skins e não existe nem o mecanismo. | Alta |
| C3 | O tabuleiro é chapado no canvas: sem superfície, sem luz, sem profundidade. | Média |
| C4 | Conquista de quadrante = `scale(1.38→1)` genérico; não "carimba". | Média |
| C5 | Entrada do tabuleiro é um fade único; nada de coreografia. | Baixa |

## 1. Rastreabilidade

| Requisito | Origem | Critério |
| :- | :--- | :--- |
| R12.1 Catálogo `SkinId` (`classic`, `wood`, `pixel`, `paper`) e preferência persistida | C2 · base 04 | A1, B1 |
| R12.2 Skin aplicada por `data-skin` + `SkinContext`, sem imagens | ADR-014 §1 | A1, A2 |
| R12.3 Peças com geometria própria por skin (madeira entalhada, sprite 8×8, traço à mão com 3 variações determinísticas) | C2 | A2 |
| R12.4 Superfície física do tabuleiro (madeira com veio, folha de caderno, tela retrô) com sombra discreta de luz superior-esquerda | C3 | A3 |
| R12.5 Peça cai com antecipação → impacto (squash) → assentamento, sombra 50 ms depois | C1 · skill §Disney 1/2/5/8 | A4 |
| R12.6 Carimbo de quadrante com peso e sombra; coreografia de entrada em cascata ≤ 500 ms | C4 · C5 · skill §Choreography | A4 |
| R12.7 Inclinação 3D sutil do tabuleiro seguindo o ponteiro (≤ 3°), só com mouse e sem movimento reduzido | C3 | A5 |
| R12.8 Seletor de skin nos Ajustes com prévia ao vivo | C2 | A6 |

## 2. Contratos TypeScript

### 2.1 `packages/shared/src/contracts/skins.ts` (novo, propriedade desta SPEC)

```ts
export const SKIN_IDS = ['classic', 'wood', 'pixel', 'paper'] as const;
export type SkinId = (typeof SKIN_IDS)[number];
export const DEFAULT_SKIN: SkinId = 'classic';
export function isSkinId(value: unknown): value is SkinId;
```

### 2.2 Emenda a `contracts/preferences.ts` (SPEC-005)

```ts
export interface UserPreferences { /* …campos da SPEC-005… */ readonly skin: SkinId }
// DEFAULT_PREFERENCES.skin = DEFAULT_SKIN; valor salvo inválido ⇒ DEFAULT_SKIN
```

### 2.3 Fronteira de UI (`packages/frontend/src/skins/`)

```ts
export function SkinProvider(props: { skin: SkinId; children: ReactNode }): JSX.Element; // seta html[data-skin] + monta <SkinDefs/>
export function useSkin(): SkinId;                                // default 'classic' fora do provider
export function Mark(props: { id: MarkId; seed?: number; className?: string }): JSX.Element; // geometria por skin
export const SKIN_LABELS: Record<SkinId, { name: string; blurb: string }>;
```

## 3. Linguagem de movimento (aplicação da skill)

Personalidade: **Playful contido** (gaming 100–250 ms; overshoot 4–10%). Uma curva
assinatura para ~80% dos casos e três durações.

| Token | Valor | Uso (skill) |
| :- | :- | :- |
| `--ease-signature` | `cubic-bezier(0.2, 0, 0, 1)` | estados na tela (MD3 Standard) |
| `--ease-enter` | `cubic-bezier(0.05, 0.7, 0.1, 1)` | entradas (Emphasized) |
| `--ease-exit` | `cubic-bezier(0.3, 0, 1, 1)` | saídas (Accelerate) |
| `--ease-pop` | `cubic-bezier(0.175, 0.885, 0.32, 1.275)` | assentamento com overshoot |
| `--ease-float` | `cubic-bezier(0.37, 0, 0.63, 1)` | ambiente (seno) |
| `--dur-quick/standard/slow` | 160 / 260 / 420 ms | |

Coreografia da jogada: peça (primária, 0 ms) → sombra (secundária, +50 ms, amplitude
~50%) → onda no quadrante (+80 ms). Carimbo: antecipação 15% do tempo, impacto com
squash `[1.08, 0.92]`, sombra cresce no impacto. Entrada: 9 quadrantes em cascata
centro-para-fora, 35 ms entre anéis, total < 450 ms. Material por skin conforme ADR-014 §5.

## 4. Matriz de tarefas

### Trilha B — Contrato/Infra (não toca UI)

| Task | Arquivos | Done Definition |
| :- | :- | :- |
| B1 | `packages/shared/src/contracts/skins.ts`, `contracts/preferences.ts`, `contracts/index.ts`, `packages/shared/tests/contracts/skins.test.ts` | `isSkinId` aceita os 4 ids e rejeita resto; `DEFAULT_PREFERENCES.skin === 'classic'`; typecheck verde |

### Trilha A — Client/UI

| Task | Arquivos | Done Definition |
| :- | :- | :- |
| A1 | `frontend/src/skins/skin-context.tsx`, `platform/web-preferences.ts`, `App.tsx` | `html[data-skin]` reflete a preferência; skin inválida salva vira `classic` (teste) |
| A2 | `frontend/src/skins/marks/*.tsx`, `ui/marks.tsx`, `ui/cell.tsx` | cada skin renderiza `data-mark-skin=<id>`; papel escolhe variação por `seed` de forma determinística (teste) |
| A3 | `frontend/src/styles/skins/{wood,pixel,paper}.css`, `styles/tokens.css` | superfície, "#" e peças por tokens; classic visualmente inalterado exceto sombra |
| A4 | `styles/board.css`, `styles/motion.css` | só `transform`/`opacity` animados; durações dentro da tabela §3; reduced-motion zera tudo |
| A5 | `frontend/src/ui/motion/use-tilt.ts`, `ui/board.tsx` | inclinação ≤ 3°, desligada em toque e em reduced-motion (teste) |
| A6 | `screens/SettingsModal.tsx`, `styles/screens.css` | 4 cartões com prévia; clicar salva `skin` (teste) |

## 5. Fora de escopo

Posse/compra de skins (economia), sons por skin, skins de peça separadas da skin de
tabuleiro, Lottie/arquivos de animação (ADR-008 proíbe mídia).
