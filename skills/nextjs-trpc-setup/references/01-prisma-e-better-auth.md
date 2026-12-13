# Prisma 7 + Better Auth

## `prisma.config.ts` (raiz)

Modelo: [`templates/files/prisma.config.ts`](../templates/files/prisma.config.ts).

## `prisma/schema.prisma` (base)

Os models do Better Auth entram depois, gerados pelo CLI.

Modelo: [`templates/files/prisma/schema.prisma`](../templates/files/prisma/schema.prisma).

## `src/lib/prisma.ts`

Modelo: [`templates/files/src/lib/prisma.ts`](../templates/files/src/lib/prisma.ts).

### Postgres em vez de SQLite

Troque `provider = "sqlite"` por `"postgresql"`, instale `@prisma/adapter-pg@^7` e `pg` no lugar de `@prisma/adapter-better-sqlite3`, use `PrismaPg` com `connectionString: process.env.DATABASE_URL` e mude `provider: "sqlite"` para `"postgresql"` no `prismaAdapter` do Better Auth. Confirme a API do adapter na documentação do Prisma antes.

## `src/lib/auth.ts`

Modelo: [`templates/files/src/lib/auth.ts`](../templates/files/src/lib/auth.ts).

## Models do Better Auth

Ordem obrigatória:

1. `npx prisma generate` (com o schema base).
2. `npx @better-auth/cli@latest generate --config src/lib/auth.ts --output <pasta-temporária>/better-auth-schema.prisma --yes`
3. Mescle: schema base + tudo a partir de `model User` do arquivo gerado.
4. `npx prisma validate` → `npx prisma migrate dev --name init_auth` → `npx prisma generate` de novo.

Use uma pasta temporária fora do projeto (o scratchpad da sessão, se houver). Models gerados: `User`, `Session`, `Account`, `Verification`, com `role`, `banned`, `banReason` e `banExpires` vindos do plugin admin.

## `src/lib/auth-client.ts`

Modelo: [`templates/files/src/lib/auth-client.ts`](../templates/files/src/lib/auth-client.ts).

## `src/app/api/auth/[...all]/route.ts`

Modelo: [`templates/files/src/app/api/auth/[...all]/route.ts`](../templates/files/src/app/api/auth/[...all]/route.ts).

## `.env.example` (commitável) e `.env` (gerado, ignorado)

```
DATABASE_URL="file:./dev.db"
BETTER_AUTH_SECRET="troque-por-um-segredo-com-32-caracteres-ou-mais"
BETTER_AUTH_URL="http://localhost:3000"
NEXT_PUBLIC_BETTER_AUTH_URL="http://localhost:3000"
```

Crie o `.env` a partir do exemplo e gere o segredo com:

```bash
node -e 'console.log(require("crypto").randomBytes(32).toString("base64url"))'
```

Nunca mostre o segredo gerado no chat.

## `.gitignore` (acrescente)

```
# prisma
/src/generated/prisma
/prisma/*.db
/prisma/*.db-journal
/*.db
/*.db-journal
```

Confira se `.env` já está ignorado (o `create-next-app` ignora `.env*`). Se o padrão for `.env*`, acrescente `!.env.example` para o exemplo ser versionado.

## `prisma/seed.ts` (superadmin)

Modelo: [`templates/files/prisma/seed.ts`](../templates/files/prisma/seed.ts).

A senha é só para desenvolvimento: avise que deve ser trocada antes de produção. O seed precisa usar `hashPassword` do Better Auth, senão o login falha.

Rode `npm run db:migrate` (primeira vez) e `npm run db:seed`. Confirme que o seed roda duas vezes sem erro.
