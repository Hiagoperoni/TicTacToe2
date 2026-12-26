# Checklist de Release Mobile (Android & iOS) — TicTacToe2

Ref.: [`SPEC-006`](../specs/SPEC-006-publicacao-pwa-android-ios.md) · [`ADR-008`](../adr/ADR-008-direcao-visual-multiplataforma-e-assets.md)

## 1. Pré-requisitos de validação (antes de qualquer build de loja)
1. Executar `npm run check` (typecheck, testes unitários e `check-limits.mjs`).
2. Executar `npm --workspace=@ttt/frontend run build` para gerar `packages/frontend/dist/`.
3. Executar `npx --workspace=@ttt/frontend cap sync` para sincronizar `dist/` com `android/` e `ios/`.

## 2. Android (Google Play — `.aab`)
1. Abrir `packages/frontend/android` no Android Studio (ou usar Gradle CLI com JDK 17+ e Android SDK instalados).
2. Configurar keystore de release fora do repositório (nunca commitar `.jks`/senhas).
3. Gerar o App Bundle assinado:
   ```bash
   cd packages/frontend/android
   ./gradlew bundleRelease
   ```
   Saída esperada: `app/build/outputs/bundle/release/app-release.aab`.
4. **Google Play Data Safety (Zero-PII):** declarar que o aplicativo **não coleta nem compartilha dados do usuário** (preferências e vitórias ficam apenas no dispositivo).

## 3. iOS (App Store — `.ipa`)
1. Em ambiente macOS com Xcode e CocoaPods instalados:
   ```bash
   npx --workspace=@ttt/frontend cap sync ios
   npx --workspace=@ttt/frontend cap open ios
   ```
2. Selecionar `App` target, configurar Team/Signing Certificate, confirmar **Portrait** marcado e executar **Product → Archive → Distribute App**.
3. **App Privacy (Zero-PII):** declarar **"Data Not Collected"**.
4. Validar `safe-area-inset-*` (Dynamic Island / barra inferior) e áudio Web Audio após o primeiro toque em iPhone físico ou simulador.
