import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { createAccessControl } from "better-auth/plugins/access";
import {
  adminAc,
  defaultStatements,
  userAc,
} from "better-auth/plugins/admin/access";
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
