# SPEC-036 — Rodadas de qualidade: crítica, acessibilidade e jogo

**Status:** quatro rodadas prontas, a pedido do dono (27/12/2026): três agentes (um crítico e dois testadores) jogam o
sistema inteiro, os problemas confirmados são corrigidos e o ciclo se repete.

## 1. O que se decidiu mudar

Só entra o que foi confirmado no código ou reproduzido. Cada item diz como saber que está pronto.

### Clareza da jogada

- **Q1 Risco do lance.** Na luta, mirar uma casa que deixa o inimigo fechar um quadrante mostra "Risco: −N de vida", pela conta do motor. Quadrante com as peças escondidas não entrega nada.
- **Q2 Prévia à vista.** Com o quadrante ampliado, o rótulo do dano não cobre a miniatura do destino.
- **Q3 Por que acabou.** A janela de fim diz quem fechou três em linha e quantas cartas ficaram sem usar; abre 1,2 s depois do último lance, para a linha ser vista.
- **Q4 Aviso honesto.** Sem golpe anunciado, o botão do chefe é um "i" neutro; o "!" fica para quem tem golpe.
- **Q5 Segunda página.** O texto diz a exceção que o motor já fazia: um golpe de uma vez e meia a vida toda rasga as duas páginas.
- **Q6 Perigosa de verdade.** O rótulo da ilha segue a dificuldade medida com o jogador médio, não a vida do chefe.
- **Q7 Cartas que se explicam.** Na oferta de poderes, cada carta traz uma linha curta, e as suas continuam à vista.

### Ritmo e continuidade

- **Q8 Primeira história.** Depois da abertura, a primeira campanha começa direto no Caderno Velho com Grafite. Quem fez o treino não ouve a mesma lição de novo.
- **Q9 Outra vez.** Na derrota, "Nova história" repete caderno e tinta; "Trocar caderno" fica ao lado, e aparece o que se levou.
- **Q10 Nada se perde sem perguntar.** Sair ou reiniciar uma partida clássica ou com poderes em andamento pede confirmação.
- **Q11 Desfazer depois do fim.** A janela volta a aparecer, e a partida conta uma vez só nas estatísticas.
- **Q12 Velocidade "Muito rápida"** para as cenas da luta.
- **Q13 Número junto da cena.** A cura do Bicho Ruim e o roubo do Agiota mudam o número quando a cena acontece.
- **Q14 Toque repetido** não grava a mesma ação duas vezes.
- **Q15 Som.** A peça da IA soa ao cair; com poderes, fechar quadrante tem som e partículas.
- **Q16 Treino no clássico.** Quem nunca treinou a regra vê o convite na página da partida.

### Online

- **Q17 Conexão perdida.** Acabada a tentativa de voltar, a tela diz e oferece tentar de novo ou sair.
- **Q18 Link.** "Copiado" só aparece se copiou; senão, o link fica selecionado.
- **Q19 Ranqueada sem susto.** Na classificação, a página não mostra quanto a próxima partida mexe.
- **Q20 Tempo acabando** é avisado também ao leitor de tela.

### Acessibilidade

- **Q21** Fechar quadrante é narrado, e o quadrante fechado diz de quem é.
- **Q22** A dica está ligada ao próprio botão, e poder indisponível recebe foco e diz o motivo.
- **Q23** O foco nunca cai no `body` ao voltar ao menu ou fechar uma janela.
- **Q24** Esc volta (ADR-018): cancela a mira ou o zoom primeiro; depois sai da tela.
- **Q25** A dica de onde jogar some só quando não há espaço, e acompanha o tamanho do texto.
- **Q26** Entrada sem palavra cortada em 320 px, em alemão e com texto grande; alvos de toque de 44 px.
- **Q27** Som e tema dizem o estado, e o nome lido contém o que está escrito.
- **Q28** Desistir da partida online usa a janela comum (foco preso, Esc).

### Puzzles

- **Q29** O erro em "vence em 1 lance" não fala em defesa; encerrado o puzzle, a dica de onde jogar some; o Desafio do dia avisa que só a primeira tentativa conta.

## 2. Contratos

- `HitPace` ganha `'fastest'`; dado salvo antigo continua valendo.
- `OnlineFlow.reconnect(): void` — tenta de novo a sala atual; sem sala, não faz nada.
- `DANGER_ORDER: readonly EnemyId[]` em `packages/shared/src/run/config.ts` — do mais difícil ao mais fácil.

## 3. Tarefas

| Trilha | Tarefa | Arquivos |
|---|---|---|
| B | Q6 | `packages/shared/src/run/{config,map}.ts`, `tests/run/map.test.ts` |
| B | Q12 (contrato) | `packages/shared/src/contracts/preferences.ts` |
| A | Q1, Q2, Q4, Q8, Q9, Q13, Q14 | `packages/frontend/src/{battle,lessons,run}/` |
| A | Q3, Q7, Q10, Q11, Q15, Q16 | `packages/frontend/src/{App.tsx,app,session,screens,versus,home}` |
| A | Q17–Q20, Q28 | `packages/frontend/src/{session,online,screens,ranked}` |
| A | Q21–Q27, Q29 | `packages/frontend/src/{a11y,ui,styles,screens}` |

## 4. Medida da dificuldade (Q6)

`simulate-map.ts` com `player=medium`: 3.000 campanhas com o rótulo antigo e 1.500 com ele invertido, para a vida a mais
da ilha perigosa não contar contra ninguém. Lutas vencidas, na média das duas:

| Etapa 2 | | Etapa 3 | |
|---|---|---|---|
| Agiota 61% | Apressado 65% | Espelho 59% | Bicho Ruim 60% |
| Professora 70% | Troféu 72% | Autor 68% | |
| Carteiro 77% | Traça 81% | | |
| Panela 83% | Em Branco 84% | | |
| Moinho 85% | Diário 89% | | |

## 5. Segunda rodada

Os mesmos três agentes conferiram a primeira e cobriram o que tinha faltado. Corrigido:

- **R1 Risco igual ao motor.** A prévia mostra o **pior** fechamento (antes, o primeiro achado: dizia 1 quando a linha tirava tudo) e soma a pior dupla do Apressado. Pronto quando bate com a busca completa pelas respostas nos 15 chefes.
- **R2 Oferta com o tabuleiro à vista.** Pelo menos 160 px de tabuleiro em 375×667 e em 640×400 (eram 109 e 0); o painel do PC não corta nada.
- **R3 Narração sem engano.** Quadrante que só mudou de lugar (Carrossel, Permuta) não é contado como fechado; o que um poder fecha é dito na hora; na luta, diz qual.
- **R4 Faixa do poder** dura pelo menos 450 ms, em qualquer velocidade.
- **R5 Sem rede, "Sim, desistir" sai da partida**; depois de "Tentar de novo", o foco fica na tela.
- **R6 Um som por lance**; desfazer não repete a fanfarra.
- **R7 Placar do fim** com você primeiro ("Você – IA"); solução de puzzle abre no começo; puzzle de um lance pede "o lance que vence agora".
- **R8 Primeira luta sem parada no mapa**: objetivo e caminho são explicados depois dela.
- **R9 Leitura**: dica de destino repetida no painel da luta no celular, contraste do aviso de cartas, palavras longas em alemão e russo, foco nunca atrás da barra da loja, `main` e `h1` na espera online.

## 6. Terceira rodada

Cinco agentes: dois críticos com repertório de jogos parecidos, dois testadores de interação e um novato que não leu nada.

### Regras

- **T1 Duas em linha.** Fechar um quadrante que forma dupla numa linha ainda aberta dá +2 Mult: jogar para os três em linha paga desde o meio da luta, e não só no fim.
- **T2 Embalo.** A Execução parte do maior Mult entre o dela e o do quadrante que a fez.
- **T3 Papel-carbono inteiro.** Copia também o que não é da conta: Fita, Tesoura, Borracha, Mata-moscas, ouro.
- **T4 Tintas.** Vermelha: golpes um turno antes. Nanquim: uma vida a menos, chefe um nível acima, um espaço a mais. Nenhuma põe o chefe no Mestre.
- **T5 Mestre de verdade.** Pensa até 300 ms: 44 vitórias em 48 contra o Difícil (antes, perto de metade).
- **T6 Cartas com poderes.** A segunda oferta não repete carta comum da primeira, e a IA deixou de escolher o Cadeado quase sempre (74% → 42%). Links antigos de replay com poderes podem não abrir mais, porque a semente dá outras cartas.

Vida dos chefes igual. Medido com `simulate-map.ts … player=medium`: tinta 1 a **40%** em 200 campanhas (era 37%); a Azul ficou perto de 38%, e a Vermelha, perto de 28%, em amostras menores.

### Clareza

- **T7** A panela diz "escolhendo o alvo" até travar; a prévia avisa quando o chefe se segura na segunda página.
- **T8** Vitória no desempate não diz mais que houve três em linha; o "Como jogar" explica o desempate.
- **T9** No clássico, tocar fora do lugar pisca o quadrante certo. Cada nível da IA tem rosto e nome.
- **T10** Vencer a História abre numa página só dela; as contas vêm na seguinte. Fechar o jogo no meio não perde o epílogo.
- **T11** Escolher um caderno não sobe a tinta sozinho. O treino é o botão principal do "Como jogar".
- **T12** O mapa mostra a vida da luta em andamento. O Blitz da ranqueada diz o tempo.

### Continuidade

- **T13** Convite aberto no meio de uma partida pergunta antes e fecha o que estava aberto; convite estragado diz isso.
- **T14** Armazenamento cheio ou bloqueado não derruba o jogo; campanha guardada com vida ou espaço impossível é corrigida.
- **T15** Toque duplo não aciona o botão que acabou de aparecer. A pergunta de sair some quando a partida acaba.
- **T16** O desafio do dia vira à meia-noite de quem joga, mostra a sequência e pode ser compartilhado sem a solução.

## 7. Fica para depois

- Dos críticos: música, dano ao bloquear, mais formatos de mapa e eventos, juros que façam diferença (0,6 de ouro por campanha), skins como prêmio, nomes dos elos, um nível entre o Casual e o Difícil, partilhar o fim da História.
- Pie Rule antes de a ranqueada valer.
- Velocidade do replay e marca do lance que virou a partida; botão voltar do navegador.

- "Oponente" na dica do tabuleiro durante a História, onde o resto diz "inimigo".
- Capas dos cadernos com 38 px de largura em 375 px (acima do mínimo da WCAG, abaixo dos 44 do projeto).
- Abertura de cinco páginas antes da primeira jogada.

- Rever o ritmo do dano (muitos turnos vazios e um golpe que resolve tudo) e encurtar a loja no celular.
- Mostrar no tabuleiro a resposta que derruba o lance errado do puzzle.
- Controle (gamepad) e troca de teclas; terceiro tamanho de texto.
- Guardar a partida clássica ao recarregar a página.

## 8. Sombra dos chefes

Pedido do dono: a sombra era "só uma silhueta preta que segue". Agora (`battle/fx/shade.ts`, `pixel/stamp.ts`):

- **Sombra projetada** no chão, deitada para o lado da luz da janela, que encolhe e clareia quando o chefe sobe e foge dos clarões.
- **Cor**: a luz do sótão é quente, então a sombra é violeta, com a cor mais viva do corpo rebatida na borda; nos pés, o contato mais escuro.
- **Reflexo** da parte de baixo do corpo, em faixas que somem.
- **Rastro** na cor do chefe, que esfria até o violeta e se desfaz em pontinhos.
- **Mapa**: quem espera no fim do caminho mostra a própria cor na penumbra, com luz na beirada e sombra no papel.

Pronto quando nenhuma sombra dos 15 chefes é cinza ou preta (`tests/battle/shade.test.ts`).

## 9. Quarta rodada

Os mesmos cinco papéis conferiram a terceira rodada. Notas dos críticos: diversão 8 (era 7,5), profundidade 7 (6,5), rejogabilidade 7 (6), vontade de voltar 7 (6).

### Corrigido

- **Q1 Toque duplo não decide nada.** Desistir da história, encerrar ou virar a página depois da vitória, vender uma relíquia e jogar no tabuleiro novo depois da pausa: o segundo toque imediato não vale. O teclado continua valendo.
- **Q2 Convite no meio da partida.** Link estragado avisa sem custar a partida; o bom pergunta à vista, fecha o que estava por cima e diz quando sair conta como derrota. Quem convidou lê "Convidar amigo" no fim, porque a nova partida pede outro link.
- **Q3 O rival tem nome.** Placar, vez, cartas e resultado dizem "O Autor", não "IA", e ele fala no fim com as falas da História.
- **Q4 Empate em tudo.** Quadrantes e peças iguais dão a vitória ao O; antes, a janela dava um motivo falso.
- **Q5 Papel-carbono** copia no nível da relíquia copiada, como o texto sempre prometeu, também na conta do golpe. A loja não vende mais a melhoria dele, que não mudaria nada.
- **Q6 Última vida.** A prévia diz "você pode perder a luta" quando a resposta do inimigo pode acabar com ela.
- **Q7 Dano explicado.** A lição diz que Mult é "vezes", que a diagonal vale o dobro e que a conta segue a ordem mostrada. A linha da Execução ficou maior. "Ele se segurou: −N" virou "só N de dano entrou".
- **Q8 Loja.** A banca "Cuidado" virou "Cura" (parecia aviso de perigo); folhas são explicadas antes dos juros, e depois de comprar só se fala da bolsa.
- **Q9 História vencida.** Sair das páginas em branco se chama "Encerrar com vitória"; o resumo lista também as folhas; o título sai inteiro na letra de pixel.
- **Q10 Tinta nova não se escolhe sozinha**: vale a última usada.
- **Q11 Replay recebido por link** abre no começo, sem entregar o final.
- **Q12 Menores.** O destaque da lição acompanha o tabuleiro ao retomar uma luta; vida 0 no save vira 1; duas vidas ou dois espaços de diferença aparecem com o número certo; o mapa mostra o ouro da luta em andamento; "casa" em vez de "célula" em português; clicar duas vezes num botão não seleciona o texto; o placar da entrada diz quando é o da partida com poderes; celular deitado cabe na partida com poderes.

### Fica para depois

- Decisão do dono: vitória contra o Bot valer pontos (cinco seguidas levam ao elo máximo; decidir antes da SPEC-035) e revanche na mesma sala com o amigo.
- Garantir a banca de melhorias quando os espaços de relíquia estão cheios; não repetir chefe nas páginas em branco; última bifurcação antes do chefe final; medir a Permuta na partida com poderes.
- Mostrar a Execução quando o golpe do quadrante já matou; dizer qual carta fechou a linha.
- Recarregar durante o epílogo perde as páginas de prêmios (o progresso fica salvo).
- Desafio do dia com um segundo puzzle e mais do que a sequência na partilha.
