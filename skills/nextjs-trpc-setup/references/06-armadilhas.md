# Armadilhas conhecidas

## Instalação

- **`npx shadcn init`** (versões atuais) instala o pacote npm `cn` e faz `src/lib/utils.ts` e os componentes importarem dele. Troque pelo `cn` local logo depois do `add` (ver Passo 3 do `SKILL.md`).
- **`npx shadcn add --all --overwrite`** sobrescreve `src/lib/utils.ts` (passa a re-exportar um `cn` de pacote externo) e pode trazer o pacote npm `cn`. Depois de rodar, restaure `src/lib/utils.ts` e troque os imports `from "cn"` por `from "@/lib/utils"`.
- **`--all` traz componentes de chat e IA** (`bubble`, `message`, `trace`, `code-block`, `questionnaire`, `attachment`) e a dependência `shiki`. Só instale se for usar.
- **TanStack Table v9** tem API nova (`useLegacyTable` / `FlexRender`). Confirme na documentação; na dúvida, fixe a v8.

## Fluxo da skill

- **`files` depois de um build:** os tipos em `.next/types` apontam para a `page.tsx` removida e o `typecheck` falha com "Cannot find module '../../src/app/page.js'". O `files` já apaga `.next/types`; se aparecer, apague e rode o build de novo.
- **Templates fora do estilo do Prettier** fariam o `files` acusar conflito depois do `npm run format`. Os templates já estão formatados com a mesma config da `nextjs-quality-setup`; se você mudar a config do Prettier do projeto, espere esse aviso.
- **Logout pela API** (`POST /api/auth/sign-out`) com `Content-Type: application/json` precisa de corpo (`{}`), senão o Better Auth responde 400.

## Prisma

- `prisma generate` precisa rodar antes do CLI do Better Auth e depois de qualquer mudança no schema. Se `prisma.user` vier `undefined` no seed, o client está sem os models: gere de novo.
- Prisma 7 + SQLite: o adapter usa `DATABASE_URL` relativo à raiz (`file:./dev.db`). Use o mesmo caminho na CLI e no runtime.
- Adapter better-sqlite3 tem uma conexão só: transações interativas serializam com `maxWait` padrão de 2 s. Passe `maxWait` maior nas que podem esperar uma transação longa.

## Better Auth

- Login devolve 403 "Invalid origin" se o header `Origin` não bater com `BETTER_AUTH_URL`.
- O seed precisa usar `hashPassword` de `better-auth/crypto`. Hash manual não faz login funcionar.
- O client não lança: devolve `{ data, error }`. Sem checar `error`, um login falho parece sucesso.
- Rate limit em produção (3 logins a cada 10 s): testes E2E que logam muitas vezes precisam de retry ou de um login compartilhado.
- Testes E2E com servidor próprio (outra porta e outro banco): deixe o client do Better Auth sem `baseURL` fixo para funcionar em qualquer porta.

## Next.js 16

- `cacheComponents` + cookies no layout exige `export const instant = false` no layout raiz.
- Páginas com `cacheComponents`: evite `getTranslations` em `page.tsx` (lê o cookie). Use client components com `useTranslations` ou exporte `instant = false` no segmento.
- Proxy + layout protegido: nunca redirecione no proxy quem tem cookie para fora de `/sign-in` (cookie de sessão expirada vira loop).
- Depois de sign-in, sign-up e sign-out use carga completa (`window.location.assign`), não `router.replace`: um `<Link href="/">` faz prefetch de `/` sem sessão e o router pode reaproveitar esse prefetch redirecionado.

## nuqs e next-themes

- `NuqsAdapter` precisa envolver tudo que usa `useQueryState`; sem ele, os hooks lançam o erro `NUQS-404`.
- next-themes sem `suppressHydrationWarning` no `<html>` gera aviso de hidratação.
- Não guarde em Zustand o que já está na URL (nuqs) ou no cache do TanStack Query.

## UI e acessibilidade

- Shadcn `base-nova` não tem `Form`: use `Field` com `Controller`.
- Tailwind v4: elemento com `outline-none` precisa de `focus-visible:outline-solid`, senão `focus-visible:outline-*` nunca aparece.
- Menus base-ui: `DropdownMenuLabel` fica dentro de `DropdownMenuGroup`; `DropdownMenuRadioItem` precisa de `closeOnClick`; use `menuitemradio` para escolha única (ex.: seletor de idioma ou de tema).
- Nome acessível deve conter o texto visível (WCAG 2.5.3): prefira `<span className="sr-only">Rótulo: </span>{visível}` a `aria-label` em gatilhos que mostram texto.
- O hook de sign-in usa `window.location.assign`, que dispara o aviso `@next/next/no-location-assign-relative-destination`. A carga completa é intencional: mantenha o `eslint-disable-next-line` com o motivo.
- Arquivos gerados pelo shadcn podem disparar `react-hooks/set-state-in-effect`. Corrija com `useSyncExternalStore` ou, em código upstream, com `eslint-disable-next-line` e motivo.

## Node

- O `fetch` global do Node 24 embute o undici 7: passar um `Agent` do undici 8 (npm) falha com "invalid onRequestStart method". Importe `fetch` e `Agent` do mesmo pacote `undici`.
