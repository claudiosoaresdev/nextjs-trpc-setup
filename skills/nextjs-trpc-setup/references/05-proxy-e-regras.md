# Proxy e regras de estrutura

## `src/proxy.ts`

Só redireciona **requisições sem cookie de sessão** para `/sign-in`. Não faça o redirect inverso (quem tem cookie saindo de `/sign-in`): um cookie de sessão expirada entraria em loop com o redirect do layout protegido. A checagem real da sessão fica no layout de `(protected)`.

```ts
import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_PATHS = ["/sign-in", "/sign-up"];

// Redirect otimista: só olha se o cookie de sessão existe.
// A verificação real da sessão fica no layout de (protected).
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );

  if (!isPublic && !getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api(?:/|$)|_next/static|_next/image|favicon\\.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|woff2?|txt|xml|webmanifest)$).*)",
  ],
};
```

Se o projeto ainda não tem páginas de `/sign-in`, crie o proxy mesmo assim, mas avise que todas as rotas passam a exigir login. Se o usuário preferir, deixe o proxy para quando as telas existirem.

## Layout protegido (modelo)

`src/app/(protected)/layout.tsx`:

```tsx
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export default async function ProtectedLayout({
  children,
}: LayoutProps<"/">) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");
  return children;
}
```

Ajuste o tipo `LayoutProps` à rota real do grupo, se o typecheck reclamar.

## Regras para agentes (`CLAUDE.md` e `AGENTS.md`)

Crie `CLAUDE.md` (se não existir) com a seção abaixo e acrescente a mesma seção ao fim de `AGENTS.md`, preservando os blocos `<!-- BEGIN:nextjs-agent-rules -->` gerados pelo `next dev`. Se `CLAUDE.md` já existir, acrescente a seção sem apagar o que há.

```markdown
## Estrutura e dados

- **Proxy:** `src/proxy.ts` só quando necessário (redirect de rota protegida sem sessão, redirects ou rewrites globais, headers). Nunca `middleware.ts`. Sem lógica de negócio nem banco no proxy. Só redireciona para `/sign-in` quem não tem cookie de sessão; nunca tira de `/sign-in` quem tem cookie. A checagem definitiva fica no servidor (`auth.api.getSession` no layout de `(protected)` ou na procedure).
- **Rotas:** `src/app/(public)/` sem auth; `src/app/(protected)/` com auth (o layout verifica a sessão). `src/app/layout.tsx` fica fora dos grupos. APIs em `src/app/api/`.
- **Componentes:** reutilizáveis em `src/components/` (shadcn em `src/components/ui/`). Componentes de uma rota só ficam em `_components/` dentro da pasta da rota. Pastas com `_` não viram rota. Ao promover para global, mova para `src/components/`.
- **Dados:** componente nunca chama tRPC, `fetch` ou Prisma direto. Leitura com `useQuery(trpc.x.queryOptions(input))`; escrita com `useMutation(trpc.x.mutationOptions())`, invalidando queries no `onSuccess`. Hooks globais em `src/hooks/`; hooks de uma rota em `_hooks/` dentro da pasta da rota.
- **Estado:** dados do servidor só no TanStack Query. Estado que deve ir para a URL (filtros, busca, paginação, abas) com nuqs. Zustand só para estado de UI do cliente.
- **Formulários:** react-hook-form + zod com `Field` e `Controller`; schemas em `src/lib/validation/`, mensagens como chaves do next-intl.
- **Textos:** sempre via next-intl, com as mesmas chaves em todos os idiomas.
- **Auth nas procedures:** `protectedProcedure` para usuário logado, `adminProcedure` para `admin` e `superadmin`.
- **Tema:** next-themes com padrão `light`.
- **Antes de declarar pronto:** `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test` e `npm run build`.
```
