#!/usr/bin/env node
// Aplica a stack de app (tRPC, TanStack, Better Auth, Prisma, next-intl, nuqs...) num projeto Next.js.
// Sem dependências. Rode na raiz do projeto.
//
// Uso: node stack.mjs <comando> [opções]
//   detect                 gerenciador, Next, src/, qualidade instalada, arquivos que já existem (JSON)
//   install [--dry-run]    dependências, shadcn/ui e troca do pacote `cn` pelo cn local
//   files [--force]        grava os templates, next.config, scripts, .gitignore, .env e regras para agentes
//   db                     prisma generate, models do Better Auth, migração e seed (2x)
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = process.cwd();
const SKILL = join(dirname(fileURLToPath(import.meta.url)), "..");
const FILES = join(SKILL, "templates", "files");
const args = process.argv.slice(2);
const command = args[0];
const opts = { force: args.includes("--force"), dry: args.includes("--dry-run") };

const die = (msg, code = 1) => {
  console.error(`stack: ${msg}`);
  process.exit(code);
};
const abs = (p) => join(ROOT, p);
const exists = (p) => existsSync(abs(p));
const read = (p) => readFileSync(abs(p), "utf8");
const write = (p, text) => {
  mkdirSync(dirname(abs(p)), { recursive: true });
  writeFileSync(abs(p), text);
};

const PMS = {
  npm: { add: ["npm", "i"], addDev: ["npm", "i", "-D"], remove: ["npm", "uninstall"], exec: ["npx"], run: "npm run" },
  pnpm: { add: ["pnpm", "add"], addDev: ["pnpm", "add", "-D"], remove: ["pnpm", "remove"], exec: ["pnpm", "exec"], run: "pnpm" },
  yarn: { add: ["yarn", "add"], addDev: ["yarn", "add", "-D"], remove: ["yarn", "remove"], exec: ["yarn"], run: "yarn" },
  bun: { add: ["bun", "add"], addDev: ["bun", "add", "-d"], remove: ["bun", "remove"], exec: ["bunx"], run: "bun run" },
};
const DLX = { npm: ["npx", "--yes"], pnpm: ["pnpm", "dlx"], yarn: ["yarn", "dlx"], bun: ["bunx"] };

// Arquivos do create-next-app que a skill pode substituir se ninguém mexeu neles.
const UNTOUCHED = {
  "src/app/layout.tsx": (t) => t.includes('title: "Create Next App"'),
  "src/app/page.tsx": (t) => t.includes("To get started, edit the") || t.includes("Get started by editing"),
};

// ------------------------------------------------------------------- detecção
function detect() {
  if (!exists("package.json")) die("package.json não encontrado. Rode na raiz do projeto.", 2);
  const pkg = JSON.parse(read("package.json"));
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const fromField = (pkg.packageManager ?? "").split("@")[0];
  const pm = PMS[fromField] ? fromField
    : exists("pnpm-lock.yaml") ? "pnpm"
    : exists("yarn.lock") ? "yarn"
    : exists("bun.lock") || exists("bun.lockb") ? "bun"
    : "npm";
  const templates = walk(FILES).map((f) => relative(FILES, f));
  return {
    pm,
    next: deps.next ?? null,
    hasSrc: exists("src/app"),
    qualityInstalled: Boolean(deps.vitest && deps.husky && pkg.scripts?.typecheck),
    shadcn: exists("components.json"),
    cnPackage: Boolean(deps.cn),
    otherOrm: ["drizzle-orm", "typeorm", "mongoose", "sequelize"].filter((d) => deps[d]),
    otherAuth: ["next-auth", "@clerk/nextjs", "@auth/core", "lucia"].filter((d) => deps[d]),
    existing: templates.filter((t) => exists(t) && read(t) !== readFileSync(join(FILES, t), "utf8")),
  };
}

function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

function guard(d) {
  if (!d.next) die("o package.json não tem next. Rode antes a skill nextjs-quality-setup (que cria o projeto) ou o create-next-app.", 2);
  if (!d.hasSrc) die("esta skill espera o App Router em src/app (padrão do create-next-app com --src-dir).", 2);
}

const sh = (cmd, { quiet = false } = {}) => {
  console.log(`$ ${cmd.join(" ")}`);
  if (opts.dry) return { status: 0, stdout: "", stderr: "" };
  const r = spawnSync(cmd[0], cmd.slice(1), { cwd: ROOT, encoding: "utf8", stdio: quiet ? "pipe" : "inherit" });
  return r;
};
const must = (cmd, opt) => {
  const r = sh(cmd, opt);
  if (r.status !== 0) die(`falhou: ${cmd.join(" ")}\n${r.stderr ?? ""}`);
  return r;
};

// -------------------------------------------------------------------- install
const DEPS = [
  "@tanstack/react-query", "@tanstack/react-table", "zustand", "next-themes", "next-intl", "nuqs",
  "@trpc/server", "@trpc/client", "@trpc/tanstack-react-query", "zod", "server-only", "client-only",
  "better-auth", "@prisma/client@^7", "@prisma/adapter-better-sqlite3@^7",
  "react-hook-form", "@hookform/resolvers", "clsx", "tailwind-merge",
];
const DEV_DEPS = ["prisma@^7", "tsx", "dotenv"];
const SHADCN = ["button", "input", "label", "card", "dropdown-menu", "field", "alert"];

function cmdInstall() {
  const d = detect();
  guard(d);
  if (d.otherOrm.length || d.otherAuth.length)
    die(`o projeto já usa ${[...d.otherOrm, ...d.otherAuth].join(", ")}. Não troque sem o usuário pedir.`, 2);
  const pm = PMS[d.pm];
  must([...pm.add, ...DEPS]);
  must([...pm.addDev, ...DEV_DEPS]);
  if (!d.shadcn) must([...DLX[d.pm], "shadcn@latest", "init", "--defaults", "--yes"]);
  must([...DLX[d.pm], "shadcn@latest", "add", ...SHADCN, "--yes"]);
  if (!opts.dry) fixCn(d);
}

// O shadcn init atual instala o pacote npm `cn` e faz os componentes importarem dele.
function fixCn(d) {
  const files = walk(abs("src")).filter((f) => /\.(ts|tsx)$/.test(f));
  let changed = 0;
  for (const f of files) {
    const t = readFileSync(f, "utf8");
    if (t.includes('from "cn"')) {
      writeFileSync(f, t.replaceAll('from "cn"', 'from "@/lib/utils"'));
      changed++;
    }
  }
  write("src/lib/utils.ts", readFileSync(join(FILES, "src/lib/utils.ts"), "utf8"));
  const pkg = JSON.parse(read("package.json"));
  if (pkg.dependencies?.cn || pkg.devDependencies?.cn) must([...PMS[d.pm].remove, "cn"]);
  console.log(`cn local em src/lib/utils.ts; imports de "cn" trocados em ${changed} arquivo(s)`);
}

// ---------------------------------------------------------------------- files
function wrapNextConfig() {
  const file = ["next.config.ts", "next.config.mjs", "next.config.js"].find(exists);
  if (!file) {
    write("next.config.ts", `import type { NextConfig } from "next";\nimport createNextIntlPlugin from "next-intl/plugin";\n\nconst withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");\n\nconst nextConfig: NextConfig = {};\n\nexport default withNextIntl(nextConfig);\n`);
    return "next.config.ts criado com o plugin do next-intl";
  }
  let t = read(file);
  if (t.includes("createNextIntlPlugin")) return `${file} já usa o next-intl`;
  const m = t.match(/export default (\w+);?\s*$/m);
  if (!m) return null;
  const importLine = 'import createNextIntlPlugin from "next-intl/plugin";\n';
  const lastImport = [...t.matchAll(/^import .*;\n/gm)].at(-1);
  t = lastImport ? t.slice(0, lastImport.index + lastImport[0].length) + importLine + t.slice(lastImport.index + lastImport[0].length) : importLine + t;
  t = t.replace(/(^import createNextIntlPlugin.*\n)/m, `$1\nconst withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");\n`);
  t = t.replace(/export default (\w+);?\s*$/m, "export default withNextIntl($1);\n");
  write(file, t);
  return `${file}: config envolvida com withNextIntl (opções existentes preservadas)`;
}

function apiCompat(text, path) {
  // Versões antigas do @trpc/client não exportam routerType; versões sem o helper de hidratação.
  if (path === "src/trpc/client.tsx" && !hasExport("@trpc/client", "routerType")) {
    return text
      .replace('import { routerType } from "@trpc/client";\n', "")
      .replace("createTRPCContext({\n  router: routerType<AppRouter>(),\n});", "createTRPCContext<AppRouter>();");
  }
  if (path === "src/trpc/server.tsx" && !hasExport("@trpc/tanstack-react-query", "unstable_createHydrateClient")) {
    return text
      .replace("  unstable_createHydrateClient,\n", "")
      .replace('import { noop } from "@tanstack/react-query";', 'import { dehydrate, HydrationBoundary, noop } from "@tanstack/react-query";\nimport type { ReactNode } from "react";')
      .replace(
        "export const HydrateClient = unstable_createHydrateClient(getQueryClient);",
        "export function HydrateClient({ children }: { children: ReactNode }) {\n  return <HydrationBoundary state={dehydrate(getQueryClient())}>{children}</HydrationBoundary>;\n}",
      );
  }
  return text;
}

function hasExport(pkgName, name) {
  const r = spawnSync("node", ["--input-type=module", "-e", `import(${JSON.stringify(pkgName)}).then(m => process.exit(${JSON.stringify(name)} in m ? 0 : 1)).catch(() => process.exit(2))`], { cwd: ROOT });
  return r.status !== 1; // sem o pacote instalado (2), assume a versão atual
}

function cmdFiles() {
  const d = detect();
  guard(d);
  const templates = walk(FILES).map((f) => relative(FILES, f));
  const plan = [];
  const conflicts = [];
  const hasPlaywright = Boolean(JSON.parse(read("package.json")).devDependencies?.["@playwright/test"]);
  for (const rel of templates) {
    if (rel.startsWith("e2e/") && !hasPlaywright) continue;
    let text = apiCompat(readFileSync(join(FILES, rel), "utf8"), rel);
    if (rel === ".env.example") text = text.replace(/\n*$/, "\n");
    // O schema cresce no passo db (models do Better Auth): depois de criado, ele é do projeto.
    if (rel === "prisma/schema.prisma" && exists(rel) && read(rel).includes("generator client")) continue;
    if (!exists(rel)) plan.push({ rel, text });
    else if (read(rel) === text) continue;
    else if (UNTOUCHED[rel]?.(read(rel)) || opts.force) plan.push({ rel, text });
    else conflicts.push(rel);
  }
  // A home protegida mora em (protected)/page.tsx: a page.tsx da raiz conflitaria na rota "/".
  const removePage = exists("src/app/page.tsx") && (UNTOUCHED["src/app/page.tsx"](read("src/app/page.tsx")) || opts.force);
  if (exists("src/app/page.tsx") && !removePage) conflicts.push("src/app/page.tsx (a home passa a ser src/app/(protected)/page.tsx)");

  if (conflicts.length && !opts.force) {
    console.error("Arquivos existentes com conteúdo diferente. Nada foi gravado:");
    for (const c of conflicts) console.error(`  ! ${c}`);
    console.error("Mostre a diferença ao usuário (modelos em templates/files/) e rode de novo com --force se ele aprovar.");
    process.exit(2);
  }

  for (const { rel, text } of plan) {
    write(rel, text);
    console.log(`gravado ${rel}`);
  }
  if (removePage) {
    rmSync(abs("src/app/page.tsx"));
    console.log("removido src/app/page.tsx (página de exemplo do create-next-app)");
  }

  // Tipos gerados de um build anterior apontam para páginas que mudaram (ex.: a page.tsx removida).
  for (const dir of [".next/types", ".next/dev/types"]) if (exists(dir)) rmSync(abs(dir), { recursive: true, force: true });

  const nc = wrapNextConfig();
  console.log(nc ?? "AVISO: não reconheci o next.config; envolva o export default com withNextIntl à mão (ver references/03).");

  // package.json: scripts e postinstall
  const pkgText = read("package.json");
  const pkg = JSON.parse(pkgText);
  pkg.scripts ??= {};
  const scripts = {
    postinstall: "prisma generate",
    "db:generate": "prisma generate",
    "db:migrate": "prisma migrate dev",
    "db:deploy": "prisma migrate deploy",
    "db:reset": "prisma migrate reset",
    "db:seed": "prisma db seed",
    "db:studio": "prisma studio",
  };
  const kept = [];
  for (const [k, v] of Object.entries(scripts)) {
    if (!(k in pkg.scripts)) pkg.scripts[k] = v;
    else if (pkg.scripts[k] !== v) kept.push(k);
  }
  writeFileSync(abs("package.json"), JSON.stringify(pkg, null, pkgText.match(/^(\s+)"/m)?.[1].length ?? 2) + "\n");
  console.log(`scripts db:* e postinstall${kept.length ? ` (mantidos como estavam: ${kept.join(", ")})` : ""}`);

  // .gitignore
  const gi = exists(".gitignore") ? read(".gitignore") : "";
  const lines = gi.split("\n");
  const want = ["/src/generated/prisma", "/prisma/*.db", "/prisma/*.db-journal", "/*.db", "/*.db-journal"];
  if (lines.some((l) => l.trim() === ".env*")) want.push("!.env.example");
  const missing = want.filter((l) => !lines.includes(l));
  if (missing.length) write(".gitignore", `${gi.replace(/\s*$/, "\n")}\n# prisma e banco local\n${missing.join("\n")}\n`);

  // .env com segredo novo (nunca sobrescreve; nunca imprime o segredo)
  if (!exists(".env")) {
    const secret = randomBytes(32).toString("base64url");
    write(".env", read(".env.example").replace("troque-por-um-segredo-com-32-caracteres-ou-mais", secret));
    console.log(".env criado a partir do .env.example, com BETTER_AUTH_SECRET novo");
  } else console.log(".env já existe: não alterado");

  // regras para agentes
  const rules = readFileSync(join(SKILL, "templates", "agent-rules.md"), "utf8");
  const marker = "## Estrutura e dados";
  for (const f of ["CLAUDE.md", "AGENTS.md"]) {
    if (f === "AGENTS.md" && !exists(f)) continue;
    const cur = exists(f) ? read(f) : "";
    if (cur.includes(marker)) continue;
    write(f, `${cur ? cur.replace(/\s*$/, "\n\n") : ""}${rules.replace(/\s*$/, "\n")}`);
    console.log(`regras de estrutura acrescentadas em ${f}`);
  }
  console.log(`\nPróximo: node <skill>/scripts/stack.mjs db`);
}

// ------------------------------------------------------------------------ db
function cmdDb() {
  const d = detect();
  guard(d);
  if (!exists("prisma/schema.prisma") || !exists("src/lib/auth.ts")) die("rode `files` antes do `db`.", 2);
  const exec = PMS[d.pm].exec;
  const schema = read("prisma/schema.prisma");
  if (!/model User\b/.test(schema)) {
    must([...exec, "prisma", "generate"]);
    const tmp = mkdtempSync(join(tmpdir(), "better-auth-"));
    const out = join(tmp, "schema.prisma");
    must([...DLX[d.pm], "@better-auth/cli@latest", "generate", "--config", "src/lib/auth.ts", "--output", out, "--yes"]);
    const generated = readFileSync(out, "utf8");
    const models = generated.slice(generated.search(/^model User\b/m));
    if (!models.startsWith("model User")) die("o CLI do Better Auth não gerou o model User.");
    write("prisma/schema.prisma", `${schema.replace(/\s*$/, "\n")}\n${models.replace(/\s*$/, "\n")}`);
    rmSync(tmp, { recursive: true, force: true });
    console.log("models do Better Auth acrescentados ao schema");
  } else console.log("schema já tem os models do Better Auth");
  must([...exec, "prisma", "validate"]);
  const hasMigrations = exists("prisma/migrations") && readdirSync(abs("prisma/migrations")).some((n) => /^\d/.test(n));
  if (!hasMigrations) must([...exec, "prisma", "migrate", "dev", "--name", "init_auth"]);
  else must([...exec, "prisma", "migrate", "deploy"]);
  must([...exec, "prisma", "generate"]);
  for (const n of [1, 2]) {
    const r = must([...exec, "prisma", "db", "seed"], { quiet: true });
    const lines = (r.stdout || "").split("\n").filter(Boolean);
    console.log(`seed ${n}: ${lines.find((l) => l.startsWith("Seed:")) ?? lines.at(-1) ?? "ok"}`);
  }
  console.log("\nPróximo: node <skill>/scripts/smoke.mjs (depois do build)");
}

const commands = { detect: () => console.log(JSON.stringify(detect(), null, 2)), install: cmdInstall, files: cmdFiles, db: cmdDb };
if (!commands[command]) {
  console.error(readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 10).map((l) => l.replace(/^\/\/ ?/, "")).join("\n"));
  process.exit(command ? 2 : 0);
}
commands[command]();
