# ADR-017 — Idiomas e acessibilidade desde o início

Status: **Aceito** (22/12/2026) · Pedido direto do dono · SPEC: [SPEC-016](../specs/SPEC-016-idiomas-e-acessibilidade.md)

## Contexto

O jogo só existe em português. Os textos estão em `src/copy/*.ts` e, em parte, dentro
de componentes e catálogos. O dono quer todas as línguas desde o início, um arquivo por
língua, e que nenhum texto novo entre sem todas elas. Quanto mais tarde, mais caro.

## Decisão

1. **Um arquivo JSON por língua** em `packages/frontend/src/locales/<código>.json`.
   JSON e não TypeScript: tradutor edita sem saber programar, ferramentas de tradução
   leem, e não esbarra no limite de 300 linhas dos `.ts`.
2. **`pt-BR.json` é a fonte.** As chaves são tipadas a partir dele.
3. **Sem biblioteca de i18n.** Um formatador próprio, pequeno, com variáveis e plural
   por `Intl.PluralRules`. Mantém o pacote leve.
4. **Regra permanente:** texto visível novo ou alterado entra em **todas** as línguas no
   mesmo PR. Um teste falha se faltar chave, variável ou forma de plural.
5. **Adaptar, não traduzir ao pé da letra.** Nomes e trocadilhos têm nota de sentido em
   `docs/i18n/GLOSSARIO.md`.
6. **Honestidade sobre a qualidade.** Cada língua declara se foi revisada por falante
   nativo. Enquanto não foi, a tela de idiomas mostra "tradução em revisão".
7. **Acessibilidade é critério de aceite**, com alvo WCAG 2.2 nível AA, e não etapa final.
8. **O domínio não fala.** `packages/shared` devolve códigos; quem escreve é o frontend.
   Mensagens de erro para desenvolvedor continuam em português.

## Consequências

- Todo recurso novo custa também a tradução. É o preço que o dono aceitou.
- Textos longos (alemão, russo) e escrita da direita para a esquerda viram caso de teste
  de layout.
- O pacote inicial leva só uma língua; as demais são baixadas quando escolhidas.
