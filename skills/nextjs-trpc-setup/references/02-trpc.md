# tRPC v11 + TanStack Query

Integração oficial `@trpc/tanstack-react-query`: no cliente, `useQuery(trpc.x.queryOptions())`; no servidor, `prefetch` + `HydrateClient` ou `caller` direto.

## `src/trpc/init.ts`

Modelo: [`templates/files/src/trpc/init.ts`](../templates/files/src/trpc/init.ts).

Sem auth no escopo: remova o `auth.api.getSession`, devolva `{}` no contexto e mantenha só `baseProcedure`.

## `src/trpc/routers/_app.ts`

Modelo: [`templates/files/src/trpc/routers/_app.ts`](../templates/files/src/trpc/routers/_app.ts).

Routers de domínio ficam em `src/trpc/routers/<domínio>.ts` e entram no `appRouter`.

## `src/trpc/query-client.ts`

Modelo: [`templates/files/src/trpc/query-client.ts`](../templates/files/src/trpc/query-client.ts).

## `src/trpc/client.tsx`

Modelo: [`templates/files/src/trpc/client.tsx`](../templates/files/src/trpc/client.tsx).

Se a versão instalada do `@trpc/client` não exportar `routerType`, use a forma antiga `createTRPCContext<AppRouter>()`. Confira na documentação do tRPC.

## `src/trpc/server.tsx`

Modelo: [`templates/files/src/trpc/server.tsx`](../templates/files/src/trpc/server.tsx).

Se `unstable_createHydrateClient` não existir na versão instalada, crie o `HydrateClient` com `HydrationBoundary` + `dehydrate(getQueryClient())`, como no guia de Server Components do tRPC.

## `src/app/api/trpc/[trpc]/route.ts`

Modelo: [`templates/files/src/app/api/trpc/[trpc]/route.ts`](../templates/files/src/app/api/trpc/[trpc]/route.ts).

## Sem transformer

Sem `superjson`, devolva datas como string ISO. Mapeie erros do Prisma: `P2002` → `CONFLICT`; `P2003` e `P2025` → `NOT_FOUND`.
