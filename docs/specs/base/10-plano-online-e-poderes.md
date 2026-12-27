# Plano — fechar o Online e os modos com poderes

Pedido do dono em 27/12/2026. **Proposta: nada daqui está em desenvolvimento.** Cada etapa vira SPEC antes do código.
Fica de fora publicar o servidor (conta Cloudflare). Tudo abaixo se faz e se testa sem ele, com o servidor local e os mocks.

## 1. Os modos

| Modo | Regra | Vale pontos | Sem adversário |
|---|---|---|---|
| **Online · Normal** | clássica | não | Bot identificado em 15 s (já existe) |
| **Online · Normal ranqueada** | clássica | sim, elo próprio | continua na fila; oferece jogar a casual |
| **Online · Poderes** | clássica + escolha 1 de 4 | não | Bot identificado |
| **Online · Poderes ranqueada** | clássica + escolha 1 de 4 | sim, elo próprio | continua na fila; oferece jogar a casual |
| **Contra a IA · Normal** | clássica | não | já existe |
| **Contra a IA · Poderes** | clássica + escolha 1 de 4 | não | não se aplica |

Convite de amigo escolhe Normal ou Poderes e nunca vale pontos.

## 2. O que já existe e o que falta

| Parte | Pronto | Falta |
|---|---|---|
| Sala, relógio, queda, desistência, retomada | sim | guardar o resultado final; limite de quedas (§6) |
| Fila | por ordem de chegada, uma por ritmo | separar por modo; parear por força |
| Bot do servidor | regra clássica | usar poderes dentro dos 10 ms de CPU |
| Convite e replay | regra clássica | levar o modo e as ações de poder |
| Poderes | 10 técnicas, com desenho, nome e prévia, só na História | motor para dois jogadores, oferta de 4, IA que os usa |
| Contra a IA | normal, 4 dificuldades | versão com poderes |
| MMR, elos, promoção, rebaixamento, ícones | **nada no código**, só a fórmula na base 03 | tudo |
| Conta | **nada**: cada sala inventa um id para o jogador | identidade que dure entre partidas |
| Perfil, histórico, placar | nada | tela de perfil; o placar geral fica para depois |

## 3. Regras dos poderes

As duas pessoas recebem as mesmas opções. Nada vem da História nem se compra: ganha quem escolhe e usa melhor.

1. **Oferta** no começo dos seus turnos 4, 9 e 14: quatro cartas na tela, escolhe uma. O relógio corre.
2. **Mesmas quatro cartas** para os dois na mesma oferta. A escolha é pública. O servidor sorteia e só revela na hora.
3. Cada poder vale **um uso**, no seu turno, antes de jogar a peça e sem gastar o turno. No máximo um por turno.
4. O poder escolhido só vale **a partir do seu turno seguinte**: dá tempo de o outro responder.
5. Três ofertas, então a mão nunca passa de três. Não há descarte.
6. Poder que deixaria os dois com três quadrantes em linha é ilegal. Hoje o motor daria a vitória ao X.
7. Não usa vida, dano, relíquias nem Velhas. Vence quem alinhar três quadrantes, como no clássico.

### O que a medição diz

Bot contra bot no motor real, um lado com um uso do poder, 100 a 170 partidas por linha, margem de 8 a 10 pontos.

| Poder | Vitória de quem o tem |
|---|---|
| nenhum (referência) | 56% |
| Rasgo | **74%** |
| Inversão | **72%** |
| Bombinha | 64% |
| Carrossel | 59% |
| Queda, Cadeado, Giro, Atalho, Bagunça, Permuta | 46% a 56% |

- **Rasgo e Inversão são fortes demais** para sair ao lado de um Giro. Cada oferta traz no máximo uma carta entre
  Rasgo, Inversão e Bombinha, e os números são refeitos antes da ranqueada.
- Os seis últimos não se distinguem da referência: o bot é fraco (250 iterações) e usa o poder cedo demais. Isso não prova que são inúteis.
- A partida clássica tem 48 lances na mediana e 41 nas curtas (10% terminam antes). São 20 a 24 turnos por pessoa: ofertas em
  4, 9 e 14 cabem quase sempre.

## 4. Pontos, elos e filas

### Pontos
- Glicko-2 (PRD §5.2), calculado no servidor ao fim de cada partida. Um número por modo ranqueado, começando em 1500.
- **O número à mostra é o mesmo que pareia.** Sem MMR escondido: o jogador entende por que subiu.
- Cinco partidas de classificação antes de mostrar o elo. Contra alguém igual, a primeira vitória vale perto de 160 pontos;
  com o número já firme, de 10 a 17.

### Elos

| Elo | Pontos | Ícone (16×16, adesivo de caderno) |
|---|---|---|
| Papel | até 1199 | bolinha de papel |
| Bronze | 1200 a 1349 | clipe |
| Prata | 1350 a 1499 | estrela da professora |
| Ouro | 1500 a 1649 | estrela com fita |
| Platina | 1650 a 1799 | selo de cera |
| Diamante | 1800 a 1949 | ponta de compasso |
| Último X | 1950 ou mais | o X do logo, aceso |

- Cada elo tem três divisões (III, II, I) de 50 pontos, marcadas com riscos no ícone. Papel III vai até 1099; Último X não tem divisão.
- **Promoção**: na hora em que cruza a linha, com cena própria no resultado.
- **Rebaixamento**: só ao cair 25 pontos abaixo da linha. Quem acabou de subir de elo tem três partidas de proteção.
- Ficar sem jogar não rebaixa. O número só volta a oscilar mais.

### Filas
- Janela de força do PRD: 50 pontos ao entrar, crescendo até o teto de 400 perto dos 14 s.
- **Menos filas.** Quatro modos com quatro ritmos dariam 16 filas quase vazias. Proposta: seis.
  - Normal ranqueada só em 2+2; Poderes ranqueada só em 3+3, porque escolher gasta tempo.
  - Casuais em 2+2 e 3+3. Os ritmos 1+1 e 5+5 ficam no convite.
- Sem bot na ranqueada: ele joga entre Iniciante e Casual e daria pontos de graça.

## 5. Etapas

| Ordem | SPEC | Entrega | Dá para jogar |
|---|---|---|---|
| 1 | **[032](../SPEC-032-partida-com-poderes.md) — Partida com poderes** | motor puro em `shared/src/versus/`, oferta sorteada por semente, IA com poderes nas 4 dificuldades, tela, replay | Contra a IA · Poderes |
| 2 | **033 — Modos no online** | modo na fila, sala, convite e retomada; ações de poder no protocolo; bot com poderes; menu novo | as duas casuais e o convite, em servidor local |
| 3 | **034 — Pontos e elos** | Glicko-2, elos, promoção e proteção como funções puras; 7 ícones; perfil; cena de subir e cair | telas com dados falsos |
| 4 | **035 — Ranqueada** | identidade anônima, pareamento por força, acerto dos pontos, regras contra abuso | as duas ranqueadas, em servidor local |

A 034 não depende da 032 nem da 033 e pode andar junto. A 035 precisa das outras três.

**ADRs junto com as SPECs**
- **022**: poderes fora da História. Emenda o ADR-015 §5 ("item de campanha nunca entra em partida online ou ranqueada"): continuam
  proibidas a coleção e as compras; as técnicas entram porque são iguais para os dois.
- **023**: elos direto dos pontos, ranqueada sem bot e identidade anônima.

### Pronto quando

- **032**: semente igual refaz a partida igual; toda partida termina (teto de 117 lances); a IA usa o poder em posições em que ele vence na hora;
  oferta e uso funcionam por toque, teclado e leitor de tela em 375 px; nenhum poder passa de 60% de vitória isolado, ou sai do sorteio.
- **033**: duas abas jogam cada casual do começo ao fim, com queda e retomada no meio de uma oferta; o cliente não vê a próxima oferta; o bot fica abaixo de 10 ms.
- **034**: exemplo publicado do Glicko-2 reproduzido; cada linha de promoção, queda e proteção coberta por teste; ícones legíveis a 16 px e sem depender da cor.
- **035**: a mesma partida nunca conta duas vezes; os dois veem o mesmo resultado, até quem caiu; quem está fora da janela não é pareado.
- **Todas**: textos nas 20 línguas, contraste AA, testes e typecheck verdes.

## 6. Problemas achados no código

1. **Cair de propósito para o relógio, sem limite.** Cada queda pausa o relógio e abre 30 s novos (`room/reducer.ts`). Voltar aos 29 s e cair
   de novo segura a partida para sempre. Corrigir na 033: 30 s somados por jogador e por partida.
2. **O resultado some.** A sala é apagada no fim da partida (`room/play.ts`). Quem estava desconectado nunca fica sabendo. Corrigir na 035.
3. **O protocolo perde os poderes.** A conversão do estado para a rede não leva o quadrante trancado e recalcula o número de lances pelas peças
   (`contracts/game-state.ts`). Com Cadeado, Rasgo ou Bombinha, cliente e servidor discordariam. Corrigir na 033.
4. **Limite de 81 lances** no protocolo, no PGN e no link de replay. Rasgo e Bombinha devolvem casas e a partida pode passar disso.
   A partida com poderes ganha formato próprio; os links antigos continuam valendo.
5. **A fila só tenta parear quando alguém entra.** Com a janela que cresce, precisa tentar de novo enquanto houver dois esperando.

## 7. O que espera o servidor

- Publicar, testar com atraso de rede real e medir o custo.
- Guardar contas e pontos de verdade. A 035 deixa uma porta com versão em memória; escolher entre o banco da própria Cloudflare e o Supabase do PRD fica para esse dia.
- Ligar a conta anônima a Google, Apple ou Steam. Até lá, limpar o navegador perde o elo.
- Placar geral, temporadas e a liga semanal de 30 pessoas (base 04). A liga só funciona com gente suficiente.

## 8. Para o dono decidir

O plano já segue a primeira opção de cada linha.

| Decisão | Proposta | Alternativa |
|---|---|---|
| Filas | seis, com ritmo fixo na ranqueada | todos os ritmos, com espera maior |
| Elo | um para cada ranqueada | um só, somando as duas |
| Cartas | as mesmas quatro para os dois | sorteios separados, com mais sorte |
| Nomes dos elos | metais, com desenho de caderno | nomes de papelaria, menos óbvios em 20 línguas |
