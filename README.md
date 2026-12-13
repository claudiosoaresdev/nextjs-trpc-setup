# Next.js tRPC Setup

[![Release](https://img.shields.io/github/v/release/claudiosoaresdev/nextjs-trpc-setup)](https://github.com/claudiosoaresdev/nextjs-trpc-setup/releases)
[![Validate](https://github.com/claudiosoaresdev/nextjs-trpc-setup/actions/workflows/validate.yml/badge.svg)](https://github.com/claudiosoaresdev/nextjs-trpc-setup/actions/workflows/validate.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Skill para agentes de IA que instala e configura a **stack de app** num projeto [Next.js](https://nextjs.org) (App Router): API tipada com tRPC, dados com TanStack Query, autenticação com Better Auth, banco com Prisma 7, i18n, tema, estado na URL e formulários validados.

> Segunda parte do setup de um projeto Next.js. Rode antes a skill [`nextjs-quality-setup`](https://github.com/claudiosoaresdev/nextjs-quality-setup), que cria o projeto e configura lint, formatação e testes.

## Para que serve

Ligar tRPC, TanStack Query, Better Auth e Prisma no Next 16 tem muitos detalhes que só aparecem na hora: a ordem certa entre o Prisma e o CLI do Better Auth, o client do Better Auth que não lança erro, o loop de redirect entre o proxy e o layout protegido, o layout que quebra o build com `cacheComponents`. Esta skill aplica uma configuração validada, com essas armadilhas já resolvidas, e entrega a base funcionando de ponta a ponta: login pela tela, home protegida que lê dados pelo tRPC e logout. Fora isso, não cria páginas de produto.

## O que instala

| Área | Libs | Configuração |
| --- | --- | --- |
| API | `@trpc/server`, `@trpc/client`, `@trpc/tanstack-react-query` | tRPC v11 com procedures `baseProcedure`, `protectedProcedure` e `adminProcedure`, prefetch em Server Components e `caller` no servidor |
| Dados do servidor | `@tanstack/react-query` | `QueryClient` com hidratação entre servidor e cliente |
| Tabelas | `@tanstack/react-table` | Instalada para tabelas de dados (paginação e filtros na URL) |
| Estado de UI | `zustand` | Store de exemplo (`sidebarOpen`); dados do servidor nunca vão para cá |
| Estado na URL | `nuqs` | `NuqsAdapter` nos providers, para filtros, busca e paginação compartilháveis por link |
| Tema | `next-themes` | Tema **light por padrão**, com opção de dark e sistema |
| i18n | `next-intl` | `pt-BR` (padrão) e `en`, locale por cookie, sem prefixo na URL |
| Auth | `better-auth` | E-mail e senha, plugin admin, roles `superadmin`, `admin` e `user`, rota `api/auth/[...all]` |
| Banco | `prisma` 7, `@prisma/client` 7, `@prisma/adapter-better-sqlite3` 7 | SQLite por padrão (`./dev.db`), client gerado em `src/generated/prisma`, seed idempotente de superadmin |
| Formulários | `react-hook-form`, `@hookform/resolvers`, `zod` | Schemas com mensagens como chaves do next-intl, campo `TextField` com o `Field` do shadcn/ui |
| UI base | shadcn/ui (`button`, `input`, `label`, `card`, `dropdown-menu`, `field`, `alert`) | Usada pelo campo de formulário |
| Utilitários | `server-only`, `client-only`, `tsx`, `dotenv`, `clsx`, `tailwind-merge` | Fronteira servidor/cliente, seed, variáveis de ambiente e o `cn` local (no lugar do pacote `cn` que o shadcn instala) |

### Arquivos principais

```
prisma.config.ts
prisma/schema.prisma            # base + models do Better Auth
prisma/seed.ts                  # superadmin de desenvolvimento
src/lib/prisma.ts               # client com adapter SQLite
src/lib/auth.ts                 # Better Auth (servidor)
src/lib/auth-client.ts          # Better Auth (cliente)
src/lib/auth-errors.ts          # código de erro → chave i18n
src/lib/validation/auth.ts      # schemas zod
src/trpc/{init,query-client,server}.ts(x), client.tsx, routers/_app.ts
src/app/api/auth/[...all]/route.ts
src/app/api/trpc/[trpc]/route.ts
src/components/providers.tsx    # next-themes, nuqs, TanStack Query, tRPC
src/components/form/text-field.tsx
src/i18n/{config,request}.ts
src/messages/{pt-BR,en}.json + messages.test.ts
src/stores/ui-store.ts
src/proxy.ts                    # redirect de quem não tem sessão
src/app/(public)/sign-in/       # tela de login (formulário com react-hook-form + zod)
src/app/(protected)/            # layout com checagem de sessão, home e logout
e2e/auth.spec.ts                # teste no navegador do fluxo de auth
CLAUDE.md / AGENTS.md           # regras de estrutura e de dados para agentes
.env.example
```

### Scripts no `package.json`

`postinstall`, `db:generate`, `db:migrate`, `db:deploy`, `db:reset`, `db:seed` e `db:studio`.

### Regras para agentes

A skill grava em `CLAUDE.md` e `AGENTS.md` as regras que mantêm o projeto organizado: componentes nunca chamam tRPC, `fetch` ou Prisma direto; leitura com `useQuery(trpc.x.queryOptions())` e escrita com `useMutation`; componentes e hooks de uma rota ficam em `_components/` e `_hooks/`; dados do servidor só no TanStack Query, estado de URL no nuqs e estado de UI no Zustand; textos sempre pelo next-intl.

## Como funciona

Os arquivos ficam em `templates/files/` (código real, formatado e testado) e quem aplica é o `scripts/stack.mjs`. O agente não copia código à mão.

1. **`detect`:** confere o projeto, se a stack de qualidade já está instalada e se ele já usa outro ORM ou auth (nesse caso, para).
2. **`install`:** dependências, shadcn/ui e a troca do pacote `cn` (que o `shadcn init` atual instala) pelo `cn` local.
3. **`files`:** grava os templates, troca o `layout.tsx` e remove a `page.tsx` só se forem os originais do `create-next-app`, envolve o `next.config` com o next-intl preservando as opções, cria o `.env` com um segredo novo e acrescenta scripts, `.gitignore` e regras para agentes. Arquivo seu com outro conteúdo faz o script parar sem gravar nada. Rodar de novo não muda nada.
4. **`db`:** `prisma generate`, models do Better Auth pelo CLI, migração e seed duas vezes.
5. **Verificação:** `verify --e2e` da skill de qualidade (lint, tipos, testes, build e o fluxo de login no navegador) e `smoke.mjs`, que sobe o build numa porta livre e faz 10 checagens de auth, tRPC, proxy e páginas.

## Quando usar

- "Configura tRPC, Better Auth e Prisma neste Next."
- "Instala a stack de app no projeto."

Ou chame direto: `/nextjs-trpc-setup`.

## Requisitos

- Projeto Next.js 16 com App Router, TypeScript e Tailwind v4 (o padrão do `create-next-app`).
- Node.js 20.9+.
- Recomendado: [`nextjs-quality-setup`](https://github.com/claudiosoaresdev/nextjs-quality-setup) rodada antes, para a validação completa.

## Instalação

A skill fica em [`skills/nextjs-trpc-setup/`](skills/nextjs-trpc-setup). Escolha o jeito que combina com o seu agente.

### Claude Code: como plugin (recomendado)

Dentro do Claude Code:

```text
/plugin marketplace add claudiosoaresdev/nextjs-trpc-setup
/plugin install nextjs-trpc-setup@nextjs-trpc-setup
```

Para atualizar depois: `/plugin marketplace update nextjs-trpc-setup`.

### Qualquer agente: com o CLI `skills`

O [CLI `skills`](https://github.com/vercel-labs/skills) copia a skill para a pasta certa de cada agente:

```bash
npx skills add claudiosoaresdev/nextjs-trpc-setup                    # pergunta em quais agentes instalar
npx skills add claudiosoaresdev/nextjs-trpc-setup -g -a claude-code  # global, só no Claude Code
npx skills add claudiosoaresdev/nextjs-trpc-setup -g -a codex        # global, só no Codex
npx skills add claudiosoaresdev/nextjs-trpc-setup -g -a antigravity  # global, só no Antigravity
```

### Manual (clone e copie a pasta)

```bash
git clone https://github.com/claudiosoaresdev/nextjs-trpc-setup.git
```

Depois copie (ou crie um link simbólico de) `skills/nextjs-trpc-setup` para a pasta de skills do agente:

| Agente | Global (todos os projetos) | Só no projeto |
| --- | --- | --- |
| Claude Code | `~/.claude/skills/nextjs-trpc-setup/` | `.claude/skills/nextjs-trpc-setup/` |
| Codex | `~/.codex/skills/nextjs-trpc-setup/` | `.agents/skills/nextjs-trpc-setup/` |
| Antigravity | `~/.gemini/config/skills/nextjs-trpc-setup/` | `.agents/skills/nextjs-trpc-setup/` |

Exemplo para o Claude Code, com link simbólico (um `git pull` no clone atualiza a skill):

```bash
ln -s "$(pwd)/nextjs-trpc-setup/skills/nextjs-trpc-setup" ~/.claude/skills/nextjs-trpc-setup
```

As pastas do Codex e do Antigravity mudaram entre versões. Se a skill não aparecer, confira a documentação do [Codex](https://developers.openai.com/codex/skills) e do [Antigravity](https://antigravity.google/docs/skills).

### claude.ai (web e app)

Compacte a pasta `skills/nextjs-trpc-setup` em `.zip` e envie em **Configurações → Capabilities → Skills**. Scripts que rodam no seu terminal só funcionam em agentes com acesso ao seu computador (Claude Code, Codex, Antigravity).

Depois de instalar, abra uma sessão nova para o agente carregar a skill.

## Estrutura

```
skills/nextjs-trpc-setup/
├── SKILL.md                     # fluxo e ordem dos passos
├── scripts/
│   ├── stack.mjs                # detect, install, files, db
│   └── smoke.mjs                # smoke test do build
├── templates/
│   ├── files/                   # tudo o que vai para o projeto
│   └── agent-rules.md           # regras para CLAUDE.md e AGENTS.md
└── references/                  # o porquê de cada parte e as armadilhas
```

## Testes

- **Unitários** (`tests/stack.test.mjs`): `detect`, recusa com outro ORM/auth, `files` em projeto de exemplo (troca dos originais do `create-next-app`, `next.config`, `.env` com segredo que não aparece na saída, `.gitignore`, regras sem duplicar, conflitos, `--force`, idempotência).
- **Ponta a ponta** (`tests/e2e.sh`): `create-next-app` → `nextjs-quality-setup` → `install` → `files` → `db` → `verify --e2e` (login pela tela no Chromium) → `smoke.mjs`. Roda no CI a cada push.

## Segurança

- O seed cria `superadmin@example.com` com uma senha **de desenvolvimento**. Troque antes de produção.
- O `BETTER_AUTH_SECRET` é gerado localmente no `.env` (ignorado pelo git) e nunca aparece no chat.
- A skill não faz commit sem você pedir.

## Skills relacionadas

- [`nextjs-quality-setup`](https://github.com/claudiosoaresdev/nextjs-quality-setup): cria o projeto e configura ESLint, Prettier, Husky, lint-staged, commitlint, Vitest e Playwright. Rode antes desta.

## Contribuindo

Veja [CONTRIBUTING.md](CONTRIBUTING.md). Mudanças ficam registradas no [CHANGELOG.md](CHANGELOG.md).

## Licença

[MIT](LICENSE) © Claudio Soares
