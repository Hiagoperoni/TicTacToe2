# ADR-008 — Direção visual minimalista, ergonomia multiplataforma e política de assets

**Status:** Aceita  
**Data:** 28/11/2026  
**Decisão de:** Hiago (dono do projeto)  
**Specs relacionadas:** [`SPEC-003`](../specs/SPEC-003-interface-jogavel.md) · [`SPEC-005`](../specs/SPEC-005-experiencia-polida-e-core-loop.md) · [`SPEC-006`](../specs/SPEC-006-publicacao-pwa-android-ios.md)

## Contexto

A revisão técnica do protótipo entregue na `SPEC-003` e das especificações existentes apontou quatro gargalos que impedem o TicTacToe2 de ser publicado como um produto acabado para **PC, Android e iOS**:

1. **Estética de protótipo de página web:** o tema atual ("Papel & Grafite" com `Georgia` e layout de documento) e a ausência de telas completas (Home, tutorial, pós-jogo, configurações) não entregam o acabamento visual limpo e envolvente esperado de um jogo abstrato moderno.
2. **Zoom cego no tabuleiro 9×9:** ao tocar em qualquer célula, o cliente substitui a grade inteira por apenas 1 quadrante, escondendo os outros 8 quadrantes — o que quebra a leitura estratégica no desktop e dificulta antecipar o redirecionamento no celular.
3. **Bloqueio de assets de publicação:** `scripts/check-limits.mjs` rejeita qualquer arquivo `.png`, `.svg`, `.jpg` ou áudio em todo o repositório, inviabilizando ícones PWA, ícones adaptativos Android, ícones/splash iOS e eventuais fontes locais.
4. **Falta de gate E2E e estratégia de empacotamento:** os testes atuais validam apenas `jsdom` com `FakeAi` e `AudioContext: null`, permitindo bugs graves em produção (`AudioContext` sem `new`, `FakeAi` no app principal, código morto) e sem caminho definido para lojas móveis.

## Decisão

Ficam estabelecidas cinco decisões estruturais para a evolução do produto:

1. **Empacotamento multiplataforma unificado (Web/PWA + Capacitor):**
   - **PC e Web Mobile:** `packages/frontend` é servido como **PWA** completo (instalável, funcionamento 100% offline com `WorkerAi`, atalhos de teclado e responsividade total).
   - **Android (Google Play) e iOS (App Store):** empacotamento nativo via **Capacitor** sobre o build estático `packages/frontend/dist`, reutilizando 100% do domínio e da IA de `packages/shared` e adaptando haptics, preferências, status bar e safe areas por portas de plataforma.

2. **Direção visual "Minimalismo Tátil Polido" (Claro + Escuro):**
   - Substituição do tema "Papel & Grafite" por um design system geométrico minimalista com **tema Claro** (padrão tátil estilo Apple Arcade / Two Dots) e **tema Escuro** alternável, respeitando `prefers-color-scheme` na primeira visita.
   - Tipografia sans-serif geométrica limpa, profundidade sutil em camadas, peças SVG com traço animado, destaque persistente da última jogada e camada **Canvas 2D dedicada apenas a partículas e efeitos de celebração** a 60 FPS (mantendo o grid principal em DOM/SVG acessível e nítido em qualquer DPI).

3. **Ergonomia adaptativa por dispositivo (fim do zoom cego):**
   - **Desktop / viewport largo (mouse e teclado):** o tabuleiro 9×9 permanece sempre inteiro na tela com **jogada em 1 clique** e preview tático ao passar o cursor/foco destacando o quadrante de destino sem ocultar os demais.
   - **Mobile / viewport estreito (toque):** o jogador escolhe entre **toque direto** (para telas confortáveis) ou **Zoom Inteligente com mini-mapa macro 3×3 sempre visível** sincronizado com o estado real, garantindo visão estratégica global mesmo com o quadrante ampliado. A seleção em 2 passos passa a trocar de célula em 1 toque ao clicar noutra célula válida.

4. **Política pragmática de assets ("Zero-Asset de gameplay, assets mínimos de publicação"):**
   - Todo o **gameplay** continua 100% procedural (SVG vetorial, Canvas 2D, síntese Web Audio API, zero arquivos `.mp3`/`.wav`/`.ogg`, bundle inicial `< 2 MB`).
   - `scripts/check-limits.mjs` passa a permitir uma **allowlist restrita** apenas em `packages/frontend/public/icons/`, `packages/frontend/public/manifest.webmanifest`, `packages/frontend/public/fonts/` e `packages/frontend/resources/` para ícones `.png`/`.svg`, splash screens e fontes `.woff2` estritamente necessários para PWA, Google Play e App Store.

5. **Gate E2E obrigatório para interface e áudio:**
   - Nenhuma SPEC de interface (`SPEC-005` em diante) é considerada concluída sem suíte **Playwright** executada em navegador real nos viewports **Desktop (`1280×800`)** e **Mobile (`390×844`)**, cobrindo partida contra `WorkerAi` real, alternância de tema, inicialização de `AudioContext` sem exceções e zero `pageerror`.

## Alternativas consideradas

| Alternativa | Motivo da rejeição |
| :--- | :--- |
| Reescrever o cliente em Godot ou Flutter | Descartaria o monorepo TypeScript, os contratos compartilhados `@ttt/shared/*` e exigiria reescrever ou fazer ponte FFI para o motor bitboard/MCTS e futuro multiplayer WebSocket. |
| Renderizar 100% da UI dentro de um `<canvas>` único | Perderia acessibilidade nativa (leitores de tela, navegação por teclado, `aria-label`), nítido texto responsivo e testabilidade direta com DOM, sem ganho real frente a SVG + camada Canvas 2D de FX. |
| Manter a proibição absoluta de imagens/ícones no repositório | Impede literalmente a geração de PWA instalável, Android `.aab` e iOS `.ipa`, que exigem ícones e splash screens rasterizados. |
| Manter zoom tela-cheia sem mini-mapa macro | Cega o jogador quanto ao estado global e quebra o raciocínio tático do Ultimate Tic-Tac-Toe. |

## Consequências

- `SPEC-003` é marcada como protótipo inicial evoluído/substituído pela [`SPEC-005`](../specs/SPEC-005-experiencia-polida-e-core-loop.md).
- A prioridade do roadmap passa a ser: **Passo 1 (`SPEC-005`: experiência polida + core loop)** → **Passo 2 (`SPEC-006`: publicação PWA + Android + iOS)** → **Passo 3 (`SPEC-004`: multiplayer serverless)**.
- `packages/shared/src/contracts/` ganha portas leves e agnósticas de plataforma (`PreferencesPort` e `HapticsPort`) para que a UI não se acople a APIs de navegador ou Capacitor.
- `scripts/check-limits.mjs` preserva o limite de `≤ 300` linhas por arquivo `.ts`/`.tsx` e continua bloqueando áudios/vídeos pesados e mídias fora da allowlist de publicação.
