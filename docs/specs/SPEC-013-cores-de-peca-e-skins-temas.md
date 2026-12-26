# SPEC-013 — Cores de peça, "Skins/Temas" e molduras

Fonte: pedido direto do dono (06/12/2026) após testar a SPEC-012 ·
[PRD](../prd/PRD.md) §Zero Pay-to-Win · [`base/04`](base/04-economia-f2p.md) (cosméticos) ·
[ADR-014](../adr/ADR-014-skins-procedurais-e-linguagem-de-movimento.md) (skins procedurais).

Status (06/12/2026): **Implementada.**

## 1. Requisitos

| Requisito | Critério |
| :- | :--- |
| R13.1 Botão exclusivo **"Skins/Temas"** (Home) e atalho nos Ajustes (dentro da partida) | A2 |
| R13.2 **Cor de peça** comprável **por símbolo** (X e O separados), aplicada sobre **qualquer** skin | B1, A1 |
| R13.3 Papel e Lápis: peças nativas em **grafite**; margem vermelha **na calha esquerda**, fora dos quadrantes | A3 |
| R13.4 Madeira rústica: veio forte, nós, vinheta; "#" **entalhado fundo**; peças em **vernizes** (nogueira × mogno) | A3 |
| R13.5 Skin e cor são **locais**: cada jogador vê só o que possui; o oponente nunca herda | A1, §4 |
| R13.6 **Moldura** por skin: galhos (madeira), espiral + fita (papel), cantoneiras (pixel) | A4 |
| R13.7 Fase de teste: **tudo liberado**, mas com o ponto de trava pronto | §4 |
| R13.8 Deploy atualiza de verdade: Service Worker com rede primeiro para o HTML | A5 |

## 2. Contratos

### 2.1 `packages/shared/src/contracts/piece-colors.ts` (novo)

```ts
export const PIECE_COLOR_IDS = ['default','blue','red','green','teal','purple','pink','orange','gold','graphite'] as const;
export type PieceColorId = (typeof PIECE_COLOR_IDS)[number];   // 'default' = cor nativa da skin
export interface PieceColors { readonly x: PieceColorId; readonly o: PieceColorId }
export const DEFAULT_PIECE_COLORS: PieceColors;                  // { x: 'default', o: 'default' }
export function isPieceColorId(v: unknown): v is PieceColorId;
export function parsePieceColors(v: unknown): PieceColors;       // inválido ⇒ 'default', campo a campo
```

### 2.2 Emenda a `UserPreferences`: `readonly pieceColors: PieceColors`.

### 2.3 Frontend

```ts
// skins/piece-colors.ts
export const PIECE_COLOR_CATALOG: Record<Exclude<PieceColorId,'default'>, { name: string; hex: string }>;
export function pieceTint(skin: SkinId, id: PieceColorId): string | null;          // null ⇒ nativa
export function tintVars(skin: SkinId, colors: PieceColors): Record<string,string>; // --tint-x/-o(+soft)
// skins/entitlements.ts
export const UNLOCK_ALL: boolean; export function ownsSkin(s): boolean; export function ownsPieceColor(side, c): boolean;
// skins/skin-frame.tsx
export function SkinFrame(): JSX.Element | null;
```

## 3. PADRÃO para toda skin nova (obrigatório)

A cor comprada é **uma matiz base** (`hex` no catálogo). A skin **não** tem cores de
peça fixas: ela declara a **cor nativa** e o **material** que traduz a matiz.

1. **Material** — em `skins/piece-colors.ts`, `MATERIAL[<skin>] = (hex) => string`
   (ex.: madeira = `color-mix(in oklab, hex 58%, #4a2a14)` = verniz tingindo a madeira;
   papel = cor misturada a grafite = lápis de cor; pixel = cor clareada = pixel aceso).
   O `Record<SkinId, …>` faz o TypeScript cobrar a entrada da skin nova.
2. **Tokens** — no bloco CSS da skin, a peça SEMPRE lê a tinta primeiro:
   ```css
   --piece-x: var(--tint-x, <nativa X>);       --piece-o: var(--tint-o, <nativa O>);
   --piece-x-soft: var(--tint-x-soft, <…>);    --piece-o-soft: var(--tint-o-soft, <…>);
   ```
3. **Geometria** — a peça (SVG em `skins/mark-shapes.tsx`) usa `currentColor` no
   corpo; realces e sombras são brancos/pretos translúcidos, nunca uma cor fixa, para
   funcionarem com qualquer matiz.
4. **Moldura** (opcional) — ornamento em `skins/skin-frame.tsx` + `--frame-out` na skin
   (reserva espaço); nunca sobre a área jogável; `pointer-events: none`.
5. **Prévia** — nada a fazer: "Skins/Temas" renderiza prévias com `SkinScope` +
   `tintVars`, o mesmo caminho do jogo.

## 4. Posse e privacidade

- Skin e cores vivem em `UserPreferences` (local) e **não** entram em nenhum payload
  online (`contracts/server-protocol.ts` inalterado). Cada cliente pinta o tabuleiro
  inteiro com os **próprios** cosméticos; o oponente não vê os seus.
- A cor é por símbolo: comprar "verde" no X não libera "verde" no O.
- `entitlements.ts`: `UNLOCK_ALL = true` na fase de teste. A economia troca isso por
  uma consulta ao inventário; a UI já desabilita e mostra 🔒 o que não é possuído.

## 5. Tarefas

| Task | Arquivos | Done Definition |
| :- | :- | :- |
| B1 | `shared/contracts/piece-colors.ts`, `preferences.ts`, `index.ts`, `tests/contracts/piece-colors.test.ts` | parse campo a campo; default = nativa |
| A1 | `skins/piece-colors.ts`, `skins/entitlements.ts`, `skins/skin-context.tsx`, `platform/web-preferences.ts` | `--tint-*` no html; `default` não define tinta (teste) |
| A2 | `screens/SkinsModal.tsx`, `screens/SettingsModal.tsx`, `screens/HomeScreen.tsx`, `App.tsx` | botão "Skins/Temas"; escolher cor salva só o símbolo escolhido (teste) |
| A3 | `styles/skins.css`, `skins/skin-defs.tsx` (`ttt-carve`) | madeira entalhada e rústica; papel grafite com margem na calha |
| A4 | `skins/skin-frame.tsx`, `ui/board.tsx`, `styles/skins.css` | moldura por skin, nenhuma na clássica (teste) |
| A5 | `public/sw.js`, `public/_headers` | HTML rede-primeiro; cache `v2` descarta o antigo |
