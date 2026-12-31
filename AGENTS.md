# AGENTS.md — Ultimate Tic-Tac-Toe (TicTacToe2)

Monorepo TypeScript do Ultimate Tic-Tac-Toe: motor de domínio e IA offline
(`packages/shared`), cliente jogável (`packages/frontend`) e multiplayer
serverless (`packages/backend`), com TDD (`vitest`). Evoluindo em direção a
interface jogável, multiplayer (Cloudflare Durable Objects, ADR-009) e economia F2P.

Estrutura de pastas e nomenclatura de pacotes conforme
[`docs/adr/ADR-005-estrutura-monorepo-packages.md`](docs/adr/ADR-005-estrutura-monorepo-packages.md).

## Comandos

```bash
npm install
npm test              # vitest run (test suite inteira)
npm run test:watch    # vitest em watch mode (TDD)
npm run typecheck     # tsc --noEmit — deve passar sempre
npx tsx packages/shared/scripts/bench.ts  # benchmark dos presets
npm run deploy:web:preview  # prévia do site; o passo a passo está em docs/release/publicar-web.md
```

Regra: nenhuma task é entregue com `typecheck` ou testes vermelhos.

## Estrutura

```
AGENTS.md             regras gerais do projeto (este arquivo)
docs/prd/PRD.md       requisitos de produto (v1.0.0, aprovado)
docs/tdd/TDD.md       desenho técnico (v1.1.0, aprovado)
docs/adr/             decisões estruturais (ADR-001..023; ADR-007 não adotado, revogado pelo 009)
docs/specs/           SPEC-XXX contratos ativos (fonte da verdade p/ dev)
docs/specs/base/      referências de produto de onde nascem as SPECs

packages/shared/      Domínio + Application — ZERO dependências externas
  src/domain/         regras puras + bitboards + hash de Zobrist (SPEC-011)
  src/ai/             MCTS (arena + reaproveitamento), transposição, PRNG, dificuldades
  src/notation/       DAN, UTTT-FEN, PGN-UTTT, replay e link (SPEC-009)
  src/puzzles/        solver exato, pacote minerado e desafio do dia (SPEC-010)
  src/battle/         luta contra chefe: dano, relíquias, técnicas (SPEC-014)
  src/run/            campanha: mapa em ilhas, ouro, juros, lojas, folhas, cadernos e tintas (SPEC-015, SPEC-018, SPEC-020, SPEC-021, SPEC-023)
  src/versus/         partida com poderes: ofertas, motor, IA, sessão e replay (SPEC-032)
  src/ranked/         pontos Glicko-2, elos, proteção (SPEC-034)
  src/progress/       páginas lidas, o que se abre e união entre aparelhos (SPEC-018)
  src/contracts/      tipos/Zod compartilhados (criados por SPECs)
  tests/              espelho de src/: domain/ e ai/
  scripts/            benchmark e simuladores de equilíbrio (simulate-map, -items, -notebooks, -combo, -versus)
packages/frontend/    Presentation — roda no navegador
  src/battle/fx/      cenas da luta: objetos dos chefes, poeira e derrota (SPEC-027); o chefe no palco e o ataque de quem fecha (SPEC-028); dano e derrota em partes (SPEC-029)
  src/battle/fx/      (continua) canvas do elenco, marcas no tabuleiro, trilha das cenas e a Dona Ana em cena (SPEC-030)
  src/audio/          sons por receita, sem arquivo: efeitos e ruídos de cena (SPEC-030)
  src/dev/            bancada de cenas, só em desenvolvimento: `/?lab`, `/?lab=art` (SPEC-030) `/?lab=rank` (SPEC-034), `/?lab=mapa`, `/?lab=previa` e `/?lab=loja` (SPEC-040)
  src/run/preview/    prévia animada dos itens da loja, jogada no motor de verdade (SPEC-030)
  src/versus/         tela da partida com poderes (SPEC-032)
  src/ranked/         badges dos elos, página e cena dos pontos (SPEC-034)
  src/worker/         Web Worker: estado → jogada (já existe)
  src/locales/        um JSON por língua; `pt-BR.json` é a fonte (SPEC-016)
  src/i18n/           escolha, formato e troca de língua
  src/characters/     Dona Ana e inimigos em pixel art (SPEC-017)
  src/items/          itens da loja em pixel art 16×16 (SPEC-020)
  src/story/          abertura, conversas, memórias do Bento e finais (SPEC-017, SPEC-030)
  src/lessons/        tutorial da História: lições, quando aparecem e onde ficam (SPEC-026)
  src/pixel/          paleta, letra, cenário, céu na hora do aparelho e logo em pixel art (SPEC-022, SPEC-030)
  src/pixel/places/   o lugar de cada chefe: ilha, mesa, moldura e enfeites (SPEC-040)
  src/home/           páginas do caderno na entrada (SPEC-022)
  src/a11y/           diálogo, camada, foco e avisos para leitor de tela
  src/                UI React/Canvas (nascem na SPEC-003)
packages/backend/     Infrastructure — Durable Objects (ADR-009) + Supabase
  src/                servidor autoritativo (nasce na SPEC-004)
vitest.config.ts      alias @ttt/shared/* → packages/shared/src/*
tsconfig.json         paths @ttt/shared/* · include de packages/*
```

## Convenções

- **Domínio puro**: `packages/shared/src/domain/` não importa nada externo,
  não usa timer, rede, DOM nem UI. Funções puras `(state, move) => newState`.
- **Import entre pacotes**: só pelo alias `@ttt/shared/*`
  (ex.: `import { applyMove } from '@ttt/shared/domain'`). Import relativo
  cruzando `../` de um pacote para outro é proibido.
- **Estado imutável**: `readonly` nos tipos; nunca mutar `GameState`.
- **Nomenclatura**: código e identificadores em inglês; docs, comentários e
  ADRs em português. Arquivos kebab-case. Pastas de `docs/` em minúsculas.
- **Numeração SPEC-XXX**: sequencial, em `docs/specs/SPEC-XXX-<slug>.md`;
  ADRs em `docs/adr/ADR-NNN-<slug>.md`.
- **PRNG determinístico**: toda busca aceita semente; mesma semente + mesmo
  orçamento ⇒ mesma jogada.
- **Idiomas**: a partir da SPEC-016, todo texto visível novo ou alterado entra em
  **todas** as línguas de `packages/frontend/src/locales/` no mesmo PR (ADR-017).
- **Acessibilidade**: teclado, leitor de tela e contraste AA são critério de aceite
  de toda tela nova (ADR-017). Diálogo usa `a11y/Dialog`, camada usa `a11y/Layer`,
  aviso usa `announce`, animação em JS consulta `motionReduced()`.
- **Plataformas**: o jogo sai para PC (Steam), iOS e Android; toda tela nova cabe em
  375 px e em 1280×800 e funciona com toque, mouse e teclado (ADR-018).
- **TDD**: escrever teste falhando primeiro em `packages/shared/tests/`
  (ou no teste do pacote correspondente), depois implementar.

## Fluxo de especificação (obrigatório antes de dev)

1. Requisito vem de `docs/prd/PRD.md` e `docs/tdd/TDD.md`, de
   `docs/specs/base/*` ou de pedido direto do usuário.
2. Escrever `docs/specs/SPEC-XXX-*.md` contendo:
   - contrato TypeScript das interfaces de fronteira (client ↔ engine,
     client ↔ servidor);
   - matriz de tarefas paralelas **Trilha A (Client/UI/Hooks)** e
     **Trilha B (Engine/Multiplayer/Infra)** com arquivos exatos por task;
   - critério de aceite mensurável ("Done Definition") por task.
3. Submeter ao Tech Lead para validação antes do dispatch.
4. Decisão estrutural → ADR novo em `docs/adr/ADR-NNN-<slug>.md`.

## Guardrails de fatiamento

- PROIBIDO duas tasks na mesma branch/arquivo que forcem um dev a esperar
  o outro. Se elas colidirem, refatorar o corte.
- PROIBIDO requisito ambíguo: sem contrato de tipos TypeScript ou sem
  critério de aceite testável, a task não existe.
- Trilha A usa **mocks do contrato** (implementação fake em
  `packages/frontend/src/mocks/`); Trilha B não toca em UI.
- Contratos compartilhados ficam em `packages/shared/src/contracts/`,
  arquivo novo de propriedade da SPEC que o cria; depois de aprovado é
  read-only para ambas as trilhas.
- Frontend e backend só conversam via contratos de `packages/shared` —
  nenhum import de `packages/frontend` em `packages/backend` ou vice-versa.

## Roadmap atual

- [x] SPEC-001 regras/bitboards · [x] SPEC-002 MCTS · [x] Web Worker
- [x] Estrutura monorepo `packages/{shared,frontend,backend}` (ADR-005)
- [x] SPEC-003 protótipo inicial de interface (evoluída pela SPEC-005 após auditoria)
- [x] **Passo 1 — SPEC-005 experiência polida, minimalismo Claro/Escuro e core loop** (ADR-008)
- [x] **Passo 2 — SPEC-006 publicação multiplataforma (PWA + Android + iOS via Capacitor)**
- [x] SPEC-007 legibilidade do tabuleiro ("#" macro + "#" micro) e HUD enxuto, a partir de auditoria visual
- [x] **Passo 3 — SPEC-004 multiplayer serverless** (ADR-009) — Trilha B (núcleo puro + Durable Object + Worker) e Trilha A (`RoomClient` + `MockRoom` + `OnlineSession`) prontas
- [x] **Passo 4 — SPEC-008 partida online jogável** (lobby FIFO, Ghost Bot identificado, convite por link, tela com relógios, retomada no F5; ADR-010)
- [ ] Deploy Cloudflare (conta Free do dono) · contas + Glicko-2 (Supabase)
- [x] **Passo 5 — SPEC-009 notação UTTT-FEN/PGN e replay compartilhável** (ADR-011)
- [x] **Passo 6 — SPEC-010 puzzles táticos e Desafio do dia** (ADR-012)
- [x] **Passo 7 — SPEC-011 Zobrist, transposição e IA que lembra entre turnos** (ADR-013)
- [x] **Passo 8 — SPEC-012 skins (Madeira, Pixel Art, Papel e Lápis) e animações com profundidade** (ADR-014)
- [x] **Passo 9 — SPEC-013 cores de peça por símbolo, "Skins/Temas" e molduras** (padrão de skins em SPEC-013 §3)
- [x] **Passo 10 — SPEC-014 protótipo de luta da campanha roguelike** (ADR-015) — portão de diversão aprovado
- [x] **Passo 11 — SPEC-015 run de 5 lutas com loja, ouro e juros** — falta o dono jogar 3 runs (§7)
- [x] **Passo 12 — SPEC-016 idiomas (20) e acessibilidade** (ADR-017) — falta revisão nativa das traduções e ouvir com leitor de tela real
- [x] **Passo 13 — SPEC-017 Dona Ana, "Deu Velha" e três chefes** (ADR-016) — falta o dono jogar 3 runs (§7)
- [x] **Passo 14 — SPEC-018 cadernos, tintas, páginas em branco e ambiente da luta** — falta o dono jogar 3 cadernos (§7)
- [x] **Passo 15 — SPEC-019 quatro chefes novos e caminho sorteado** — falta o dono jogar 3 runs (§7)
- [x] **Passo 16 — SPEC-020 itens da loja: 18 relíquias, 4 acabamentos e 5 materiais, com desenhos** — falta o dono aprovar desenhos e jogar
- [x] **Passo 17 — SPEC-021 quatro tintas com prêmio, cadernos mais ricos e materiais à mostra na luta** — falta o dono jogar
- [ ] **Passo 18 — SPEC-022 identidade em pixel art e ritmo** (ADR-019) — etapas 1 a 4 (entrada, nome "The Last Cross"/"O Último X", luta, percurso, loja e história) e 7 (clássico, online, puzzles, replay e janelas) prontas; faltam 5 e 6
- [ ] Atos 2 e 3, fogueira e saco de peças — depois da SPEC-015
- [x] **Passo 19 — SPEC-023 mapa em ilhas, lacaios e lojas variadas** (ADR-020) — falta o dono jogar 3 runs (§7)
- [x] **Passo 20 — SPEC-024 controle de combo na loja** — falta o dono jogar 3 campanhas (§7)
- [x] **Passo 21 — SPEC-025 skins refeitas em pixel art, escolhas com tinta e Ajustes na História** — falta o dono jogar com cada skin (§5)
- [x] **Passo 22 — SPEC-026 tutorial da História, uma lição por vez** — falta o dono jogar do começo (§5)
- [x] **Passo 23 — SPEC-027 poderes que mudam o jogo e cenas da luta** — falta o dono jogar (§5)
- [x] **Passo 24 — SPEC-028 ilhas mais curtas e chefes em cena** — falta o dono jogar (§5)
- [x] **Passo 25 — SPEC-029 dano e derrota próprios de cada chefe** — falta o dono jogar (§5)
- [x] **Passo 26 — SPEC-030 quinze chefes, história, prévia da loja e rodadas com críticos** (ADR-021) — falta o dono jogar
- [x] **Passo 27 — SPEC-031 calibragem pelo jogador médio** (equilíbrio se mede com `simulate-map.ts … player=medium`) — falta o dono jogar
- [x] **Passo 28 — SPEC-032 partida com poderes contra a IA** (ADR-022) — falta o dono jogar (§10)
- [x] **Passo 29 — SPEC-034 pontos, elos e página da ranqueada** (ADR-023) — valer pontos espera o servidor (SPEC-035)
- [x] **Passo 30 — SPEC-036 rodadas de qualidade** (crítica, acessibilidade e jogo, com agentes testando, quatro vezes) — falta leitor de tela e celular reais
- [x] **Passo 31 — SPEC-038 mapa direto (luta, loja, chefe, loja) e brilho da próxima jogada** — falta o dono jogar (§6)
- [x] **Passo 32 — SPEC-039 vinte chefes e sombras com cor** — falta o dono jogar (§8)
- [x] **Passo 33 — SPEC-040 lugar de cada chefe** (ilhas, mesas, derrotas, prévias; Borrão sem poder de chefe) — falta o dono jogar (§4)
- [x] **Passo 34 — SPEC-041 derrotas do Moinho e dos Borrões, e páginas em branco sem duas lojas seguidas** — falta o dono jogar (§4)
- [ ] SPEC-033 online com poderes e correções da sala · SPEC-035 ranqueada no servidor — plano em `docs/specs/base/10-plano-online-e-poderes.md`
- [ ] Depois do jogo pronto: 3 DLCs (a 1ª, Elementos) e modo impossível contra IA — só anotado em `docs/specs/base/09-ideias-para-depois.md`
- [ ] Pie Rule, relógio Fischer e variantes (bases 01/03/05)
- [ ] Economia F2P e pagamentos (bases 04, 06) — após multiplayer
- [ ] Privacidade/AppSec (base 07) — checklist por release
