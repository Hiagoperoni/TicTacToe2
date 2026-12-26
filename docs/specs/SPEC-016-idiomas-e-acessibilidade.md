# SPEC-016 — Idiomas e acessibilidade

Fonte: pedido direto do dono (22/12/2026) · [ADR-017](../adr/ADR-017-idiomas-e-acessibilidade-desde-o-inicio.md)

Status (22/12/2026): **Aprovada pelo dono e implementada.** Falta ouvir uma luta com leitor de
tela real e a revisão das traduções por falantes nativos (§9).

Objetivo: o jogo inteiro em 20 línguas e utilizável por teclado, leitor de tela e
pessoas com baixa visão. Vem **antes** da [SPEC-017](SPEC-017-dona-ana-e-chefes.md):
assim a história já nasce traduzida e nada precisa ser refeito.

## 1. Rastreabilidade

| Requisito | Critério |
| :- | :- |
| R16.1 Um arquivo de textos por língua | I1, I2 |
| R16.2 As línguas pedidas, mais as que fizerem sentido | §2.1 |
| R16.3 Nenhum texto novo sem todas as línguas | I1–I4 |
| R16.4 Acessibilidade desde o início | I8–I13 |

## 2. Regras

### 2.1 Línguas

| Origem | Línguas |
| :- | :- |
| Pedidas | português (`pt-BR`), inglês (`en`), francês (`fr`), espanhol (`es`), chinês simplificado (`zh-Hans`), coreano (`ko`), japonês (`ja`), russo (`ru`) |
| África | suaíli (`sw`), hauçá (`ha`), amárico (`am`) |
| Oriente Médio | árabe (`ar`), persa (`fa`), turco (`tr`), hebraico (`he`) |
| Acrescentadas | alemão (`de`), italiano (`it`), hindi (`hi`), indonésio (`id`), vietnamita (`vi`) |

- São 20. O árabe também atende o norte da África; francês e português, parte do
  continente.
- `ar`, `fa` e `he` usam a interface da direita para a esquerda.
- Acrescentar uma língua = um JSON e uma linha no catálogo.

### 2.2 Escolha da língua

1. Na primeira visita, usa a primeira língua do aparelho que existir no catálogo.
   Variantes caem na base (`es-MX` → `es`, `pt-PT` → `pt-BR`, `zh-*` → `zh-Hans`).
2. Sem correspondência: inglês.
3. Em Ajustes, a lista mostra cada língua **no próprio nome** (日本語, العربية). Vale na
   hora, sem recarregar e sem perder a partida ou a run.
4. Se o arquivo de uma língua não puder ser baixado, a tela fica na língua atual e avisa.
5. Sem internet funcionam a língua em uso e as que já foram abertas no aparelho.

### 2.3 Formato dos textos

```json
{
  "shop.reroll": "Trocar cartas · {price}",
  "shop.uses": { "one": "{n} uso por luta", "other": "{n} usos por luta" }
}
```

- Chave plana em inglês, `área.nome`. Variável entre chaves.
- Plural é um objeto com as formas que a língua usa (`Intl.PluralRules`): o árabe tem
  seis, o russo quatro, o japonês uma. Decide sempre pela variável `n`.
- Frase inteira por chave. Proibido montar frase juntando pedaços.
- Algarismos sempre 0–9, para a conta do dano ser igual em toda língua.
- Título da página, `lang` e `dir` do documento acompanham a língua.

### 2.4 Direita para a esquerda

- A interface espelha; **o tabuleiro, a conta `30×2 = 60` e os números, não**. A posição
  das casas é regra do jogo.
- CSS usa propriedades lógicas (`margin-inline-start`). Hoje há 25 declarações físicas
  a revisar: 11 de margem, borda ou alinhamento e 14 de posição.

### 2.5 Acessibilidade (WCAG 2.2 AA)

| Tema | Regra |
| :- | :- |
| Teclado | Tudo que se faz com toque se faz com teclado, com foco visível. Setas andam no tabuleiro; diálogo prende o foco e o devolve ao fechar |
| Leitor de tela | Cada lance, dano, vida perdida, aviso de golpe, compra e resultado é anunciado em uma frase, sem repetir |
| Contraste | Texto ≥ 4,5:1; texto grande, peças e controles ≥ 3:1, no Claro e no Escuro |
| Cor | Nunca é o único sinal: vem com forma, ícone ou texto |
| Texto grande | A 200% nada é cortado nem fica inalcançável |
| Toque | Botões com 44 px; células do tabuleiro com ao menos 24 px ou zoom |
| Movimento | Ajuste próprio **Reduzir animações** (Automático, Sim, Não), além do sistema |
| Tempo | A campanha não tem relógio; a sequência do golpe pode ser pulada ou deixada lenta |
| Som e vibração | Nunca são o único aviso |

## 3. Contratos TypeScript

### 3.1 `packages/shared/src/contracts/preferences.ts` (emenda à SPEC-005)

```ts
export const LANGUAGE_CODES = [
  'pt-BR', 'en', 'fr', 'es', 'zh-Hans', 'ko', 'ja', 'ru', 'sw', 'ha',
  'am', 'ar', 'fa', 'tr', 'he', 'de', 'it', 'hi', 'id', 'vi',
] as const;
export type LanguageCode = (typeof LANGUAGE_CODES)[number];

// UserPreferences ganha:
//   readonly language: LanguageCode | 'auto';          padrão 'auto'
//   readonly reducedMotion: 'auto' | 'on' | 'off';     padrão 'auto'
//   readonly hitPace: 'normal' | 'slow';               padrão 'normal'
// Preferência salva sem estes campos recebe o padrão; nada do que existe se perde.
```

### 3.2 `packages/frontend/src/i18n/types.ts` (novo)

```ts
import type source from '../locales/pt-BR.json';

export type MessageKey = keyof typeof source;
export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { readonly other: string };
export type Messages = Readonly<Record<MessageKey, string | PluralForms>>;
export type MessageValues = Readonly<Record<string, string | number>>;

export interface LanguageInfo {
  readonly code: LanguageCode;
  readonly nativeName: string;
  readonly dir: 'ltr' | 'rtl';
  readonly review: 'native' | 'pending'; // revisado por falante nativo?
  readonly load: () => Promise<Messages>;
}

/** Variável faltando lança erro no desenvolvimento e nos testes. */
export type Translate = (key: MessageKey, values?: MessageValues) => string;

export interface I18n {
  readonly language: LanguageCode;
  readonly dir: 'ltr' | 'rtl';
  readonly t: Translate;
  readonly setLanguage: (choice: LanguageCode | 'auto') => Promise<'ok' | 'failed'>;
}
```

## 4. Invariantes (critérios de aceitação)

| # | Invariante | Teste |
| :- | :- | :- |
| I1 | **Completo.** Toda língua tem exatamente as chaves de `pt-BR.json`, nenhuma vazia. | `tests/i18n/locales.test.ts` |
| I2 | **Variáveis.** Cada texto usa as mesmas variáveis da fonte e nenhuma outra. | `locales.test.ts` |
| I3 | **Plural.** Cada texto com plural tem todas as formas que `Intl.PluralRules` pede para aquela língua. | `locales.test.ts` |
| I4 | **Nada esquecido.** Fora de `src/locales`, nenhum texto visível em `.tsx` (conteúdo, `aria-label`, `title`, `placeholder`). Texto idêntico ao português em outra língua falha, salvo lista de exceções (nomes próprios). | `scripts/check-texts.mjs`, `locales.test.ts` |
| I5 | **Escolha.** A tabela do §2.2 bate, inclusive variantes e língua desconhecida. | `tests/i18n/detect.test.ts` |
| I6 | **Troca ao vivo.** Mudar a língua no meio da luta muda os textos e mantém o estado; falha ao baixar mantém a atual e avisa. | `tests/i18n/provider.test.tsx` |
| I7 | **Direção.** `ar`, `fa` e `he` põem `dir="rtl"` no documento e `dir="ltr"` no tabuleiro e nas contas. | `provider.test.tsx` |
| I8 | **Teclado.** Uma luta e uma compra completas só com teclado. | `tests/a11y/keyboard.test.tsx` |
| I9 | **Anúncios.** Uma frase por acontecimento do §2.5, em ordem, sem repetição. | `tests/a11y/announce.test.tsx` |
| I10 | **Contraste.** Todos os pares de texto e fundo dos tokens passam, Claro e Escuro. | `tests/a11y/contrast.test.ts` |
| I11 | **Estrutura.** Zero violação do `axe-core` em Home, luta, loja, ajustes e diálogos. | `tests/a11y/axe.test.tsx` |
| I12 | **Movimento.** O ajuste vence o sistema nos dois sentidos. | `tests/a11y/motion.test.tsx` |
| I13 | **Cabe.** Alemão, russo, árabe e hindi a 375 px, e português a 200%, sem corte nem rolagem lateral. | conferência no navegador (§7) |

## 5. Desenho

- **Migração sem mudar o português:** todo texto atual sai igual; os testes de tela
  existentes continuam verdes com `pt-BR` fixo no ambiente de teste.
- `src/copy/*.ts` some ao fim. `piece-colors.ts` e `skin-catalog.ts` passam a guardar chaves.
- O texto gravado em replays e PGN (`Puzzle tático`) é dado e não muda; a tela traduz.
- **Fontes:** as do sistema, que já cobrem as escritas da lista. Nada novo a baixar.
- **Dependência nova, só de desenvolvimento:** `axe-core`, em `packages/frontend`.
- **Traduções:** Claude escreve as 19, a partir do glossário. Entram como `pending` até
  um falante nativo revisar. Suaíli, hauçá e amárico são as de maior risco e as primeiras
  a pedir revisão.

### 5.1 O que mudou ao construir

- O núcleo é um armazém fora do React (`src/i18n/{store,use-i18n,names}.ts`), não um
  `provider`: a língua carrega antes do primeiro desenho e o motor de luta também o usa.
  O teste da troca ao vivo é `tests/i18n/live.test.tsx`.
- **Plural:** cada texto traz as formas que ocorrem de 0 a 1000. A forma `zero`, quando
  existe, vale para o 0 exato em qualquer língua.
- **Lista de línguas:** é o seletor nativo do aparelho, dentro de Ajustes, em vez de uma
  janela própria: já funciona com leitor de tela e teclado.
- **Números na escrita da direita para a esquerda** são isolados pelo formatador, para
  `30×2` e `+4` não se inverterem no meio da frase.
- **Peças de acessibilidade:** `src/a11y/{Dialog,Layer,announcer,focus,radio-keys,use-move-announcer}`.
- O tabuleiro virou uma parada só do Tab; as setas passam por quadrantes encerrados.
- Cores de texto próprias em `tokens.css` (`--accent-active-text`, `--accent-preview-text`,
  `--mark-o-text`): os tons originais ficavam abaixo de 4,5:1 no Claro.

## 6. Matriz de tarefas

O C0 vem primeiro. Nenhum arquivo aparece em duas tarefas.

| Task | Arquivos exatos (em `packages/frontend`, salvo indicação) | Done Definition |
| :- | :- | :- |
| **C0** Contratos | `shared/src/contracts/preferences.ts`, `src/i18n/types.ts` | §3 revisado; preferência antiga carrega |
| **B1** Núcleo | `src/i18n/{format,detect,languages,provider}.ts(x)`, `tests/i18n/{format,detect,provider}.test.ts(x)` | I5–I7 verdes |
| **B2** Verificações | `tests/i18n/locales.test.ts`, `scripts/check-texts.mjs`, `package.json` da raiz (entra em `check`) | I1–I4 falham quando se remove uma chave, uma variável ou uma forma |
| **A1** Migração (após B1) | `src/locales/pt-BR.json`, `src/copy/*` (removidos), componentes que usam texto, `src/skins/{piece-colors,skin-catalog}.ts` | I4 verde; português idêntico ao atual |
| **A2** Ajustes (após A1) | `src/screens/{SettingsModal,LanguageModal}.tsx`, `src/platform/web-preferences.ts` | troca de língua, animações e ritmo do golpe |
| **A3** Acessibilidade (após A1) | `src/a11y/{Announcer,use-focus-trap}.tsx`, `src/styles/*.css`, `tests/a11y/*` | I8–I12 verdes |
| **B3** Traduções (após A1) | `src/locales/<19 línguas>.json`, `docs/i18n/GLOSSARIO.md` | I1–I3 verdes em todas |

## 7. Done Definition global

`npm run check` e build verdes. No navegador, uma luta e uma loja em português, alemão,
árabe, hindi e japonês, a 375 px e no desktop, Claro e Escuro; uma luta só com teclado.
Pacote inicial cresce no máximo 15 kB comprimidos.

## 8. Fora de escopo

- Vozes e dublagem.
- Páginas das lojas de aplicativos e nome no ícone: na publicação da SPEC-006.
- Chinês tradicional, português de Portugal e outras variantes.

## 9. Riscos

- **Tradução errada parecer oficial.** Por isso o aviso "tradução em revisão".
- **Migração grande.** São cerca de 360 textos só em `src/copy`. O A1 não muda
  nenhuma frase, para a revisão ser mecânica.
- **Leitor de tela real.** Os testes não substituem ouvir. Antes de considerar a
  acessibilidade pronta, alguém precisa jogar uma luta com TalkBack ou NVDA.
