# Prisma 7 + Better Auth

## `prisma.config.ts` (raiz)

```ts
import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
```

## `prisma/schema.prisma` (base)

Os models do Better Auth entram depois, gerados pelo CLI.

```prisma
generator client {
  provider   = "prisma-client"
  output     = "../src/generated/prisma"
  engineType = "client"
}

datasource db {
  provider = "sqlite"
}
```

## `src/lib/prisma.ts`

```ts
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient() {
  const adapter = new PrismaBetterSqlite3({
    url: process.env.DATABASE_URL ?? "file:./dev.db",
  });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
```

### Postgres em vez de SQLite

Troque `provider = "sqlite"` por `"postgresql"`, instale `@prisma/adapter-pg@^7` e `pg` no lugar de `@prisma/adapter-better-sqlite3`, use `PrismaPg` com `connectionString: process.env.DATABASE_URL` e mude `provider: "sqlite"` para `"postgresql"` no `prismaAdapter` do Better Auth. Confirme a API do adapter na documentação do Prisma antes.

## `src/lib/auth.ts`

```ts
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements, userAc } from "better-auth/plugins/admin/access";
import { prisma } from "@/lib/prisma";

const ac = createAccessControl(defaultStatements);

export const roles = {
  superadmin: ac.newRole({ ...adminAc.statements }),
  admin: ac.newRole({ ...adminAc.statements }),
  user: ac.newRole({ ...userAc.statements }),
};

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: prismaAdapter(prisma, { provider: "sqlite" }),
  emailAndPassword: { enabled: true },
  plugins: [
    admin({
      ac,
      roles,
      defaultRole: "user",
      adminRoles: ["superadmin", "admin"],
    }),
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
```

## Models do Better Auth

Ordem obrigatória:

1. `npx prisma generate` (com o schema base).
2. `npx @better-auth/cli@latest generate --config src/lib/auth.ts --output <pasta-temporária>/better-auth-schema.prisma --yes`
3. Mescle: schema base + tudo a partir de `model User` do arquivo gerado.
4. `npx prisma validate` → `npx prisma migrate dev --name init_auth` → `npx prisma generate` de novo.

Use uma pasta temporária fora do projeto (o scratchpad da sessão, se houver). Models gerados: `User`, `Session`, `Account`, `Verification`, com `role`, `banned`, `banReason` e `banExpires` vindos do plugin admin.

## `src/lib/auth-client.ts`

```ts
"use client";

import { createAuthClient } from "better-auth/react";
import { adminClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_BETTER_AUTH_URL,
  plugins: [adminClient()],
});

export const { signIn, signOut, signUp, useSession } = authClient;
```

## `src/app/api/auth/[...all]/route.ts`

```ts
import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

export const { GET, POST } = toNextJsHandler(auth);
```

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

```ts
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { prisma } from "../src/lib/prisma";

const SUPERADMIN = {
  name: "Super Admin",
  email: "superadmin@example.com",
  password: "Teste123@",
  role: "superadmin",
};

async function main() {
  const existing = await prisma.user.findUnique({
    where: { email: SUPERADMIN.email },
  });

  const passwordHash = await hashPassword(SUPERADMIN.password);

  if (existing) {
    await prisma.account.updateMany({
      where: { userId: existing.id, providerId: "credential" },
      data: { password: passwordHash },
    });
    await prisma.user.update({
      where: { id: existing.id },
      data: { role: SUPERADMIN.role, emailVerified: true },
    });
    console.log(`Seed: usuário já existia, senha e role atualizados (${SUPERADMIN.email}).`);
    return;
  }

  const userId = randomUUID();
  await prisma.user.create({
    data: {
      id: userId,
      name: SUPERADMIN.name,
      email: SUPERADMIN.email,
      emailVerified: true,
      role: SUPERADMIN.role,
      accounts: {
        create: {
          id: randomUUID(),
          accountId: userId,
          providerId: "credential",
          password: passwordHash,
        },
      },
    },
  });

  console.log(`Seed: superadmin criado (${SUPERADMIN.email}).`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
```

A senha é só para desenvolvimento: avise que deve ser trocada antes de produção. O seed precisa usar `hashPassword` do Better Auth, senão o login falha.

Rode `npm run db:migrate` (primeira vez) e `npm run db:seed`. Confirme que o seed roda duas vezes sem erro.
