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
