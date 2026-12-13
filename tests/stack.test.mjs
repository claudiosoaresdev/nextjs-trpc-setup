import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const SCRIPT = new URL("../skills/nextjs-trpc-setup/scripts/stack.mjs", import.meta.url).pathname;

const CNA_LAYOUT = 'export const metadata = { title: "Create Next App" };\nexport default function RootLayout({ children }) { return children }\n';
const CNA_PAGE = "export default function Home() { return <p>To get started, edit the page.tsx file.</p> }\n";
const CNA_NEXT_CONFIG = 'import type { NextConfig } from "next";\n\nconst nextConfig: NextConfig = {\n  cacheComponents: true,\n};\n\nexport default nextConfig;\n';

function project({ files = {}, deps = {}, devDeps = {} } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "stack-"));
  const all = {
    "package.json": JSON.stringify({ name: "app", scripts: { dev: "next dev" }, dependencies: { next: "16.5.1", ...deps }, devDependencies: { "@playwright/test": "^1", ...devDeps } }, null, 2),
    "src/app/layout.tsx": CNA_LAYOUT,
    "src/app/page.tsx": CNA_PAGE,
    "next.config.ts": CNA_NEXT_CONFIG,
    ".gitignore": "/node_modules\n.env*\n",
    "AGENTS.md": "<!-- BEGIN:nextjs-agent-rules -->\nregras do next\n<!-- END:nextjs-agent-rules -->\n",
    ...files,
  };
  for (const [name, content] of Object.entries(all)) {
    if (content === null) continue;
    mkdirSync(join(dir, name, ".."), { recursive: true });
    writeFileSync(join(dir, name), content);
  }
  return dir;
}
const st = (dir, ...a) => spawnSync("node", [SCRIPT, ...a], { cwd: dir, encoding: "utf8" });
const read = (dir, f) => readFileSync(join(dir, f), "utf8");

test("detect: aponta outro ORM/auth e o que já existe", () => {
  const d = JSON.parse(st(project({ deps: { "drizzle-orm": "1", "next-auth": "5" } }), "detect").stdout);
  assert.deepEqual(d.otherOrm, ["drizzle-orm"]);
  assert.deepEqual(d.otherAuth, ["next-auth"]);
  assert.ok(d.existing.includes("src/app/layout.tsx"));
});

test("install recusa projeto com outro ORM ou auth", () => {
  const r = st(project({ deps: { "drizzle-orm": "1" } }), "install", "--dry-run");
  assert.equal(r.status, 2);
  assert.match(r.stderr, /drizzle-orm/);
});

test("install --dry-run mostra deps, shadcn e não instala", () => {
  const r = st(project(), "install", "--dry-run");
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /npm i @tanstack\/react-query .*nuqs .*better-auth .*clsx tailwind-merge/);
  assert.match(r.stdout, /shadcn@latest init/);
  assert.match(r.stdout, /shadcn@latest add button input label card dropdown-menu field alert/);
});

test("files: grava tudo, troca layout/page originais e envolve o next.config", () => {
  const dir = project();
  const r = st(dir, "files");
  assert.equal(r.status, 0, r.stderr);
  for (const f of ["src/trpc/init.ts", "src/lib/auth.ts", "src/proxy.ts", "src/app/(public)/sign-in/page.tsx", "src/app/(protected)/page.tsx", "prisma/schema.prisma", "e2e/auth.spec.ts", ".env.example"]) {
    assert.ok(existsSync(join(dir, f)), `falta ${f}`);
  }
  assert.ok(!existsSync(join(dir, "src/app/page.tsx")), "page.tsx original removida");
  assert.match(read(dir, "src/app/layout.tsx"), /NextIntlClientProvider/);
  const nc = read(dir, "next.config.ts");
  assert.match(nc, /import createNextIntlPlugin from "next-intl\/plugin";/);
  assert.match(nc, /export default withNextIntl\(nextConfig\);/);
  assert.match(nc, /cacheComponents: true/, "opções existentes preservadas");
  assert.match(read(dir, "src/components/providers.tsx"), /defaultTheme="light"/);
  assert.match(read(dir, "src/components/providers.tsx"), /NuqsAdapter/);
});

test("files: .env com segredo novo, que não aparece na saída; .gitignore e scripts", () => {
  const dir = project();
  const r = st(dir, "files");
  const env = read(dir, ".env");
  const secret = env.match(/BETTER_AUTH_SECRET="([^"]+)"/)[1];
  assert.ok(secret.length >= 40 && !secret.includes("troque"), "segredo gerado");
  assert.ok(!r.stdout.includes(secret) && !r.stderr.includes(secret), "segredo não pode ser impresso");
  const gi = read(dir, ".gitignore");
  assert.match(gi, /\/src\/generated\/prisma/);
  assert.match(gi, /!\.env\.example/);
  const pkg = JSON.parse(read(dir, "package.json"));
  assert.equal(pkg.scripts.postinstall, "prisma generate");
  assert.equal(pkg.scripts["db:seed"], "prisma db seed");
  assert.equal(pkg.scripts.dev, "next dev");
});

test("files: .env existente nunca é sobrescrito", () => {
  const dir = project({ files: { ".env": 'DATABASE_URL="file:./meu.db"\n' } });
  st(dir, "files");
  assert.equal(read(dir, ".env"), 'DATABASE_URL="file:./meu.db"\n');
});

test("files: regras para agentes em CLAUDE.md e AGENTS.md, sem duplicar", () => {
  const dir = project();
  st(dir, "files");
  st(dir, "files");
  const agents = read(dir, "AGENTS.md");
  assert.match(agents, /BEGIN:nextjs-agent-rules/, "bloco do next preservado");
  assert.equal(agents.match(/## Estrutura e dados/g).length, 1);
  assert.equal(read(dir, "CLAUDE.md").match(/## Estrutura e dados/g).length, 1);
});

test("files: rodar de novo é idempotente e o schema crescido pelo db não conflita", () => {
  const dir = project();
  st(dir, "files");
  writeFileSync(join(dir, "prisma/schema.prisma"), read(dir, "prisma/schema.prisma") + "\nmodel User {\n  id String @id\n}\n");
  const r = st(dir, "files");
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(r.stdout, /gravado/);
  assert.match(read(dir, "prisma/schema.prisma"), /model User/);
});

test("files: arquivo do usuário diferente sai com 2 sem gravar; --force sobrescreve", () => {
  const dir = project({ files: { "src/app/layout.tsx": "export default function L({ children }) { return children } // meu layout\n" } });
  const r = st(dir, "files");
  assert.equal(r.status, 2);
  assert.match(r.stderr, /src\/app\/layout\.tsx/);
  assert.ok(!existsSync(join(dir, "src/trpc/init.ts")), "nada pode ter sido gravado");
  assert.equal(st(dir, "files", "--force").status, 0);
  assert.match(read(dir, "src/app/layout.tsx"), /NextIntlClientProvider/);
});

test("files: page.tsx do usuário bloqueia (disputaria a rota /)", () => {
  const dir = project({ files: { "src/app/page.tsx": "export default function Minha() { return null }\n" } });
  const r = st(dir, "files");
  assert.equal(r.status, 2);
  assert.match(r.stderr, /src\/app\/page\.tsx/);
});

test("files: sem Playwright não grava o e2e; next.config desconhecido vira aviso", () => {
  const dir = project({ devDeps: { "@playwright/test": undefined }, files: { "next.config.ts": "module.exports = {}\n" } });
  const pkg = JSON.parse(read(dir, "package.json"));
  delete pkg.devDependencies["@playwright/test"];
  writeFileSync(join(dir, "package.json"), JSON.stringify(pkg));
  const r = st(dir, "files");
  assert.equal(r.status, 0, r.stderr);
  assert.ok(!existsSync(join(dir, "e2e/auth.spec.ts")));
  assert.match(r.stdout, /AVISO: não reconheci o next\.config/);
});

test("recusa projeto sem next ou sem src/app", () => {
  assert.equal(st(project({ files: { "package.json": '{"name":"x"}' } }), "files").status, 2);
  const noSrc = project({ files: { "src/app/layout.tsx": null, "src/app/page.tsx": null, "app/page.tsx": "x" } });
  assert.equal(st(noSrc, "files").status, 2);
});
