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
