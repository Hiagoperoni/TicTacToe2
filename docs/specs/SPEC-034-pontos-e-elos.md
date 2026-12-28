# SPEC-034 — Pontos, elos e página da ranqueada

- **Status**: pronta, menos a partida valendo pontos no servidor (SPEC-035)
- **Origem**: pedido do dono em 27/12/2026; etapa 3 do [plano do online](base/10-plano-online-e-poderes.md)
- **Decisão**: [ADR-023](../adr/ADR-023-ranqueada-por-pontos.md)

## 1. O que muda para quem joga

Na página **Online** há o botão **Ranqueada**, com o seu elo. Ele abre a página dos elos: onde você está, quanto falta, quanto vale a
próxima partida, como se sobe e a escada inteira. Ao fim de uma partida valendo pontos, uma cena mostra o que mudou.

## 2. Pontos

### 2.1 Conta
- Glicko-2, um perfil por regra (normal e com poderes). Começa em 1500, com incerteza 350.
- A incerteza não fica abaixo de 60: entre iguais já firmes, a partida vale perto de 10 pontos. Parado, ela cresce; os pontos não mudam.
- O elo aparece depois de **5 partidas** de classificação. Até lá o número fica escondido, porque ainda pula muito.

### 2.2 Elos

| Elo | Pontos | Desenho |
|---|---|---|
| Papel | até 1199 | bolinha de papel |
| Bronze | 1200 a 1349 | clipe |
| Prata | 1350 a 1499 | estrela da professora |
| Ouro | 1500 a 1649 | estrela com fita |
| Platina | 1650 a 1799 | selo de cera |
| Diamante | 1800 a 1949 | diamante |
| Último X | 1950 ou mais | o X do logo, aceso |

Cada elo tem as divisões III, II e I, de 50 pontos; o Último X não tem divisão.

### 2.3 Subir e descer
- Cruzou a linha, subiu na hora, quantas divisões forem.
- Desce só **perdendo** e abaixo da linha menos **25**. Se a proteção acabar com os pontos já abaixo, a página avisa que a próxima derrota derruba.
- Ao entrar num elo, **3 partidas** em que não se cai dele. A proteção gasta uma a cada partida.

- **Contra o bot**, os pontos só sobem até 1649, o fim do Ouro (`botTop`); a cena do fim e o "Como subir" dizem isso. Derrota conta inteira, em qualquer elo.

### 2.4 Guardar
- `RankedPort` lê e grava os perfis. A versão do aparelho valida com Zod: dado estragado volta ao começo.
- Uma partida mexe nos pontos uma vez só, mesmo que o resultado chegue repetido.
- Só vale a partida que saiu do botão da ranqueada. Convite, casual e sala retomada não contam; largar a ranqueada no meio conta como derrota.

## 3. Badges

16×16 em pixel art, uma silhueta para cada elo, com um a três riscos para a divisão: dá para ler sem cor. O nome vai sempre em texto
ou no rótulo para leitor de tela. Aparecem no botão da página Online, na página da ranqueada, na escada, ao lado de "Você" na partida
que vale pontos e na cena do fim.

## 4. Página

Abas Normal e Com poderes. Elo, pontos, barra até a próxima linha, proteção ou linha de queda, vitórias, derrotas e empates, melhor elo,
quanto ganha ou perde contra um igual, últimas dez partidas, "Como subir" e a escada. "Jogar ranqueada" só funciona com o transporte de
mentira (desenvolvimento); no jogo publicado o botão avisa que abre com o servidor.

## 5. Cena do fim

Os pontos contam por 0,9 s, a barra anda e, se o elo mudou, o adesivo antigo sai e o novo cola: sobe com raios, cai tombando, treme
quando a proteção segura. Tocar pula. Com movimento reduzido, já abre no fim. O nome novo é anunciado ao leitor de tela.

## 6. Como testar

- `/?lab=rank` em desenvolvimento: onze situações prontas (classificar, subir, cair, proteger, empatar) e um controle de pontos.
- Com `VITE_ONLINE_TRANSPORT=mock` no servidor de desenvolvimento: partida ranqueada inteira contra a sala de mentira.
- `packages/shared/tests/ranked/` (conta e elos) e `packages/frontend/tests/ranked/` (tela).

## 7. Falta

- Recarregar a página no meio da ranqueada: hoje escapa da derrota, porque só o servidor sabe da partida (SPEC-035).
- Partida valendo pontos no servidor, pareamento por força e regras contra abuso: SPEC-035.
- Ranqueada com poderes depende do online com poderes: SPEC-033.
