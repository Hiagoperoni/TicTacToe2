# Publicar a versão web

O site fica no Cloudflare Pages, no projeto `ultimate-ttt`, sem ligação automática com o GitHub: publicar é um comando.

| Endereço | Comando | De onde |
|---|---|---|
| `https://ultimate-ttt-2st.pages.dev` | `npm run deploy:web` | `main` atualizada |
| `https://quality.ultimate-ttt-2st.pages.dev` | `npm run deploy:web:preview` | `quality` atualizada |

1. Uma vez por máquina: `npx wrangler login`. `npx wrangler whoami` mostra a conta.
2. `git switch main` e `git pull`, sem nada pendente em `git status`.
3. Publique primeiro a prévia, abra e jogue uma luta e uma partida clássica.
4. `npm run deploy:web` roda tipos, testes, limites e textos antes; se algo falhar, nada é publicado.
5. Abra o site numa janela anônima e confira a entrada, a História e o clássico.

**Voltar atrás:** no painel do Cloudflare, Workers & Pages → `ultimate-ttt` → Deployments → a versão anterior → *Rollback*.

## Online

Sem `VITE_ROOM_SERVER_URL`, o Online aparece com cadeado e "Em breve", e a ranqueada, que mora nele, também não abre. Para abrir,
publique o Worker (`packages/backend/README.md`) e compile com o endereço `wss://` dele nessa variável.

## O que o site guarda

Tudo fica no navegador de quem joga (progresso, preferências, elo). O site não tem conta, cookie nem medição.
