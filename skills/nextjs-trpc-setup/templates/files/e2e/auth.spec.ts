import { expect, test } from "@playwright/test";

// Usa o superadmin do prisma/seed.ts (só desenvolvimento).
const EMAIL = "superadmin@example.com";
const PASSWORD = "Teste123@";

test("sem sessão, a home leva ao sign-in", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(
    page.getByRole("heading", { name: "Entrar na sua conta" }),
  ).toBeVisible();
});

test("formulário vazio mostra a validação do zod traduzida", async ({
  page,
}) => {
  await page.goto("/sign-in");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("Campo obrigatório.").first()).toBeVisible();
});

test("senha errada mostra o erro do Better Auth", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("E-mail").fill(EMAIL);
  await page.getByLabel("Senha").fill("senha-errada");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("E-mail ou senha inválidos.")).toBeVisible();
});

test("login pela tela, home com dados do tRPC e logout", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("E-mail").fill(EMAIL);
  await page.getByLabel("Senha").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(
    page.getByRole("heading", { name: "Olá, Super Admin" }),
  ).toBeVisible();
  await expect(page.getByText("Seu papel: superadmin")).toBeVisible();
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
});
