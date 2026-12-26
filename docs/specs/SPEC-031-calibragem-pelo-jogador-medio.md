# SPEC-031 — Calibragem pelo jogador médio

Pedido do dono em 25/12/2026: jogar a História como uma pessoa comum, criticar e ajustar. Três críticos jogaram à mão e
por simulação; esta SPEC guarda o que mudou.

## 1. Jogador de referência

`mediumPlan` (`shared/src/battle/sim-policies.ts`) e o comprador `medium` (`run/simulate.ts`). Ele nota 85% dos golpes à
vista, confere a resposta do chefe em metade dos turnos, lembra das técnicas em metade, erra a conta em até 25%, tenta pôr
duas em linha e compra o que chama a atenção. **O equilíbrio da História se mede com ele**; `careful` é só o teto.

```
npx tsx packages/shared/scripts/simulate-map.ts 400 player=medium
```

O chefe simulado pensa 1.800 iterações, o que 45 ms permitem num PC.

## 2. Regras

### 2.1 A tela diz o que acontece
- `BattleEvent.bossHit` traz `left` (vida depois do golpe) e `taken` (o que saiu de fato). A barra nunca passa do que o
  chefe perdeu; se ele se segurou ao virar a página, a conta diz "Ele se segurou: −N".
- A prévia só fica vermelha se o golpe vencer a luta.
- O aviso de destino usa o tabuleiro **depois** da jogada: fechar o próprio quadrante de destino é jogada livre.
- No treino, toda posição obedece à regra que ele ensina.

### 2.2 Inimigo
- `foeMove(battle, lance da IA, semente)`: se pode fechar um quadrante e a IA escolheu outra casa, fecha com chance
  `config.grip` (0, 60% e 85% por etapa). Entre dois fechamentos, prefere completar a linha e depois o que menos entrega.
- `thinkingOf(battle)`: na segunda página o chefe pensa como no tabuleiro seguinte, que quase nunca chegava.
- Lacaio e Grande Borrão da última etapa pensam como `casual`: nunca melhor que o chefe final.
- Vida dos finais, para compensar: Espelho 920, Autor 760, Bicho Ruim 740.

### 2.3 Folhas
- **Dupla**: +1 Mult por nível a partir do 2º quadrante fechado no tabuleiro (4, 5 e 6 de ouro).
- **Final**: +2 Mult por nível com o inimigo na metade da vida ou menos.

### 2.4 Caminhos
- Ilha calma paga 2 de ouro a mais.
- O lacaio do desvio paga 4 a mais e devolve 1 de vida, sem passar do máximo; o cartão do mapa mostra.

### 2.5 Combo afiado (muda a SPEC-024 §2.2)
- Limites 1,8 / 3 / 4,5. O aviso, retirado na SPEC-030, volta como fala do Seu Clipe.

## 3. Medição (jogador médio)

| | Antes | Depois |
|---|---|---|
| História, tudo aberto | 34% (300) | 33% (400) |
| História, jogador novo | 35% (300) | 38% (400) |
| Sempre o lacaio no desvio | 14% (200) | 28% (300) |
| Quem compra pensando só na força | 17% (400) | 24% (400) |
| Cuidadoso | 44% (200) | 54% (200) |

Margem de 4 a 7 pontos. "Antes" do lacaio e da compra já inclui o inimigo novo.

## 4. Fora daqui
Última loja sem decisão difícil, Caneta e Borracha pouco úteis, texto da segunda página, etiqueta de dano sobre a miniatura
no celular.

## 5. Falta
O dono jogar 3 histórias e dizer se o inimigo ficou esperto ou injusto.
