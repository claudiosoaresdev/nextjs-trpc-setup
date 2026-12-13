# Proxy e regras de estrutura

## `src/proxy.ts`

Só redireciona **requisições sem cookie de sessão** para `/sign-in`. Não faça o redirect inverso (quem tem cookie saindo de `/sign-in`): um cookie de sessão expirada entraria em loop com o redirect do layout protegido. A checagem real da sessão fica no layout de `(protected)`.

Modelo: [`templates/files/src/proxy.ts`](../templates/files/src/proxy.ts).

## Telas mínimas de auth

Para o proxy ter para onde mandar, a skill cria a base de auth (sem telas de produto):

| Arquivo | O que faz |
| --- | --- |
| [`src/app/(public)/sign-in/page.tsx`](../templates/files/src/app/(public)/sign-in/page.tsx) | Página de login |
| [`src/app/(public)/sign-in/_components/sign-in-form.tsx`](../templates/files/src/app/(public)/sign-in/_components/sign-in-form.tsx) | Formulário com react-hook-form, zod e `TextField` |
| [`src/app/(public)/_hooks/use-sign-in.ts`](../templates/files/src/app/(public)/_hooks/use-sign-in.ts) | Mutation de login (lança `AuthRequestError`) |
| [`src/app/(protected)/layout.tsx`](../templates/files/src/app/(protected)/layout.tsx) | Checagem real da sessão no servidor |
| [`src/app/(protected)/page.tsx`](../templates/files/src/app/(protected)/page.tsx) | Home: saudação com dados do `me` (tRPC) e botão de sair |
| [`src/app/(protected)/_hooks/use-sign-out.ts`](../templates/files/src/app/(protected)/_hooks/use-sign-out.ts) | Logout com carga completa para `/sign-in` |
| [`e2e/auth.spec.ts`](../templates/files/e2e/auth.spec.ts) | Teste no navegador do fluxo inteiro |

A `page.tsx` da raiz do `create-next-app` é removida: ela e `(protected)/page.tsx` disputariam a rota `/`.

Se o usuário não quiser essas telas, remova também `src/proxy.ts`: sem `/sign-in`, o proxy redirecionaria todas as rotas para uma página inexistente.

## Regras para agentes (`CLAUDE.md` e `AGENTS.md`)

O `stack.mjs files` acrescenta [`templates/agent-rules.md`](../templates/agent-rules.md) ao fim de `CLAUDE.md` (cria se não existir) e de `AGENTS.md` (se existir), preservando os blocos `<!-- BEGIN:nextjs-agent-rules -->` gerados pelo `next dev`. Se a seção `## Estrutura e dados` já estiver lá, não duplica.

Resumo das regras: proxy só para redirect sem sessão; rotas em `(public)` e `(protected)`; componentes e hooks de uma rota em `_components/` e `_hooks/`; componente nunca chama tRPC, `fetch` ou Prisma direto; dados do servidor no TanStack Query, estado de URL no nuqs, estado de UI no Zustand; formulários com react-hook-form + zod; textos pelo next-intl; `protectedProcedure` e `adminProcedure`; tema light por padrão; rodar lint, format, typecheck, test e build antes de declarar pronto.
