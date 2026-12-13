---
name: nextjs-trpc-setup
description: Instala e configura a stack de app num projeto Next.js (App Router) - TanStack Query, TanStack Table, Zustand, next-themes (tema light por padrão), next-intl, nuqs, tRPC v11, Better Auth (com plugin admin e roles), Prisma 7 (SQLite por padrão), react-hook-form, @hookform/resolvers e zod - mais seed de superadmin, formulários com o Field do shadcn/ui e regras de estrutura de pastas e de chamadas de dados para agentes. Use quando o usuário pedir "configurar Next com tRPC", "setup Next + tRPC + Better Auth + Prisma", "instalar a stack de app no Next", ou rodar /nextjs-trpc-setup. Roda depois da skill nextjs-quality-setup.
license: MIT
metadata:
  author: claudiosoaresdev
  version: "1.0.1"
---

# nextjs-trpc-setup

Configura um projeto Next.js 16 com a stack de app abaixo, sem criar páginas de produto. Os blocos de código em `references/` são o estado final validado: copie e adapte ao nome do projeto.

| Área | Libs |
| --- | --- |
| Dados do servidor | `@tanstack/react-query`, `@trpc/server`, `@trpc/client`, `@trpc/tanstack-react-query`, `zod` |
| Tabelas | `@tanstack/react-table` |
| Estado de UI | `zustand` |
| Estado na URL | `nuqs` |
| Tema | `next-themes` (padrão `light`) |
| i18n | `next-intl` (locale por cookie, sem prefixo na URL) |
| Auth | `better-auth` (e-mail e senha, plugin `admin` com roles `superadmin`, `admin`, `user`) |
| Banco | `prisma@^7`, `@prisma/client@^7`, `@prisma/adapter-better-sqlite3@^7` (SQLite) |
| Formulários | `react-hook-form`, `@hookform/resolvers`, `zod` |
| UI base | shadcn/ui (`button`, `input`, `label`, `card`, `dropdown-menu`, `field`, `alert`), usado pelo campo de formulário |
| Utilitários | `server-only`, `client-only`, `tsx`, `dotenv` |

`<skill>` abaixo é a pasta desta skill (onde está este `SKILL.md`).

## Arquivos desta skill

| Arquivo | Conteúdo |
| --- | --- |
| `references/01-prisma-e-better-auth.md` | Prisma 7 + SQLite, Better Auth, rotas de auth, `.env`, seed do superadmin |
| `references/02-trpc.md` | tRPC v11 com TanStack Query: init, router, client, server, rota |
| `references/03-providers-tema-i18n-url-estado.md` | Providers, next-themes, next-intl, nuqs, Zustand, layout raiz |
| `references/04-formularios.md` | react-hook-form + zod + `Field`, erros do Better Auth, paridade das mensagens |
| `references/05-proxy-e-regras.md` | `src/proxy.ts` e as regras de estrutura para `CLAUDE.md` e `AGENTS.md` |
| `references/06-armadilhas.md` | Problemas conhecidos e como evitar |

## Princípios

- **Nunca sobrescreva sem perguntar.** Se já existir `prisma/schema.prisma`, `src/lib/auth.ts`, `src/app/layout.tsx`, `next.config.ts`, `components.json` ou `src/components/providers.tsx`, leia, explique a diferença e proponha a mudança antes de editar.
- **Detecte antes de escrever** (Passo 1).
- **Use o gerenciador do projeto.** O lockfile decide (`pnpm-lock.yaml` → pnpm, `yarn.lock` → yarn, `bun.lock`/`bun.lockb` → bun, senão npm). Os exemplos usam npm.
- **Versões atuais.** Na dúvida sobre uma API, consulte a documentação (Context7) ou `node_modules/next/dist/docs/`. Next 16 usa `proxy.ts` no lugar de `middleware.ts`.
- **Não troque o que funciona.** Se o projeto já usa outro ORM, auth ou camada de API, não substitua: ofereça a migração como próximo passo.

## Passo 1 — Detectar o projeto

```bash
node -v
cat package.json
ls pnpm-lock.yaml yarn.lock bun.lock bun.lockb package-lock.json 2>/dev/null
git rev-parse --is-inside-work-tree 2>/dev/null || echo "NO_GIT"
ls prisma/schema.prisma components.json src/lib/auth.ts src/app/layout.tsx next.config.* 2>/dev/null
grep -E '"(next|react|typescript|vitest|husky|prisma|better-auth|@trpc/server)"' package.json
```

- Sem projeto Next: pare e sugira rodar a skill `nextjs-quality-setup` (que cria o projeto) ou `npx create-next-app@latest`.
- Sem a stack de qualidade (sem `vitest`, `husky` ou scripts `lint`/`typecheck`): avise que a validação fica parcial e sugira `nextjs-quality-setup` antes. Siga se o usuário quiser.
- Registre gerenciador, versão do Next, se usa `src/` (os caminhos abaixo assumem `src/`), TypeScript e Node.

## Passo 2 — Confirmar escopo (só pergunte se mudar o resultado)

- Instalar tudo (padrão) ou só parte (ex.: sem auth).
- Banco: SQLite (padrão, `./dev.db`) ou Postgres (troque `provider` e o adapter, ver `references/01-prisma-e-better-auth.md`).
- Idiomas: `pt-BR` (padrão) e `en`. Pergunte se quer outros.
- Componentes do shadcn: lista curada (padrão) ou `--all` (ver armadilhas).

## Passo 3 — Instalar dependências

```bash
npm i @tanstack/react-query @tanstack/react-table zustand next-themes next-intl nuqs \
  @trpc/server @trpc/client @trpc/tanstack-react-query zod server-only client-only \
  better-auth @prisma/client@^7 @prisma/adapter-better-sqlite3@^7 \
  react-hook-form @hookform/resolvers
npm i -D prisma@^7 tsx dotenv
```

shadcn/ui (usa o Tailwind v4 do `create-next-app`; o `init` cria `components.json` e `src/lib/utils.ts` e altera `globals.css`):

```bash
npx shadcn@latest init --defaults --yes
npx shadcn@latest add button input label card dropdown-menu field alert --yes
```

O `init` atual do shadcn instala o pacote npm `cn` e deixa `src/lib/utils.ts` reexportando `cn` dele, e os componentes importam `from "cn"` direto. Troque pelo `cn` local (clsx + tailwind-merge):

```bash
grep -rl 'from "cn"' src           # confira o que importa o pacote
npm uninstall cn
npm i clsx tailwind-merge
```

Reescreva `src/lib/utils.ts` com a versão de `references/03-providers-tema-i18n-url-estado.md` e troque `from "cn"` por `from "@/lib/utils"` em todos os arquivos listados (macOS: `grep -rl 'from "cn"' src | xargs sed -i '' 's|from "cn"|from "@/lib/utils"|'`; Linux: `sed -i` sem `''`). Depois, `grep -rn 'from "cn"' src` não deve achar nada.

Regras de versão:

- **Prisma 7 estável.** Não use a 8 enquanto for RC.
- **TanStack Table v9** tem API nova. Confirme na documentação antes de escrever tabelas; na dúvida, fixe `@tanstack/react-table@^8`.
- Não deixe o pacote npm `cn` no projeto. O `cn` vem de `@/lib/utils` (clsx + tailwind-merge), como explicado acima.

Scripts do `package.json` (acrescente sem apagar as chaves existentes):

```json
{
  "postinstall": "prisma generate",
  "db:generate": "prisma generate",
  "db:migrate": "prisma migrate dev",
  "db:deploy": "prisma migrate deploy",
  "db:reset": "prisma migrate reset",
  "db:seed": "prisma db seed",
  "db:studio": "prisma studio"
}
```

## Passo 4 — Banco e auth

Siga `references/01-prisma-e-better-auth.md` na ordem: `prisma.config.ts`, schema base, `src/lib/prisma.ts`, `src/lib/auth.ts`, models do Better Auth (gerados pelo CLI), migração, `auth-client`, rota `api/auth/[...all]`, `.env.example` e `.env`, `.gitignore` e seed do superadmin.

A ordem importa: o CLI do Better Auth importa `src/lib/auth.ts`, que importa o client gerado pelo Prisma.

## Passo 5 — tRPC

Siga `references/02-trpc.md`: `src/trpc/init.ts` (contexto com a sessão do Better Auth e as procedures `baseProcedure`, `protectedProcedure` e `adminProcedure`), router de exemplo, `query-client`, `client.tsx`, `server.tsx` e a rota `api/trpc/[trpc]`.

## Passo 6 — Providers, tema, i18n, URL e estado

Siga `references/03-providers-tema-i18n-url-estado.md`: `src/components/providers.tsx` (next-themes com `defaultTheme="light"`, TanStack Query, tRPC e `NuqsAdapter`), configuração do next-intl, `next.config.ts`, layout raiz, store do Zustand e `src/lib/utils.ts`.

## Passo 7 — Formulários

Siga `references/04-formularios.md`: schemas zod em `src/lib/validation/` com mensagens como chaves do next-intl, campo reutilizável `TextField` com `Field` e `Controller`, tratamento de erros do Better Auth e teste de paridade das mensagens.

## Passo 8 — Proxy e regras para agentes

Siga `references/05-proxy-e-regras.md`: crie `src/proxy.ts` e grave as regras de estrutura e de dados em `CLAUDE.md` e no fim de `AGENTS.md` (preservando os blocos gerados pelo `next dev`).

## Passo 9 — Validar (não declare pronto sem rodar)

```bash
npm run lint
npm run format:check
npm run typecheck
npm test
npm run db:seed        # deve rodar duas vezes sem erro
npm run build
```

Rode só os scripts que existirem e diga quais faltaram.

Smoke test de auth e tRPC, com o servidor na porta de `BETTER_AUTH_URL` (o header `Origin` precisa bater com ela):

```bash
npm start -- -p 3000 &   # guarde o PID e encerre só esse processo depois
B=http://localhost:3000; O="Origin: $B"; J="Content-Type: application/json"
curl -s "$B/api/trpc/health"                                   # {"result":{"data":{"status":"ok"}}}
curl -s -c cj.txt -X POST "$B/api/auth/sign-in/email" -H "$J" -H "$O" \
  --data '{"email":"superadmin@example.com","password":"Teste123@"}'   # 200
curl -s -b cj.txt "$B/api/trpc/me"                             # role superadmin
curl -s -X POST "$B/api/auth/sign-in/email" -H "$J" -H "$O" \
  --data '{"email":"superadmin@example.com","password":"x"}'    # INVALID_EMAIL_OR_PASSWORD
rm -f cj.txt
```

Ao encerrar, mate só o PID que você iniciou. Não use `pkill -f next`.

## Armadilhas

Leia `references/06-armadilhas.md` antes de começar e de novo se algo falhar.

## Resumo final ao usuário

Liste os arquivos criados ou alterados, os scripts novos, o resultado de cada validação e o que ficou pendente (CI, primeiro commit e a **troca da senha do seed antes de produção**). Explique as escolhas grandes em uma frase cada: SQLite (zero infraestrutura), Prisma 7 (estável), tema light por padrão, locale por cookie (sem prefixo na URL), `instant = false` no layout (cookie lido no `<html>`), nuqs para estado que deve sobreviver ao refresh e ser compartilhável pela URL, Zustand só para estado de UI.

Não commite sem o usuário pedir.
