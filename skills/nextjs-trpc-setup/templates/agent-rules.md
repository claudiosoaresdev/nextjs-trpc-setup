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
