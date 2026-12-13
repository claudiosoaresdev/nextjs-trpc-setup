# Providers, tema, i18n, estado na URL e estado de UI

## `src/components/providers.tsx`

Junta next-themes, TanStack Query, tRPC e o adapter do nuqs. O tema padrão é **light**; o usuário ainda pode escolher `dark` ou `system` num seletor.

Modelo: [`templates/files/src/components/providers.tsx`](../templates/files/src/components/providers.tsx).

Para travar o app em light sem opção de sistema, use `enableSystem={false}`. Se o usuário pedir outro padrão, troque só o `defaultTheme`.

## nuqs — estado na URL

Use para filtros, busca, paginação, abas e ordenação: tudo que deve sobreviver ao refresh e poder ser compartilhado por link. Exemplo de hook de rota em `_hooks/`:

```tsx
"use client";

import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";

export function useListFilters() {
  return useQueryStates({
    q: parseAsString.withDefault(""),
    page: parseAsInteger.withDefault(1),
  });
}
```

Regras: o estado da URL vira input das queries do tRPC (`trpc.items.list.queryOptions({ q, page })`); não duplique o mesmo valor no Zustand. Para ler os parâmetros num Server Component, use `createSearchParamsCache` do `nuqs/server`.

## next-intl (locale por cookie, sem prefixo na URL)

### `src/i18n/config.ts`

Modelo: [`templates/files/src/i18n/config.ts`](../templates/files/src/i18n/config.ts).

### `src/i18n/request.ts`

Modelo: [`templates/files/src/i18n/request.ts`](../templates/files/src/i18n/request.ts).

Crie `src/messages/pt-BR.json` e `src/messages/en.json` com o mesmo conjunto de chaves, por exemplo: `common.appName`, `common.theme`, `common.language`, `common.light`, `common.dark`, `common.system`, `common.loading`, `auth.signIn`, `auth.signOut`, `auth.fields.email`, `auth.fields.password`, `auth.errors.*` e `validation.*` (ver `04-formularios.md`).

Para trocar o idioma, grave o cookie `locale` (server action ou `document.cookie`) e recarregue a página.

## `next.config.ts`

```ts
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  // opções que o create-next-app atual já gera: mantenha
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
```

A única mudança é envolver o objeto com `withNextIntl`. Preserve todas as opções que o projeto já tinha, mesmo que sejam diferentes das acima. Se o projeto não usa `cacheComponents`, não ligue a flag e remova o `instant` do layout.

## `src/app/layout.tsx`

Modelo: [`templates/files/src/app/layout.tsx`](../templates/files/src/app/layout.tsx).

`suppressHydrationWarning` é exigido pelo next-themes (ele muda a classe do `<html>` antes da hidratação). Com `cacheComponents` e sem `instant = false`, o build falha com "uncached or runtime data during prerendering".

## Zustand — `src/stores/ui-store.ts`

Modelo: [`templates/files/src/stores/ui-store.ts`](../templates/files/src/stores/ui-store.ts).

## `src/lib/utils.ts`

Modelo: [`templates/files/src/lib/utils.ts`](../templates/files/src/lib/utils.ts).

## TanStack Table

Instalada para tabelas de dados. A v9 tem API nova: confirme na documentação antes de escrever a primeira tabela. Os dados vêm do TanStack Query (via tRPC); paginação, busca e ordenação ficam na URL com nuqs.
