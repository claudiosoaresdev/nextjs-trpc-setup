# tRPC v11 + TanStack Query

Integração oficial `@trpc/tanstack-react-query`: no cliente, `useQuery(trpc.x.queryOptions())`; no servidor, `prefetch` + `HydrateClient` ou `caller` direto.

## `src/trpc/init.ts`

```ts
import { initTRPC, TRPCError } from "@trpc/server";
import { cache } from "react";
import { auth } from "@/lib/auth";

export const createTRPCContext = cache(async (opts: { headers: Headers }) => {
  const session = await auth.api.getSession({ headers: opts.headers });

  return {
    session: session?.session ?? null,
    user: session?.user ?? null,
  };
});

type Context = Awaited<ReturnType<typeof createTRPCContext>>;

const t = initTRPC.context<Context>().create();

export const createTRPCRouter = t.router;
export const createCallerFactory = t.createCallerFactory;
export const baseProcedure = t.procedure;

const ADMIN_ROLES = ["superadmin", "admin"];

export const protectedProcedure = baseProcedure.use(({ ctx, next }) => {
  if (!ctx.user || !ctx.session) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }
  return next({ ctx: { ...ctx, user: ctx.user, session: ctx.session } });
});

export const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (!ADMIN_ROLES.includes(ctx.user.role ?? "")) {
    throw new TRPCError({ code: "FORBIDDEN" });
  }
  return next({ ctx });
});
```

Sem auth no escopo: remova o `auth.api.getSession`, devolva `{}` no contexto e mantenha só `baseProcedure`.

## `src/trpc/routers/_app.ts`

```ts
import { z } from "zod";
import {
  adminProcedure,
  baseProcedure,
  createTRPCRouter,
  protectedProcedure,
} from "@/trpc/init";

export const appRouter = createTRPCRouter({
  health: baseProcedure.query(() => ({ status: "ok" as const })),

  me: protectedProcedure.query(({ ctx }) => ({
    id: ctx.user.id,
    name: ctx.user.name,
    email: ctx.user.email,
    role: ctx.user.role ?? "user",
  })),

  adminPing: adminProcedure
    .input(z.object({ text: z.string().min(1) }))
    .query(({ input, ctx }) => ({
      greeting: `olá ${input.text}, sua role é ${ctx.user.role}`,
    })),
});

export type AppRouter = typeof appRouter;
```

Routers de domínio ficam em `src/trpc/routers/<domínio>.ts` e entram no `appRouter`.

## `src/trpc/query-client.ts`

```ts
import { defaultShouldDehydrateQuery, QueryClient } from "@tanstack/react-query";

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30 * 1000 },
      dehydrate: {
        shouldDehydrateQuery: (query) =>
          defaultShouldDehydrateQuery(query) || query.state.status === "pending",
      },
    },
  });
}
```

## `src/trpc/client.tsx`

```tsx
"use client";

import { createTRPCContext } from "@trpc/tanstack-react-query";
import { routerType } from "@trpc/client";
import type { AppRouter } from "@/trpc/routers/_app";

export const { TRPCProvider, useTRPC, useTRPCClient } = createTRPCContext({
  router: routerType<AppRouter>(),
});
```

Se a versão instalada do `@trpc/client` não exportar `routerType`, use a forma antiga `createTRPCContext<AppRouter>()`. Confira na documentação do tRPC.

## `src/trpc/server.tsx`

```tsx
import "server-only";

import {
  createTRPCOptionsProxy,
  unstable_createHydrateClient,
  type TRPCQueryOptions,
} from "@trpc/tanstack-react-query";
import { noop } from "@tanstack/react-query";
import { headers } from "next/headers";
import { cache } from "react";
import { createTRPCContext } from "@/trpc/init";
import { makeQueryClient } from "@/trpc/query-client";
import { appRouter } from "@/trpc/routers/_app";

export const getQueryClient = cache(makeQueryClient);

const createContext = async () =>
  createTRPCContext({ headers: await headers() });

export const trpc = createTRPCOptionsProxy({
  ctx: createContext,
  router: appRouter,
  queryClient: getQueryClient,
});

export const HydrateClient = unstable_createHydrateClient(getQueryClient);

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- tipagem oficial do tRPC para queryOptions genéricos
export function prefetch<T extends ReturnType<TRPCQueryOptions<any>>>(
  queryOptions: T,
) {
  const queryClient = getQueryClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- necessário para o cast de infiniteQuery
  if ((queryOptions.queryKey[1] as any)?.type === "infinite") {
    void queryClient.prefetchInfiniteQuery(queryOptions as never).catch(noop);
  } else {
    void queryClient.prefetchQuery(queryOptions).catch(noop);
  }
}

export const caller = appRouter.createCaller(createContext);
```

Se `unstable_createHydrateClient` não existir na versão instalada, crie o `HydrateClient` com `HydrationBoundary` + `dehydrate(getQueryClient())`, como no guia de Server Components do tRPC.

## `src/app/api/trpc/[trpc]/route.ts`

```ts
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { createTRPCContext } from "@/trpc/init";
import { appRouter } from "@/trpc/routers/_app";

const handler = (req: Request) =>
  fetchRequestHandler({
    endpoint: "/api/trpc",
    req,
    router: appRouter,
    createContext: () => createTRPCContext({ headers: req.headers }),
  });

export { handler as GET, handler as POST };
```

## Sem transformer

Sem `superjson`, devolva datas como string ISO. Mapeie erros do Prisma: `P2002` → `CONFLICT`; `P2003` e `P2025` → `NOT_FOUND`.
