# SPEC-037 — Salvamento nativo e Android pronto para o teste fechado

**Status:** pronto e conferido no emulador (Android 16); falta jogar em aparelho real (§4). Pedido do dono (28/12/2026). Steam e iOS ficam para depois.

Fontes: [SPEC-006](SPEC-006-publicacao-pwa-android-ios.md) · [ADR-018](../adr/ADR-018-steam-ios-e-android-como-alvos.md)

## 1. O problema

No aplicativo, a campanha, as páginas lidas, os puzzles, os elos e as lições ficavam só no `localStorage` do WebView, que o
sistema pode apagar. As preferências iam também para o armazenamento nativo, mas ninguém as lia de volta.

## 2. O que muda

- **S1 Duas cópias.** Todo dado do jogo passa por `deviceStorage`. A leitura continua imediata, no `localStorage`; no aplicativo, cada gravação vai também para o armazenamento nativo.
- **S2 Vale a mais nova.** As duas cópias levam um número de revisão. Ao abrir, a nativa só repõe a do navegador se for mais nova; empate fica com a do navegador.
- **S3 Falha não estraga.** Se o armazenamento nativo não responder em 3 s, o jogo abre com o que houver e, nessa sessão, não grava por cima da cópia nativa.
- **S4 Celular novo.** O backup do Android leva só a cópia nativa; o resto do WebView fica de fora.
- **S5 Sem porta fechada na loja.** No aplicativo, um modo trancado não aparece, em vez de dizer "Em breve". Na web, nada muda.
- **S6 Link que abre.** Replay e convite saem com o endereço do site, não com o `https://localhost` do aplicativo.
- **S7 Sem service worker no aplicativo.** Os arquivos já vêm dentro dele.
- **S8 Assinatura fora do repositório.** O Gradle lê `android/keystore.properties`, ignorado pelo git; sem ele, a versão de loja sai sem assinatura.
- **S9 Identificador.** `com.thelastcross.game` no Android e no iOS, por escolha do dono, no lugar do nome antigo.
- **S10 Barras legíveis.** Relógio, bateria e botões do sistema ficam claros sobre a cor da tinta, em qualquer combinação de tema do jogo e do celular.
- **S11 Abre mesmo sem tamanho.** O Android pode abrir a página antes de lhe dar tamanho; o cenário espera, em vez de derrubar a tela.

## 3. Contratos e tarefas

```ts
/** packages/frontend/src/platform/device-storage.ts */
export interface NativeStore {
  readonly all: () => Promise<ReadonlyMap<string, string>>;
  readonly set: (key: string, value: string) => Promise<void>;
  readonly remove: (key: string) => Promise<void>;
}
export type OpenResult = 'web' | 'local' | 'restored' | 'failed';
export function openDeviceStorage(native: NativeStore | null, timeoutMs?: number): Promise<OpenResult>;
```

| # | Arquivos | Pronto quando |
| :--- | :--- | :--- |
| A1 | `platform/device-storage.ts`, `platform/native-store.ts`, `main.tsx` | testes de S1 a S3 passam, inclusive apagar o `localStorage` e reabrir |
| A2 | quem usava `localStorage` direto | nenhum uso direto fora de `platform/` (teste) |
| A3 | `home/LockedItem.tsx`, `App.tsx`, `screens/HomeScreen.tsx`, `platform/page-url.ts` | testes de S5 e S6 passam |
| B1 | `packages/frontend/android/` | `bundleRelease` gera o `.aab` assinado |

Tudo é cliente e empacotamento: não há Trilha B de servidor nem contrato novo em `packages/shared`.

## 4. O dono confere

Num celular Android: jogar uma luta, fechar o jogo no meio e reabrir; som depois do primeiro toque; botão voltar; barra de
cima e de baixo sem cobrir nada; jogar em modo avião.
