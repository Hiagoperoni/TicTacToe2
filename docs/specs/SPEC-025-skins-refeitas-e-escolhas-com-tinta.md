# SPEC-025 — Skins refeitas, escolhas com tinta e Ajustes na História

- **Status**: implementada; falta o dono jogar com cada skin (§5)
- **Origem**: pedido do dono em 23/12/2026
- **Depende de**: SPEC-012/013 (skins e cores), SPEC-022 (identidade em pixel art), ADR-014, ADR-019

## 1. O que o dono pediu

1. A Clássica como skin escolhida por padrão.
2. Nos menus, o escolhido marcado com a tinta do jogo, e não com um quadrado azul.
3. Ajustes dentro da campanha, que passa a se chamar **História**.
4. Madeira, Pixel Art e Papel com acabamento e animação no estilo do jogo, e sem defeitos, como não mostrar de quem é cada peça.

## 2. O que muda

### 2.1 Clássica como padrão
- `DEFAULT_SKIN` já era `classic`, mas quem escolheu outra skin antes continuava nela. As preferências ganham `skinEra`: escolha salva sem `skinEra: 2` volta **uma vez** à Clássica. As outras preferências, inclusive as cores das peças, ficam.

### 2.2 O escolhido leva tinta (`pixel/ink-art.ts`, `styles/ink.css`)
- **Botões só de texto** (modo, dificuldade, lado, nível, Ajustes, som e vibração ligados): mancha de tinta cheia, de borda irregular, com o violeta do X do logo.
- **Opções com desenho** (skins, cores, caminhos do mapa, cadernos, tintas, quadrante da técnica): borda pincelada, para o desenho continuar à vista.
- **Nos dois**: um X carimbado no canto, como quem marca a resposta na prova. A escolha não depende só da cor.
- A mancha se espalha em 200 ms e o carimbo bate em seguida; "Reduzir animações" desliga os dois.

### 2.3 História
- "Campanha" vira **História** nas 20 línguas. "Rever a história" vira "Rever a abertura", para não confundir com o modo.
- Botão de Ajustes em todas as telas da História: escolha do caderno, mapa, luta e loja. A janela abre por cima (`app/Dialogs.tsx`) e volta para onde se estava; Skins/Temas também, e a troca aparece na hora. O botão voltar do aparelho fecha primeiro a janela.
- No código continua `campaign`.

### 2.4 Skins refeitas
Superfície, borda, peças e enfeites em pixels do jogo (`--u`), animados em quadros. Madeira e Papel recebem a luz da janela e do abajur; a tela do Pixel Art tem luz própria.

| Skin | Superfície e borda | Peças | A jogada | Fechar um quadrante | Ambiente |
|---|---|---|---|---|---|
| Madeira | tábuas com veio e nós, sulco entalhado | nogueira e cerejeira com chanfro | cai, bate e solta lascas | bate com mais peso | folhas balançam; uma cai de vez em quando |
| Pixel Art | tela de fliperama com moldura | sprite 8×8 aceso | estica, achata e solta faíscas | pisca antes de firmar | lâmpadas nos cantos e faixa que desce |
| Papel e Lápis | bloco com espiral, pauta e margem | grafite e lápis vermelho | o risco aparece aos pedaços, na ordem da mão | o mesmo, mais devagar | lápis, fita adesiva |

Regras para toda skin, atual ou futura:
- quadrante liberado com contorno; os outros escurecem, mas a peça continua legível;
- peça com pelo menos 3:1 de contraste na superfície clara e na sombreada, com qualquer tinta, chefe ou cor comprada (testado);
- peça feita de preenchimento, nunca de contorno: é o que garante a etiqueta do retrato;
- as texturas são desenhadas em código (`skins/textures.ts`), sem arquivo de imagem.

### 2.5 Defeitos corrigidos
- Papel: a etiqueta de quem é X e quem é O aparecia vazia na luta.
- Papel: X e O tinham o mesmo cinza fora da campanha.
- Pixel Art: contorno engordava as peças e a sombra sujava o buraco do O.
- Pixel Art e Madeira: cores de peça desbotadas ou com pouco contraste.
- Mini-mapa e prévia do próximo quadrante usavam cores e letras que não eram as da skin.

## 3. Contratos

- `UserPreferences` não muda; `skinEra` existe só no que é salvo.
- `OpenSettings` (contexto) entrega a função que abre os Ajustes; `SettingsButton` não aparece sem ela.
- `<Sheet lightKey>` serve à luta e às outras telas.

## 4. Tarefas

| Trilha | Tarefa | Pronto quando |
|---|---|---|
| A | padrão e `skinEra` | teste de escolha antiga e nova |
| A | tinta das escolhas | testes da imagem; telas conferidas em 375 px, 812×375 e 1280×800 |
| A | História e Ajustes | teste abre, troca a skin e volta; 20 línguas sem corte |
| A | skins | testes de peça, contraste e etiqueta |
| B | nenhuma | regras e servidor não mudam |

## 5. Falta

- O dono jogar uma luta e uma partida clássica com cada skin.
- Revisão nativa dos textos novos.
