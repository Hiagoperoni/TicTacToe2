# SPEC-022 — Identidade visual em pixel art e ritmo de jogo

Fonte: pedido direto do dono (23/12/2026) · decisão: [ADR-019](../adr/ADR-019-identidade-pixel-art-luz-contra-tinta.md) ·
telas: [`docs/arte/SPEC-022-identidade-visual.html`](../arte/SPEC-022-identidade-visual.html)

Status (23/12/2026): **Aprovada**. Etapas 1 a 4 (§4.1 a §4.3) e 7 (§2.12) prontas; faltam a 5 e a 6.

## 1. O que está errado hoje

| Problema | Onde |
| :- | :- |
| A primeira tela é um formulário; a campanha é um cartão entre outros | Entrada |
| Azul-noite frio, sem relação com sótão, papel e tinta | Todas |
| Pixel art em personagens e itens; botões e cartões de aplicativo | Todas |
| Sombra borrada e canto redondo ao lado de pixel quadrado | Todas |
| Perder termina em resumo, sem apontar o que vem depois | Fim da campanha |

## 2. Regras

### 2.1 Pixel

- Grade única por tela: 2× no celular (375 px = 188 pixels de jogo); no PC, o maior múltiplo inteiro que couber.
- Personagem 24×24, item 16×16, sem escala diferente na mesma tela, exceto títulos em 2× ou 3×.
- Contorno `ink` só em figura e peça. Objeto de cenário se separa por luz.

#### PC e celular

As duas versões têm as mesmas ações e o mesmo conteúdo; muda só a arrumação. Todas as telas da amostra mostram as duas.

| | Celular (em pé, 375 px) | PC (1280×800) |
| :- | :- | :- |
| Caderno | uma página | duas páginas abertas |
| Luta | chefe em cima, tabuleiro na largura toda, Dona Ana e técnicas embaixo | Dona Ana à esquerda, tabuleiro no centro, chefe à direita |
| O que o chefe faz | botão ao lado da foto, com a contagem de turnos; toque abre a explicação | aviso por extenso |
| Loja | duas colunas | uma fileira |
| Conta do golpe | no painel de recados, abaixo de Dona Ana | no painel de recados, abaixo do chefe |
| Toque e mouse | alvo de 44 px ou mais; ação principal na metade de baixo | foco visível e atalhos de teclado; dica ao passar o mouse |

A dica do mouse sempre abre também por toque e por foco. No iPhone, nada fica sob o entalhe ou a barra de baixo.
Na luta, tela deitada com 700 px ou mais de largura usa a versão de PC (inclui celular deitado); tela em pé, até a de tablet, usa a de celular.

### 2.2 Cor

| Família | Papel | Nunca |
| :- | :- | :- |
| Noite (roxos) | fundo e penumbra | texto sobre madeira |
| Madeira | mesa, estante | área de leitura |
| Papel | onde se lê e se joga | branco puro em área grande |
| **Dourado** | o que se toca ou se ganha | enfeite sem função |
| Azul | jogador, X | inimigo |
| Vermelho | rival, O, dano | botão principal |
| **Violeta** | a tinta: golpe e regra mudada | recompensa |
| Verde | abajur, objetos calmos | aviso |

Dourado e violeta são quase opostos no círculo de cores: recompensa e ameaça se distinguem sem ler.
Cor nunca informa sozinha: X e O têm formas próprias e golpe tem texto (ADR-017).

### 2.3 Luz, profundidade e sombra

- Três planos: sótão (escuro, pouco contraste), mesa (médio), papel (claro, maior contraste).
- Luz sempre de cima, à esquerda. Sombra dura, para baixo e à direita. Transição por pontilhado, só no cenário.
- O sol, a lua e o abajur também caem **sobre o caderno e o tabuleiro** (pedido do dono). O feixe é o mesmo da parede, com a cruz da janela no meio (`pixel/lights.ts`). No papel ele é cor lisa multiplicada, com pontos só na borda, e todo texto segue AA sob cada tinta.
- Com destino obrigatório, a luz do tabuleiro recua para 35%: quem brilha é o quadrante liberado.
- **O quadrante em que se pode jogar recebe a luz**; os outros ficam na penumbra.
- Brilho branco só em lâmpada, borda de etiqueta e quadrante ativo.

### 2.4 O que faz querer outra partida

| Motivo | No jogo |
| :- | :- |
| Competência | conta do dano aberta; vida perdida dourada antes de sumir; dica do chefe que venceu você |
| Escolha | loja mostra o próximo chefe: comprar vira plano |
| Curiosidade | chefe não visto e item fechado aparecem em silhueta |
| Meta à vista | "faltam 2 páginas para achar o Cofrinho", sempre com número verdadeiro |
| Fim que fica na memória | fim da campanha mostra o melhor golpe e o recorde antes do que faltou |
| Recomeço sem atrito | "Outra página" começa em 1 toque; "Continuar" é a primeira ação da entrada |
| Efeito na medida | três tamanhos de efeito; só Execução e recorde usam o maior |

### 2.5 O que não irrita, e o que é proibido

- Animação nunca bloqueia: toque adianta. Nenhuma passa de 600 ms, fora a virada de página.
- Sem piscar em tela cheia. "Movimento reduzido" desliga poeira, tremor e luz oscilante.
- **Proibido:** perder progresso por não entrar no dia; contagem regressiva falsa; "quase ganhou" inventado;
  notificação para chamar de volta; sorteio pago; esconder "Fechar o caderno".
- Fechar o caderno salva tudo e diz isso.

### 2.6 Base e limites dos estudos

| Achado | Uso aqui | Ressalva |
| :- | :- | :- |
| Competência e autonomia preveem prazer e vontade de voltar ([Ryan, Rigby e Przybylski, 2006](https://link.springer.com/content/pdf/10.1007%2Fs11031-006-9051-8.pdf)) | §2.4 | a teoria tem [crítica de 2024](https://arxiv.org/html/2405.12639v1) |
| Efeito médio ou alto rende mais que nenhum ou extremo; 3.018 pessoas ([Kao, 2020](https://improbable.com/tag/rpg/)) | três tamanhos | lido em resumo, não no artigo |
| Mudar a ordem dos eventos muda a lembrança do desafio ([Gutwin e outros, 2016](https://www.cs.mcgill.ca/~jeromew/data/COMP766/CHI2016/p5608-gutwin.pdf)) | fim da campanha | efeito misto sobre diversão |
| Texto escuro em fundo claro tende a ler melhor ([NN/g](https://www.nngroup.com/articles/dark-mode/)) | papel claro em sala escura | conforto varia por pessoa: há Dia e Noite |
| Sombra para o violeta e luz para o amarelo dão vida à rampa ([Slynyrd](https://slynyrd.com/blog/2018/1/10/pixelblog-1-color-palettes)) | paleta | prática de artistas |
| A União Europeia propôs regras contra design viciante ([análise](https://www.mofo.com/resources/insights/261217-game-changer-eu-digital-fairness-act)) | §2.5 | é proposta, ainda não é lei |

### 2.7 Contraste medido (AA pede 4,5 em texto e 3 em desenho)

| Par | Razão |
| :- | -: |
| texto no papel / na etiqueta | 13,0 / 10,9 |
| texto no botão dourado | 8,5 |
| X no papel / na penumbra | 7,0 / 5,9 |
| O no papel / na penumbra | 6,1 / 5,2 |
| texto claro no painel escuro | 8,7 |
| grade na penumbra | 3,6 |

### 2.8 Nome

| Língua | Nome |
| :- | :- |
| Português | **O Último X** |
| Todas as outras | **The Last Cross** |

- Sentido: a última página do caderno está em branco; Dona Ana marca o X que o Campeão não marcou. "Deu Velha" segue como nome do poder.
- O nome fica numa chave nova, `app.name`, nas 20 línguas, no título da página, no manifesto e nas lojas. Nas outras línguas não se traduz nem se translitera.
- O logo tem o mesmo X de tinta em todas; o nome completo é sempre texto acessível.
- Endereço do site, identificador do aplicativo e chaves de progresso salvo **não mudam** na troca, para ninguém perder progresso.
- "Ultimate Tic-Tac-Toe" continua como nome da regra do modo clássico.
- Antes da loja: pesquisar registro de marca dos dois nomes. A busca de 23/12/2026 só cobriu jogos chamados "The Last Cross". Na Steam, o nome fica restrito depois da revisão da página.

### 2.9 Cor das peças e cartaz da campanha

Pedido do dono em 23/12/2026.

- **Sua peça tem a cor da tinta** escolhida na campanha: Grafite, Azul, Vermelha ou Nanquim, igual à gota da escolha.
- **Cada chefe tem a sua cor.** Lacaios e minibosses, que são borrões, usam todos o mesmo marrom.
- Vale em todas as skins, cada uma no seu material. Só na campanha: clássico, online e puzzles seguem as cores de "Skins/Temas".
- Essas cores ficam fora da paleta do cenário (exceção à §2.2), porque precisam de 3:1 no papel e de distância entre si. A forma (X e O) continua dizendo de quem é a peça.
- **Cartaz**: tinta derramada sobre a folha, com X e O respingados, no lugar do sol, que brigava com a lua no modo escuro.

### 2.10 Modos trancados

Pedido do dono em 23/12/2026: Jogo clássico, Desafio do dia, Online e Puzzles ficam fechados até ganharem o layout novo.
**Abertos** com a etapa 7 (§2.12): `LOCKED_MODES` está vazia; a regra abaixo vale se um modo voltar a fechar.

- Continuam no menu, apagados e com cadeado. "Em breve" aparece ao passar o mouse, ao receber foco e ao toque, e o leitor de tela anuncia.
- A lista é `LOCKED_MODES`, em `home/LockedItem.tsx`: para fechar um modo, basta pô-lo nela.
- Links já compartilhados (convite, replay e puzzle) continuam abrindo.

### 2.11 De quem é cada peça e o lance do inimigo

Pedido do dono em 23/12/2026: faltava dizer quem é X e quem é O, e o lance do inimigo passava rápido demais.

- **Etiquetas**: no canto de cada retrato, a peça daquele lado, na mesma cor e material do tabuleiro. Acende em dourado na vez de cada um. O recado de abertura também diz "Você: X · O Agiota: O".
- **Cena**: o inimigo pensa (0,45 s), sai do retrato e pula até a casa já marcada (0,7 s), a peça cai com som e fica à mostra (0,55 s). Só então vêm golpes, dano e a vez do jogador. A volta ao retrato não segura ninguém. Tempos em `FOE_MS`, multiplicados pelo ritmo escolhido nos Ajustes.
- **Jeito de cada chefe**: o Moinho gira, o Espelho se inverte, o Apressado se estica, a Traça, o Carteiro e o Autor se inclinam; borrões e os demais só pulam.
- **Tocar no tabuleiro** pula a cena. Com movimento reduzido não há salto: ficam a espera, a casa marcada e a peça.
- O Apressado mostra os dois lances, um de cada vez.

### 2.12 As outras páginas na mesma mesa (etapa 7)

Pedido do dono em 23/12/2026: refazer a identidade das páginas fora da campanha.

- **Partida clássica, online, puzzle e replay** usam a mesa (`drawDesk`), a folha do caderno, a luz e as placas de madeira da luta. Classe `.desk`, em `styles/desk.css`; `Sheet`, `PieceTile` e `Face`, em `pixel/Sheet.tsx`.
- **Retratos**: você é Dona Ana; o computador é o Borrão; outra pessoa no online aparece só com a peça. No puzzle, Dona Ana reage ao acerto e ao erro.
- **Celular**: uma coluna. **PC e celular deitado**: placas dos lados e tabuleiro no centro; o replay tem o tabuleiro à esquerda e a anotação à direita.
- **Espera do online**: uma página do caderno no sótão.
- **Janelas** (Ajustes, Skins/Temas, Como jogar, resultados): folha do caderno, em qualquer tela.
- **Skin**: a Clássica é a folha do caderno; as outras mantêm a própria superfície e colorem também as etiquetas.
- **Menu**: Online ganha a faixa inteira; o Desafio do dia vai para a fileira pequena, com o estado e a sequência. O nível aparece ao abrir.
- **X do logo**: o veio violeta passa pelo miolo dos braços e se cruza no centro; os ícones seguem o mesmo desenho.

## 3. Contratos

```ts
// packages/frontend/src/pixel/types.ts
export type Scene = 'attic' | 'desk' | 'stall';
export type Light = 'day' | 'night';
export type Impact = 'small' | 'medium' | 'big';
export interface PixelTitleProps { readonly text: string; readonly scale: 1 | 2 | 3; readonly as: 'h1' | 'h2' | 'span' }
export interface SceneProps { readonly scene: Scene; readonly light: Light }

// packages/shared/src/contracts/run.ts — ganha
export interface RunRecap { readonly bestHit: number; readonly isRecord: boolean; readonly beaten: readonly EnemyId[]; readonly lostTo: EnemyId | null }
```

`PixelTitle` desenha o que a letra própria cobre (alfabeto latino com acentos); nas outras escritas usa a fonte atual em negrito. O texto real fica sempre acessível ao leitor de tela.

## 4. Etapas

Cada etapa fecha jogável e publicável.

| # | Trilha | Entrega | Arquivos | Pronto quando |
| :- | :- | :- | :- | :- |
| 1 | A | Paleta, luz, letra e peças de interface | `frontend/src/pixel/*`, `styles/pixel.css`, `styles/tokens.css` | contraste do §2.7 em teste; nenhuma cor fora da paleta |
| 2 | A | Entrada: mesa, caderno, Continuar; nome novo (§2.8) | `screens/HomeScreen.tsx`, `App.tsx`, `styles/home.css`, `locales/*`, `index.html`, `manifest.webmanifest`, `capacitor.config.ts` | campanha em 1 toque; clássico, online, puzzles e ajustes ainda acessíveis |
| 3 | A | Luta: tabuleiro na luz, painéis, golpe | `battle/*`, `styles/battle.css` | PC e celular prontos juntos: cabe em 375×667 e 1280×800 sem rolar; 20 línguas sem corte |
| 4 | A | Loja, cadernos, história | `run/*`, `story/*`, `styles/run.css` | mesmo critério da etapa 3 |
| 5 | B | `RunRecap` e recorde salvo | `shared/src/run/*`, `shared/src/progress/*` | teste de recorde, derrota e progresso antigo |
| 6 | A | Fim de campanha e silhuetas | `run/RunEnd.tsx` | "Outra página" começa em 1 toque; faltas batem com o progresso |
| 7 | A | Clássico, online e puzzles na mesma mesa | telas restantes | nenhuma tela com o visual antigo |

A etapa 5 corre em paralelo com 1 a 4; a 6 usa um exemplo do contrato até ela chegar.

### 4.1 Etapas 1 e 2: como ficaram

- A paleta tem 38 cores em `pixel/palette.ts`; `styles/pixel.css` repete os valores e um teste compara os dois.
- A letra vem de `node scripts/pixel-font.mjs` e só tem capitais latinas. Russo, árabe, persa, hebraico, hindi, amárico, chinês, japonês e coreano usam a fonte de leitura; o logo usa a de pixel em todas.
- O cenário é desenhado em canvas uma vez por tamanho de tela: tema claro é dia, escuro é noite. Não há animação.
- O menu não tem "Novo caderno": com campanha salva, a ação dourada vira "Continuar" e nada apaga o progresso por engano.
- Clássico, online e puzzles abrem a própria página do caderno; Esc e o voltar do Android fecham a página.
- Ícones e telas de abertura (site, Android e iPhone) vêm de `node scripts/pixel-icons.mjs`.
- No celular deitado (812×375) o caderno abre em duas páginas e rola um pouco; a campanha fica sempre à vista.
- **Falta**: o nome "O Último X" no iPhone em português precisa ser localizado no Xcode (hoje aparece "The Last Cross"); Android e iPhone não foram compilados nesta entrega.

### 4.2 Etapa 3: como ficou

- A luta acontece numa mesa vista de cima (`drawDesk`), com o abajur aceso; dia e noite seguem o tema.
- Sem skin escolhida, o tabuleiro é a folha do caderno com peças de pixel. Skin escolhida mantém a própria superfície.
- Quadrante em que se pode jogar fica branco com borda dourada; os outros, na penumbra. Ameaça do chefe é um contorno violeta (rosa na skin Pixel Art) por cima do quadrante.
- A conta do golpe nunca tapa o tabuleiro. No celular aparece um passo por vez, e a conta inteira fica no painel em seguida; no PC, a lista completa.
- Apanhar mostra uma moldura vermelha nas bordas; não há clarão em tela cheia.
- Em tela baixa, a frase que diz onde jogar sai da vista (continua para leitor de tela) e o tabuleiro cresce.
- No quadrante ampliado, o aviso de confirmar usa a largura toda da tela; em tela baixa, voltar e mini-mapa ficam aos lados.

### 4.3 Etapa 4: como ficou

- **Percurso**: o caderno aberto. Caderno, tinta e regras numa página; chefes na outra, ligados por uma linha tracejada, com a luta da vez iluminada. No celular, uma página depois da outra, com o botão sempre à vista. Substituído pelo mapa na SPEC-023.
- **Loja** (`drawStall`): cartas são etiquetas de papel sobre a mesa e o preço é a faixa dourada. No celular, só o botão da próxima luta fica preso embaixo.
- **Tipo da carta**: o cabeçalho colorido diz o tipo e, com mouse, foco ou toque, explica o que ele faz. É um botão separado da compra, então o toque nunca gasta ouro.
- **Seus poderes**: efeito em 14 px, números em vermelho e cada técnica numa etiqueta com desenho.
- **História**: cinco quadros desenhados na mesma folha de pixels do cenário (`story-art.ts`).
- **Luz**: depois da sombra violeta, `Surface.glow` e `Surface.shaft` clareiam em pontilhado, sem sair da paleta. Abajur e sol são quentes; a lua é fria. Vale na entrada, na luta, na loja e na história.
- **Dona Ana esperta**: olho aberto com a pupila no centro e o outro fechado por inteiro.
- **Publicação sem tela em branco**: o `sw.js` não guarda nem reaproveita a página inicial no lugar de um arquivo; se um arquivo da entrada ainda não chegou, `index.html` espera por ele e recarrega, no máximo 3 vezes.

## 5. Como saber se deu certo

O dono joga 3 campanhas e responde: deu vontade de abrir outra? algo cansou a vista? algo interrompeu?
Nenhum dado de jogador é coletado para isso.

## 6. Decisões do dono

1. Direção "luz contra a tinta", com as telas da amostra.
2. ~~Nome na capa.~~ **Decidido em 23/12/2026** (§2.8).
