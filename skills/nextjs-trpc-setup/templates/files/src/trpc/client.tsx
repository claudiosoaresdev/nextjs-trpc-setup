"use client";

import { createTRPCContext } from "@trpc/tanstack-react-query";
import { routerType } from "@trpc/client";
import type { AppRouter } from "@/trpc/routers/_app";

export const { TRPCProvider, useTRPC, useTRPCClient } = createTRPCContext({
  router: routerType<AppRouter>(),
});
