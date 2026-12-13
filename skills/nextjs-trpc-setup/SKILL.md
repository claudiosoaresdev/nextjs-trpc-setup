---
name: nextjs-trpc-setup
description: Instala e configura a stack de app num projeto Next.js (App Router) - TanStack Query, TanStack Table, Zustand, next-themes (tema light por padrão), next-intl, nuqs, tRPC v11, Better Auth (com plugin admin e roles), Prisma 7 (SQLite por padrão), react-hook-form, @hookform/resolvers e zod - com telas mínimas de sign-in e home protegida, seed de superadmin, regras de estrutura para agentes, scripts que aplicam tudo e um smoke test. Use quando o usuário pedir "configurar Next com tRPC", "setup Next + tRPC + Better Auth + Prisma", "instalar a stack de app no Next", ou rodar /nextjs-trpc-setup. Roda depois da skill nextjs-quality-setup.
license: MIT
metadata:
  author: claudiosoaresdev
  version: "1.1.0"
---

# nextjs-trpc-setup

Configura um projeto Next.js 16 com a stack de app e entrega a base funcionando de ponta a ponta: login pela tela, home protegida que lê dados pelo tRPC, logout. Não cria telas de produto além dessas.

| Área | Libs |
| --- | --- |
| API e dados | `@trpc/server`, `@trpc/client`, `@trpc/tanstack-react-query`, `@tanstack/react-query`, `zod` |
| Tabelas | `@tanstack/react-table` |
| Estado | `zustand` (UI), `nuqs` (URL) |
| Tema e i18n | `next-themes` (padrão `light`), `next-intl` (pt-BR e en, locale por cookie) |
| Auth | `better-auth` (e-mail e senha, plugin admin, roles `superadmin`, `admin`, `user`) |
| Banco | `prisma@^7`, `@prisma/client@^7`, `@prisma/adapter-better-sqlite3@^7` (SQLite) |
| Formulários | `react-hook-form`, `@hookform/resolvers`, `zod`, `Field` do shadcn/ui |
| Base | shadcn/ui, `clsx`, `tailwind-merge`, `server-only`, `client-only`, `tsx`, `dotenv` |

Os arquivos ficam em `templates/files/` (código real, formatado e testado) e quem grava é o `scripts/stack.mjs`. Não copie código à mão. As explicações de cada parte estão em `references/`.

`<skill>` abaixo é a pasta desta skill (onde está este `SKILL.md`).

```bash
ST() { node "<skill>/scripts/stack.mjs" "$@"; }
```

## Passo 1 — Detectar

```bash
ST detect
```

- `next: null` ou `hasSrc: false`: pare. Sugira a skill `nextjs-quality-setup` (que cria o projeto com `src/`) ou `create-next-app --src-dir`.
- `qualityInstalled: false`: avise que a verificação fica parcial (sem Vitest, Husky e scripts de qualidade) e sugira rodar `nextjs-quality-setup` antes. Siga se o usuário quiser.
- `otherOrm` ou `otherAuth` não vazios: o projeto já usa outro ORM ou auth. Não troque sem pedido; ofereça a migração como próximo passo e pare.
- `existing` lista templates que já existem com outro conteúdo: o passo 4 vai parar neles.

## Passo 2 — Confirmar escopo (só pergunte se mudar o resultado)

- Banco: SQLite (padrão) ou Postgres (ver `references/01-prisma-e-better-auth.md`; ajuste depois do passo 4).
- Idiomas além de `pt-BR` e `en`.
- Telas mínimas de auth (padrão: sim). Sem elas, o proxy redirecionaria tudo para um `/sign-in` inexistente: se o usuário não quiser as telas, remova também `src/proxy.ts`.

## Passo 3 — Instalar

```bash
ST install            # --dry-run mostra os comandos
```

Instala as dependências com o gerenciador do projeto, roda `shadcn init` e `shadcn add button input label card dropdown-menu field alert`, e **troca o pacote npm `cn`** (que o `shadcn init` atual instala) pelo `cn` local em `src/lib/utils.ts`, ajustando os imports dos componentes.

## Passo 4 — Gravar os arquivos

```bash
ST files
```

- Grava os templates de `templates/files/` (Prisma, Better Auth, tRPC, providers, i18n, mensagens, formulário, telas de sign-in e home, proxy, testes).
- Substitui `src/app/layout.tsx` e remove `src/app/page.tsx` **só se forem os originais do `create-next-app`** (a home passa a ser `src/app/(protected)/page.tsx`).
- Envolve o `export default` do `next.config` com `withNextIntl`, preservando as opções existentes.
- Acrescenta os scripts `db:*` e `postinstall` (mantém os que já existem), as linhas de banco no `.gitignore` e `!.env.example` se o `.gitignore` ignora `.env*`.
- Cria `.env` a partir do `.env.example` com um `BETTER_AUTH_SECRET` novo (nunca sobrescreve um `.env`; nunca mostre o segredo).
- Acrescenta as regras de estrutura em `CLAUDE.md` e `AGENTS.md` (preservando o que já existe).
- Ajusta `src/trpc/client.tsx` e `server.tsx` se a versão instalada do tRPC não tiver `routerType` ou `unstable_createHydrateClient`.
- Limpa os tipos gerados em `.next/types` (de um build anterior, apontariam para a `page.tsx` removida).

**Saída 2:** arquivos existentes com outro conteúdo. Nada foi gravado. Mostre a diferença ao usuário e rode `ST files --force` só com o ok dele. Rodar `files` de novo num projeto já configurado não muda nada.

## Passo 5 — Banco

```bash
ST db
```

Faz, na ordem que importa: `prisma generate` → CLI do Better Auth gera os models → mescla no `schema.prisma` → `prisma validate` → `migrate dev --name init_auth` (ou `migrate deploy` se já houver migrações) → `prisma generate` → seed duas vezes (tem de ser idempotente).

O seed cria `superadmin@example.com` / `Teste123@`, **só para desenvolvimento**: diga ao usuário para trocar antes de produção.

## Passo 6 — Verificar (não declare pronto sem isto)

```bash
npm run format                                          # use o gerenciador do projeto
node "<skill-de-qualidade>/scripts/quality.mjs" verify --e2e   # se a nextjs-quality-setup estiver instalada
node "<skill>/scripts/smoke.mjs"                         # depois do build
```

- Sem a skill de qualidade, rode `lint`, `typecheck`, `test` e `build` que existirem e diga quais faltaram.
- `--e2e` roda `e2e/auth.spec.ts` no navegador: redirect sem sessão, validação traduzida, erro de senha, login pela tela, home com dados do tRPC e logout.
- `smoke.mjs` sobe o build numa porta livre e testa: health, `me` sem sessão (401), redirect do proxy, página de sign-in, login, `me` com role, `adminPing`, home com sessão, senha errada e logout. Ele derruba só o processo que iniciou.

## Armadilhas

Leia `references/06-armadilhas.md` antes de começar e de novo se algo falhar.

## Arquivos desta skill

| Arquivo | Conteúdo |
| --- | --- |
| `scripts/stack.mjs` | `detect`, `install`, `files`, `db` |
| `scripts/smoke.mjs` | Smoke test do build (10 verificações) |
| `templates/files/` | Todos os arquivos que vão para o projeto |
| `templates/agent-rules.md` | Regras de estrutura e de dados para `CLAUDE.md` e `AGENTS.md` |
| `references/01-prisma-e-better-auth.md` | Banco, auth, `.env`, seed, Postgres |
| `references/02-trpc.md` | Contexto, procedures, client e server, prefetch |
| `references/03-providers-tema-i18n-url-estado.md` | Providers, tema, next-intl, nuqs, Zustand, TanStack Table |
| `references/04-formularios.md` | Schemas zod, `TextField`, erros do Better Auth, paridade das mensagens |
| `references/05-proxy-e-regras.md` | Proxy, layout protegido, telas de auth e regras para agentes |
| `references/06-armadilhas.md` | Problemas conhecidos |

## Resumo final ao usuário

Arquivos criados ou alterados, scripts novos, a saída do verify e do smoke, o que ficou pendente (CI, primeiro commit e a **troca da senha do seed antes de produção**) e as escolhas em uma frase cada: SQLite (zero infraestrutura), Prisma 7 (estável), tema light por padrão, locale por cookie (sem prefixo na URL), `instant = false` no layout (cookie lido no `<html>`), nuqs para estado que vai para a URL, Zustand só para UI.

Não commite sem o usuário pedir.
