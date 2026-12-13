#!/usr/bin/env node
// Smoke test da stack: sobe o build de produção numa porta livre, testa auth, tRPC, proxy e páginas,
// e derruba só o processo que ele mesmo iniciou.
// Uso (na raiz, depois do build): node smoke.mjs [--email x] [--password y]
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";

const ROOT = process.cwd();
const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const EMAIL = arg("email", "superadmin@example.com");
const PASSWORD = arg("password", "Teste123@");
const NEXT = join(ROOT, "node_modules", ".bin", "next");

if (!existsSync(join(ROOT, ".next", "BUILD_ID"))) {
  console.error("smoke: sem build. Rode o build do projeto antes (ex.: npm run build).");
  process.exit(2);
}

const port = await new Promise((resolve) => {
  const s = createServer();
  s.listen(0, () => {
    const { port } = s.address();
    s.close(() => resolve(port));
  });
});
const BASE = `http://localhost:${port}`;
const server = spawn(NEXT, ["start", "-p", String(port)], {
  cwd: ROOT,
  detached: true,
  stdio: ["ignore", "pipe", "pipe"],
  env: { ...process.env, BETTER_AUTH_URL: BASE, PORT: String(port) },
});
let logs = "";
server.stdout.on("data", (b) => (logs += b));
server.stderr.on("data", (b) => (logs += b));
const stop = () => {
  try {
    process.kill(-server.pid, "SIGTERM");
  } catch {}
};
process.on("exit", stop);

async function waitReady() {
  for (let i = 0; i < 120; i++) {
    try {
      const r = await fetch(`${BASE}/api/trpc/health`);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`o servidor não respondeu em 60 s.\n${logs.slice(-2000)}`);
}

const results = [];
async function check(label, fn) {
  try {
    const detail = await fn();
    results.push({ label, ok: true, detail: detail ?? "" });
  } catch (error) {
    results.push({ label, ok: false, detail: error.message });
  }
}
const expect = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
const json = { "Content-Type": "application/json", Origin: BASE };

try {
  await waitReady();
  let cookie = "";

  await check("GET /api/trpc/health", async () => {
    const body = await (await fetch(`${BASE}/api/trpc/health`)).json();
    expect(body?.result?.data?.status === "ok", JSON.stringify(body));
  });
  await check("me sem sessão → 401", async () => {
    const r = await fetch(`${BASE}/api/trpc/me`);
    expect(r.status === 401, `status ${r.status}`);
  });
  await check("/ sem sessão → redirect para /sign-in", async () => {
    const r = await fetch(`${BASE}/`, { redirect: "manual" });
    const loc = r.headers.get("location") ?? "";
    expect([302, 307, 308].includes(r.status) && loc.endsWith("/sign-in"), `status ${r.status}, location "${loc}"`);
  });
  await check("/sign-in renderiza o formulário", async () => {
    const r = await fetch(`${BASE}/sign-in`);
    const html = await r.text();
    expect(r.status === 200, `status ${r.status}`);
    expect(/<form/.test(html) && /type="email"/.test(html) && /type="password"/.test(html), "formulário sem campos de e-mail e senha");
    expect(/<html[^>]*lang="pt-BR"/.test(html), "html sem lang=pt-BR");
  });
  await check("login do superadmin", async () => {
    const r = await fetch(`${BASE}/api/auth/sign-in/email`, { method: "POST", headers: json, body: JSON.stringify({ email: EMAIL, password: PASSWORD }) });
    expect(r.status === 200, `status ${r.status}: ${(await r.text()).slice(0, 200)}`);
    cookie = (r.headers.getSetCookie?.() ?? []).map((c) => c.split(";")[0]).join("; ");
    expect(cookie.includes("session_token"), "sem cookie de sessão");
  });
  await check("me com sessão → role superadmin", async () => {
    const body = await (await fetch(`${BASE}/api/trpc/me`, { headers: { cookie } })).json();
    expect(body?.result?.data?.role === "superadmin", JSON.stringify(body).slice(0, 200));
    return body.result.data.email;
  });
  await check("adminPing (adminProcedure)", async () => {
    const input = encodeURIComponent(JSON.stringify({ text: "smoke" }));
    const body = await (await fetch(`${BASE}/api/trpc/adminPing?input=${input}`, { headers: { cookie } })).json();
    expect(/smoke/.test(body?.result?.data?.greeting ?? ""), JSON.stringify(body).slice(0, 200));
  });
  await check("/ com sessão → 200", async () => {
    const r = await fetch(`${BASE}/`, { headers: { cookie }, redirect: "manual" });
    expect(r.status === 200, `status ${r.status}`);
  });
  await check("senha errada → INVALID_EMAIL_OR_PASSWORD", async () => {
    const r = await fetch(`${BASE}/api/auth/sign-in/email`, { method: "POST", headers: json, body: JSON.stringify({ email: EMAIL, password: "senha-errada" }) });
    const body = await r.json();
    expect(body?.code === "INVALID_EMAIL_OR_PASSWORD", JSON.stringify(body));
  });
  await check("logout encerra a sessão", async () => {
    const r = await fetch(`${BASE}/api/auth/sign-out`, { method: "POST", headers: { ...json, cookie }, body: "{}" });
    expect(r.status === 200, `status ${r.status}`);
    const me = await fetch(`${BASE}/api/trpc/me`, { headers: { cookie } });
    expect(me.status === 401, `me depois do logout: ${me.status}`);
  });
} catch (error) {
  results.push({ label: "servidor", ok: false, detail: error.message });
} finally {
  stop();
}

for (const r of results) console.log(`${r.ok ? "OK  " : "FAIL"} ${r.label}${r.detail ? ` — ${r.detail}` : ""}`);
const failed = results.filter((r) => !r.ok).length;
console.log(failed ? `\n${failed} verificação(ões) falharam.` : `\nTudo certo (porta ${port}).`);
process.exit(failed ? 1 : 0);
