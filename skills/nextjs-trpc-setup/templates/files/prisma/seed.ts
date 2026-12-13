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
    console.log(
      `Seed: usuário já existia, senha e role atualizados (${SUPERADMIN.email}).`,
    );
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
