# ADR-023 — Ranqueada: elo direto dos pontos, bot só até o Ouro

Status: **Aceito** (27/12/2026) · SPEC: [SPEC-034](../specs/SPEC-034-pontos-e-elos.md) ·
Plano: [plano do online](../specs/base/10-plano-online-e-poderes.md)

## Contexto

O dono quer ranqueada com promoção, rebaixamento e elos, em duas regras: normal e com poderes. O servidor ainda não está no ar.

## Decisão

1. **Um número só.** Cada regra tem os seus pontos (Glicko-2), e o elo sai direto deles. Não há um segundo número escondido nem série de promoção.
2. **Sobe na hora, desce com folga.** Cruzou a linha, subiu. Só desce 25 pontos abaixo dela, e quem acabou de mudar de elo tem três partidas de proteção.
3. **Bot só até o Ouro** (decisão do dono, 27/12/2026; antes, não valia nada). Vencer o bot da fila dá pontos até 1649; Platina para
   cima, só contra pessoas. Perder para ele custa sempre, e quem já passou do teto não perde pontos por vencer.
4. **Identidade anônima** por aparelho até existirem contas (SPEC-035).
5. **O servidor será a fonte.** A conta é pura e mora em `shared/src/ranked/`, para o servidor usar a mesma. Até lá o jogo mostra a
   página, os elos e como subir, e o botão de jogar diz que abre com o servidor. Nada que valha pontos roda só no aparelho.

## Consequências

- O que se vê é o que vale: "faltam 30 para Ouro II" é sempre verdade.
- Os pontos guardados no aparelho são só um espelho. Quem mexe neles não ganha nada, porque o servidor não os lerá.
- Mudar linha, folga ou proteção é mudar `ranked/config.ts` e os textos se ajustam sozinhos.

## Alternativas descartadas

- **Pontos de liga separados da força escondida**: exige explicar por que duas vitórias iguais valem diferente.
- **Liberar a ranqueada contra a IA enquanto o servidor não vem**: encheria a escada de elos que não significam nada.
