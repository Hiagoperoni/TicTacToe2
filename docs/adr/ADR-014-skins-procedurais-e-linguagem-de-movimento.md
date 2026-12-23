# ADR-014 — Skins procedurais e linguagem de movimento "objeto sobre a mesa"

> **Emenda (SPEC-025, 23/12/2026)**: os filtros SVG (`SkinDefs`) saíram; as superfícies agora são
> desenhadas em pixels por `skins/textures.ts` e o movimento é em quadros. O resto continua valendo.

Status: **Aceito** (06/12/2026) · SPEC: [SPEC-012](../specs/SPEC-012-skins-e-animacoes.md)

## Contexto

O PRD (§monetização) promete cosméticos — skins de tabuleiro e peças — como única
forma de gasto. O ADR-008 e `scripts/check-limits.mjs` proíbem imagens em `src/`.
O jogo tem hoje um único visual (Claro/Escuro) e animações funcionais, porém "chapadas":
a marca aparece, mas nada pesa, cai ou projeta sombra.

## Decisão

1. **Skins 100% procedurais.** Cada skin é: (a) um bloco de *tokens* CSS em
   `[data-skin='<id>']`, (b) uma geometria de peça em SVG inline escolhida por
   contexto React (`SkinContext`) e (c) filtros SVG compartilhados (`SkinDefs`,
   montado uma vez). Texturas (veio da madeira, pauta do caderno, scanlines) são
   gradientes CSS ou `feTurbulence` — zero arquivos de imagem.
2. **Escopo da skin = o tabuleiro.** A skin troca a superfície, o "#", as peças e o
   movimento; o *chrome* (HUD, menus) continua governado pelo tema Claro/Escuro. Para
   não quebrar a semiótica, toda skin mantém **X = família azul, O = família vermelha**
   (`--piece-x`, `--piece-o`), com contraste ≥ 3:1 sobre a própria superfície.
   *Emenda SPEC-013:* a cor da peça passou a ser cosmético comprável por símbolo; cada
   skin declara sua cor nativa (ex.: grafite no papel, vernizes na madeira) e um
   "material" que traduz a cor comprada — padrão em SPEC-013 §3.
3. **Tokens herdam, seletores não vazam.** Variáveis CSS respeitam o ancestral mais
   próximo com `data-skin`; por isso a prévia de skin nos Ajustes é só um elemento com
   outro `data-skin`. Regras estruturais por skin ficam no mínimo necessário.
4. **Linguagem de movimento única ("objeto sobre a mesa")**, derivada da *motion
   design skill* da LottieFiles: personalidade *Playful* contida (overshoot 4–10%),
   três camadas (primária = peça, secundária = sombra 40–60 ms depois, ambiente =
   respiração lenta do quadrante ativo e inclinação do tabuleiro), luz fixa no canto
   superior esquerdo (toda sombra cai para baixo/direita). Só `transform` e `opacity`
   são animados; sombras animadas são pseudo-elementos com gradiente, nunca
   `box-shadow`/`filter` em transição.
5. **Material dita o tempo** (tabela "Material-based" da skill): Madeira = rígido
   (×1,2, overshoot ~4%), Papel = papel (×1,0, traço desenhado em sequência como uma
   mão), Pixel = mecânico (`steps()`, sem interpolação, sombra dura deslocada).
6. **Movimento reduzido**: a regra global existente zera durações; a inclinação do
   tabuleiro e as respirações nem iniciam com `prefers-reduced-motion: reduce`.

## Consequências

- Uma skin nova custa: um arquivo CSS de tokens + (opcional) uma geometria de peça.
- A futura economia (base 04) só precisa de "posse" de `SkinId`; o render já existe.
- `UserPreferences` ganha `skin` (emenda à SPEC-005 registrada na SPEC-012).
- Animações por skin entram por variáveis (`--anim-piece`, `--anim-stamp`), então
  `board.css` continua único.
