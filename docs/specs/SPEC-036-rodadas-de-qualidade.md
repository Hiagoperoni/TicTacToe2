# SPEC-036 — Rodadas de qualidade: crítica, acessibilidade e jogo

**Status:** duas rodadas prontas, a pedido do dono (27/12/2026): três agentes (um crítico e dois testadores) jogam o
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

## 6. Fica para depois

- "Oponente" na dica do tabuleiro durante a História, onde o resto diz "inimigo".
- Capas dos cadernos com 38 px de largura em 375 px (acima do mínimo da WCAG, abaixo dos 44 do projeto).
- Abertura de cinco páginas antes da primeira jogada.

- Rever o ritmo do dano (muitos turnos vazios e um golpe que resolve tudo) e encurtar a loja no celular.
- Mostrar no tabuleiro a resposta que derruba o lance errado do puzzle.
- Controle (gamepad) e troca de teclas; terceiro tamanho de texto.
- Guardar a partida clássica ao recarregar a página.
