# ADR-011 — Notação UTTT-FEN v1, PGN-UTTT e link de replay

Status: **Aceito** (30/11/2026) · Origem: [SPEC-009](../specs/SPEC-009-notacao-e-replay.md) ·
Base: [`base/01`](../specs/base/01-regras-uttt-matematica.md) §1.2 e §8.

## Contexto

A base 01 §8 propõe três formatos: UTTT-FEN (posição), PGN-UTTT (partida) e
seed de puzzle. Eles vão alimentar o replay, o compartilhamento e, mais tarde, a
mineração de puzzles e o histórico ranqueado (`pgn_replay` no TDD). A redação da base
tem defeitos que impedem uma implementação literal:

1. **Exemplo de FEN inválido.** Cada quadrante aparece com 9 linhas (`3/3/…/3`),
   mas um micro-tabuleiro tem 3. Lido ao pé da letra, o formato tem 27 linhas por
   quadrante.
2. **Tabela DAN inconsistente.** A tabela diz `A3.b3` ⇒ `C8`, mas a própria fórmula
   dá `B9`.
3. **Campos sem uso hoje.** `Estado_Pie` cita uma regra que ainda não existe e
   `Contador_Halfmove` não tem função (UTTT não tem regra dos 50 lances).
4. **`FREE_MOVE(...)` no PGN é redundante.** A jogada livre já se deduz da posição,
   e marcá-la na mão abre espaço para o texto contradizer as regras.
5. **Cabeçalhos `White`/`Black`** não existem no jogo (as marcas são X e O).

## Decisão

1. **DAN completa** `Cn.cn`: coluna em letra e linha em número, macro em maiúscula e
   micro em minúscula. `A1` é o canto superior esquerdo. Índice de tabuleiro e de
   célula seguem a ordem por linhas (`índice = 3·linha + coluna`). Exemplos:
   `B2.b2` (centro absoluto), `A1.c3` (célula inferior direita do quadrante superior
   esquerdo), `A3.b3` (quadrante inferior esquerdo, célula de baixo no meio).
2. **UTTT-FEN v1** com **5 campos** separados por espaço:
   `<grade> <alvo> <vez> <pie> <ply>`.
   - **`grade`:** 9 quadrantes na ordem `A1 B1 C1 A2 … C3`, separados por `|`. Cada
     quadrante tem um prefixo opcional `[X]`/`[O]`/`[N]` (vencido ou neutro) e 3
     linhas de cima para baixo, separadas por `/`. Cada linha usa `x`, `o` e dígitos
     `1..3` para casas vazias seguidas.
   - **`alvo`:** `A1..C3`, ou `*` para jogada livre ou partida encerrada.
   - **`vez`:** `X` ou `O`.
   - **`pie`:** `-` na v1. Fica reservado para a futura Pie Rule.
   - **`ply`:** jogadas feitas.

   O decodificador é **estrito**. O prefixo, a vez (pela paridade das peças, já que
   X sempre abre) e o `ply` precisam bater com o que se deduz da grade. Qualquer
   divergência é erro tipado, nunca correção silenciosa.

   Posição inicial: `3/3/3|3/3/3|3/3/3|3/3/3|3/3/3|3/3/3|3/3/3|3/3/3|3/3/3 * X - 0`.
3. **PGN-UTTT.**
   - **Cabeçalhos:** `Event`, `Site`, `Date` (`AAAA.MM.DD`), `X`, `O`, `Result`
     (`1-0` · `0-1` · `1/2-1/2` · `*`), `Termination` (`line` · `deadlock` · `time` ·
     `resignation` · `abandon` · `unterminated`), `TimeControl` (`120+2`, só online),
     `Variant "standard"` e `FEN` (só quando a partida não parte da posição inicial).
   - **Lances:** em DAN, numerados por par (`1. B2.b2 B2.c3 2. …`), terminando no
     resultado.
   - **Leitura:** o parser aceita `FREE_MOVE(x)` como `x` e comentários `{…}`, para
     ler textos no formato da base. Rejeita `SWAP` (`PIE_UNSUPPORTED`).
   - **Validação:** cada lance é conferido pelas regras do domínio. O resultado tem
     que ser coerente com a posição final.
4. **Link de replay** `#replay=1.<lances>[&end=<w><r>]`.
   - **`lances`:** 2 dígitos por jogada (tabuleiro e célula, `0..8`), no máximo 162
     caracteres.
   - **`end`:** só aparece quando o fim não se deduz das regras (tempo, desistência,
     W.O.). `w` ∈ `X|O`; `r` ∈ `t|r|a`.
   - **Privacidade:** o link não carrega nome, sala, data nem identificador (Zero-PII,
     base 07).
5. **O histórico online é autoritativo.** O servidor guarda os códigos das jogadas
   (`0..80`) na sala e os devolve no `ROOM_STATE_SNAPSHOT` (campo opcional
   `history`). Quem recarrega a página no meio da partida continua com o replay
   completo.

## Consequências

- **Formatos fechados.** FEN, PGN e link ficam em `packages/shared/src/notation/`,
  puros e com ida e volta testada por propriedade em partidas aleatórias. Puzzles,
  ranking e replay usam a mesma fonte.
- **Sem custo.** O histórico na sala soma no máximo 81 números à memória e ao
  armazenamento do DO, muito abaixo dos limites do plano Free.
- **Evolução futura.** Pie Rule e variantes vão exigir FEN v2: o campo `pie` passa a
  aceitar outros valores, e o prefixo de versão do link (`1.`) permite mudar o
  formato sem quebrar links antigos.
- **Fora desta decisão.** A seed de puzzle diário (base 01 §8.3), com SHA-256 e
  LZ4, só entra com a mineração de puzzles.
