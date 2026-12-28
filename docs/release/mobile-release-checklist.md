# Checklist de Release Mobile (Android & iOS) — TicTacToe2

Ref.: [`SPEC-006`](../specs/SPEC-006-publicacao-pwa-android-ios.md) · [`ADR-008`](../adr/ADR-008-direcao-visual-multiplataforma-e-assets.md)

## 1. Pré-requisitos de validação (antes de qualquer build de loja)
1. Executar `npm run check` (typecheck, testes unitários e `check-limits.mjs`).
2. Executar `npm --workspace=@ttt/frontend run build` para gerar `packages/frontend/dist/`.
3. Executar `npx --workspace=@ttt/frontend cap sync` para sincronizar `dist/` com `android/` e `ios/`.

## 2. Android (Google Play — `.aab`)

Precisa do JDK 21 e do Android SDK 36, com `JAVA_HOME` e `ANDROID_HOME` apontando para eles.

1. **Chave de assinatura (uma vez só).** Crie fora do repositório e guarde uma cópia em lugar seguro:
   ```bash
   keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 4096 -validity 10000
   ```
2. **Diga ao Gradle onde ela está**, em `packages/frontend/android/keystore.properties` (ignorado pelo git):
   ```properties
   storeFile=C:/caminho/upload.jks
   storePassword=...
   keyAlias=upload
   keyPassword=...
   ```
3. **Gere o pacote**, na raiz do projeto. O número da versão sobe a cada envio, ou a loja recusa:
   ```bash
   npm run build:android
   cd packages/frontend/android
   ./gradlew bundleRelease -PversionCode=1
   ```
   Saída: `app/build/outputs/bundle/release/app-release.aab`. Sem o passo 2, ela sai sem assinatura e a loja recusa.
4. **Confira num aparelho** com `./gradlew installDebug`: lista em [SPEC-037 §4](../specs/SPEC-037-salvamento-nativo-e-android.md).
5. **Play Console → Teste fechado.** Conta pessoal criada depois de 13/11/2023 precisa de 12 testadores inscritos por 14 dias seguidos antes de pedir a publicação.
6. **Segurança dos dados (Data Safety):** o jogo não coleta nem compartilha dados. O progresso fica no aparelho e no backup do próprio Android, se a pessoa o usa.
7. **Política de privacidade:** a loja pede um endereço público. O rascunho está em [politica-de-privacidade.md](politica-de-privacidade.md).

O identificador `com.tictactoe2.uttt` **não muda depois do primeiro envio**. Para trocar antes: `capacitor.config.ts`, `android/app/build.gradle`,
`strings.xml`, a pasta de `MainActivity.java` e o projeto do iOS.

## 3. iOS (App Store — `.ipa`)
1. Em ambiente macOS com Xcode e CocoaPods instalados:
   ```bash
   npx --workspace=@ttt/frontend cap sync ios
   npx --workspace=@ttt/frontend cap open ios
   ```
2. Selecionar `App` target, configurar Team/Signing Certificate, confirmar **Portrait** marcado e executar **Product → Archive → Distribute App**.
3. **App Privacy (Zero-PII):** declarar **"Data Not Collected"**.
4. Validar `safe-area-inset-*` (Dynamic Island / barra inferior) e áudio Web Audio após o primeiro toque em iPhone físico ou simulador.
