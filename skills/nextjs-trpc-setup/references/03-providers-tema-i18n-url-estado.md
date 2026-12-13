# Providers, tema, i18n, estado na URL e estado de UI

## `src/components/providers.tsx`

Junta next-themes, TanStack Query, tRPC e o adapter do nuqs. O tema padrão é **light**; o usuário ainda pode escolher `dark` ou `system` num seletor.

```tsx
"use client";

import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import { ThemeProvider } from "next-themes";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { useState, type ReactNode } from "react";
import { TRPCProvider } from "@/trpc/client";
import type { AppRouter } from "@/trpc/routers/_app";
import { makeQueryClient } from "@/trpc/query-client";

let browserQueryClient: QueryClient | undefined;

function getQueryClient() {
  if (typeof window === "undefined") {
    return makeQueryClient();
  }
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}

export function Providers({ children }: { children: ReactNode }) {
  const queryClient = getQueryClient();
  const [trpcClient] = useState(() =>
    createTRPCClient<AppRouter>({
      links: [httpBatchLink({ url: "/api/trpc" })],
    }),
  );

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem
      disableTransitionOnChange
    >
      <NuqsAdapter>
        <QueryClientProvider client={queryClient}>
          <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
            {children}
          </TRPCProvider>
        </QueryClientProvider>
      </NuqsAdapter>
    </ThemeProvider>
  );
}
```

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

```ts
export const locales = ["pt-BR", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "pt-BR";

export function isLocale(value: string | undefined): value is Locale {
  return locales.some((locale) => locale === value);
}
```

### `src/i18n/request.ts`

```ts
import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { defaultLocale, isLocale } from "@/i18n/config";

export default getRequestConfig(async () => {
  const store = await cookies();
  const cookieLocale = store.get("locale")?.value;
  const locale = isLocale(cookieLocale) ? cookieLocale : defaultLocale;

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});
```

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

```tsx
import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { Providers } from "@/components/providers";
import { cn } from "@/lib/utils";
import "./globals.css";

// Locale vem do cookie (request-bound), que não pode ficar atrás de <Suspense> no <html>.
export const instant = false;

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "Nome do projeto",
  description: "Descrição do projeto",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={cn("font-sans", geist.variable)}
    >
      <body>
        <NextIntlClientProvider messages={messages}>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
```

`suppressHydrationWarning` é exigido pelo next-themes (ele muda a classe do `<html>` antes da hidratação). Com `cacheComponents` e sem `instant = false`, o build falha com "uncached or runtime data during prerendering".

## Zustand — `src/stores/ui-store.ts`

```ts
import { create } from "zustand";

type UiState = {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
};

// Estado de UI do cliente. Dados do servidor ficam no TanStack Query, nunca aqui.
export const useUiStore = create<UiState>()((set) => ({
  sidebarOpen: true,
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
}));
```

## `src/lib/utils.ts`

```ts
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

## TanStack Table

Instalada para tabelas de dados. A v9 tem API nova: confirme na documentação antes de escrever a primeira tabela. Os dados vêm do TanStack Query (via tRPC); paginação, busca e ordenação ficam na URL com nuqs.
