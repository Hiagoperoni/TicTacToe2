# SPEC-006 — Publicação Multiplataforma (PWA + Android + iOS via Capacitor)

Fontes: [`docs/prd/PRD.md`](../prd/PRD.md) §1.1–1.2, §7.1, §7.3,  
[`ADR-005`](../adr/ADR-005-estrutura-monorepo-packages.md) · [`ADR-008`](../adr/ADR-008-direcao-visual-multiplataforma-e-assets.md) · [`SPEC-005`](SPEC-005-experiencia-polida-e-core-loop.md).

Papel no roadmap: **Passo 2 — Empacotamento e publicação em PC (Web/PWA), Android (Play Store) e iOS (App Store)**.  
Pré-requisito: conclusão da [`SPEC-005`](SPEC-005-experiencia-polida-e-core-loop.md).  
Status: **Implementada (PWA offline + projetos Capacitor `android/` e `ios/` gerados e sincronizados)**.

---

## 0. Rastreabilidade (requisito → origem)

| ID | Requisito | Origem |
| :--- | :--- | :--- |
| R6.1 | **PWA instalável e 100% offline (PC e Web Mobile):** `manifest.webmanifest`, ícones (`192×192`, `512×512`, `maskable`, `apple-touch-icon`), Service Worker com precache do bundle + `ai.worker.ts` funcionando sem internet | PRD §2, §7.1 · ADR-008 §1 |
| R6.2 | **Setup Capacitor em `packages/frontend`:** `capacitor.config.ts` (`appId`, `appName: "Ultimate Tic-Tac-Toe"`, `webDir: "dist"`), geração e versionamento da configuração dos projetos `android/` e `ios/` | ADR-008 §1 · Pedido do dono |
| R6.3 | **Adaptadores nativos pelas portas da SPEC-005:** `capacitor-haptics.ts` (`@capacitor/haptics`), `capacitor-preferences.ts` (`@capacitor/preferences`), sincronização da `StatusBar` com tema Claro/Escuro, ocultação suave do `SplashScreen` após 1º render e botão Voltar do Android (`@capacitor/app`) | ADR-008 §1 · SPEC-005 §1.3–1.4 |
| R6.4 | **Ergonomia nativa mobile:** `env(safe-area-inset-*)` (notch, Dynamic Island, barra de gestos), orientação travada em retrato no celular, bloqueio de `user-select`, menu de toque longo e pull-to-refresh acidental (`overscroll-behavior: none`) | PRD §7.3 · ADR-008 §1 |
| R6.5 | **Preparação para lojas (Google Play & App Store):** ícones adaptativos Android, AppIcon e LaunchScreen iOS, scripts de sync/build para `.aab` (release) e `.ipa` (Xcode), declaração de privacidade **Zero-PII** ("Sem coleta de dados" / Data Safety vazio) | PRD §1.2, §8.1 · ADR-008 §4 |
| R6.6 | **Experiência PC/Desktop:** janela standalone via PWA (`display: standalone`, `shortcuts` para "Vs IA" e "2 Jogadores") e foco/atalhos completos de teclado; empacotamento Tauri fica documentado como extensão opcional caso se deseje distribuir `.exe`/`.dmg` em loja desktop | PRD §1.1 · ADR-008 §1 |
| R6.7 | **Validação e gates:** `npm run check`, `npm --workspace=@ttt/frontend run build`, verificação do manifesto + Service Worker offline no Playwright/Lighthouse e smoke test em emulador Android/iOS | ADR-008 §5 · TDD §6.3 |

---

## 1. Fronteira de Plataforma (sem acoplar a UI)

A UI em `packages/frontend/src/screens/` e `src/ui/` nunca importa diretamente `@capacitor/*`. Toda integração nativa entra por uma fábrica única de plataforma (`packages/frontend/src/platform/create-platform.ts`):

```ts
import type { HapticsPort, PreferencesPort, ThemeId } from '@ttt/shared/contracts';

export interface PlatformBridge {
  readonly isNative: boolean;
  readonly preferences: PreferencesPort;
  readonly haptics: HapticsPort;
  readonly syncSystemTheme: (theme: ThemeId) => void;
  readonly onHardwareBack: (handler: () => boolean) => () => void;
}
```

- **Web / PWA:** usa `web-preferences.ts` + `web-haptics.ts` + atualização de `<meta name="theme-color">`.
- **Android / iOS (Capacitor):** usa `@capacitor/preferences` + `@capacitor/haptics` + `@capacitor/status-bar` + `@capacitor/app` (botão voltar fecha modais ou volta à Home antes de minimizar o app).

---

## 2. Matriz de tarefas paralelas (sem colisão de arquivos)

### Trilha A — PWA, Ícones, Safe Areas e Offline (`packages/frontend`)

| # | Arquivos exatos | Depende de | Done Definition |
| :--- | :--- | :--- | :--- |
| A1 | `packages/frontend/public/manifest.webmanifest` · `packages/frontend/public/icons/*` (192, 512, maskable, apple-touch-icon, favicon SVG/PNG) · `packages/frontend/index.html` | SPEC-005 | Ícones minimalistas consistentes com a marca; manifesto válido (`display: standalone`, `theme_color`, `background_color`, `shortcuts`). |
| A2 | `packages/frontend/vite.config.ts` (plugin PWA ou geração de `sw.js` determinística) · `packages/frontend/src/sw-register.ts` · `packages/frontend/e2e/offline.spec.ts` | A1 | Build gera Service Worker com precache completo; teste Playwright em modo `offline` abre o jogo e joga contra `WorkerAi` real. |
| A3 | `packages/frontend/src/styles/base.css` (safe-area-insets, `overscroll-behavior: none`, `touch-action: manipulation`, `-webkit-user-select: none` no tabuleiro) | SPEC-005 | Zero sobreposição em notch/Dynamic Island/gesture bar e sem zoom acidental de duplo-toque do sistema operacional. |

### Trilha B — Capacitor, Adaptadores Nativos e Release Mobile (`packages/frontend`)

| # | Arquivos exatos | Depende de | Done Definition |
| :--- | :--- | :--- | :--- |
| B1 | `packages/frontend/package.json` (`@capacitor/core`, `@capacitor/cli`, `@capacitor/app`, `@capacitor/haptics`, `@capacitor/preferences`, `@capacitor/status-bar`, `@capacitor/splash-screen`) · `packages/frontend/capacitor.config.ts` · `packages/frontend/resources/*` | A1 | `npx cap sync` executa sem erros; `check-limits.mjs` aprova a pasta `resources/` via allowlist do `ADR-008`. |
| B2 | `packages/frontend/src/platform/{create-platform.ts,capacitor-haptics.ts,capacitor-preferences.ts}` · `packages/frontend/tests/platform/platform-bridge.test.ts` | B1 | UI consome `PlatformBridge`; no ambiente web não carrega código nativo desnecessário; no nativo sincroniza `StatusBar` e trata `backButton`. |
| B3 | `packages/frontend/android/` (configuração Gradle/Manifest retrato + ícone adaptativo) · `packages/frontend/ios/` (Info.plist retrato + AppIcon + LaunchScreen) · `docs/release/mobile-release-checklist.md` | B1, B2 | Build Android (`./gradlew bundleRelease` gerando `.aab` em ambiente local/CI com JDK/Android SDK) e guia objetivo de assinatura/submissão Play Store e App Store Connect (Zero-PII). |

*(Nota: as tarefas `A3` e `B2` não colidem em arquivos, e `App.tsx` só recebe a troca da criação de `preferences`/`haptics` para `createPlatform()` ao integrar `B2`.)*

---

## 3. Critérios de Aceitação Globais (Done Definition)

1. `npm run check` (`tsc --noEmit`, `vitest run`, `node scripts/check-limits.mjs`) e `npm --workspace=@ttt/frontend run build` 100% verdes.
2. Teste Playwright `offline.spec.ts` confirma funcionamento completo sem rede (incluindo `WorkerAi`).
3. Auditoria PWA (Lighthouse) sem bloqueios de instalabilidade e sem uso de armazenamento pessoal (Zero-PII).
4. Smoke test executado em emulador/dispositivo Android (e iOS quando disponível em macOS/Xcode) validando safe-area, orientação retrato, haptics, áudio após primeiro toque e botão Voltar do Android.

---

## 4. Fora de escopo desta spec

- Compras In-App (IAP), assinaturas ou anúncios (`base/04`, `base/06`).
- Push notifications, login social (`google_sub`/`apple_sub`) ou rankings online (`SPEC-004` + specs futuras).
- Publicação empacotada via Tauri/Electron para lojas desktop (`.exe`/`.dmg`/Steam) — opcional após consolidação da versão PWA + Mobile.
