# Changelog

Todas as mudanças relevantes deste projeto são registradas aqui.

O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o projeto usa [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [Unreleased]

## [1.1.0] - 2026-12-13

### Added

- `e2e/auth.spec.ts` (Playwright): redirect, validação traduzida, erro de senha, login pela tela, home e logout. Testes unitários e ponta a ponta no CI.
- `scripts/stack.mjs` (`detect`, `install`, `files`, `db`) e `scripts/smoke.mjs` (10 checagens no build). Código em `templates/files/`; as referências explicam e apontam para os modelos.
- Telas mínimas de auth: `/sign-in` com o formulário, home protegida com dados do `me` pelo tRPC e logout. O proxy deixa de redirecionar para uma página inexistente.

### Fixed

- Templates no estilo do Prettier e `schema.prisma` tratado como do projeto depois do `db`: rodar `files` de novo não acusa conflito.

## [1.0.1] - 2026-12-13

### Fixed

- Passo para trocar o pacote npm `cn`, que o `shadcn init` atual instala, pelo `cn` local com `clsx` e `tailwind-merge`, incluindo os imports dos componentes.
- `next.config.ts` de exemplo preserva as opções que o `create-next-app` gera (`partialPrefetching` e a regra do Turbopack para CSS).
- Comentário `eslint-disable-next-line` no hook de sign-in, que deixava um aviso de lint em `window.location.assign`.

## [1.0.0] - 2026-12-13

### Added

- Skill separada da antiga `claudiosoaresdev-nextjs-trpc-setup` (uso pessoal), que juntava qualidade e stack de app.
- tRPC v11 com `@trpc/tanstack-react-query`, procedures pública, protegida e de admin.
- Better Auth com e-mail e senha, plugin admin e roles `superadmin`, `admin` e `user`.
- Prisma 7 com SQLite por padrão e seed idempotente de superadmin.
- next-themes com tema light por padrão, next-intl com locale por cookie e nuqs para estado na URL.
- Formulários com react-hook-form, `@hookform/resolvers`, zod e o `Field` do shadcn/ui.
- Regras de estrutura de pastas e de chamadas de dados para `CLAUDE.md` e `AGENTS.md`.
- Manifests de plugin e marketplace do Claude Code (`.claude-plugin/`).
- README com instalação no Claude Code, Codex, Antigravity e claude.ai.
- Validação automática da skill no GitHub Actions.

[Unreleased]: https://github.com/claudiosoaresdev/nextjs-trpc-setup/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/claudiosoaresdev/nextjs-trpc-setup/compare/v1.0.1...v1.1.0
[1.0.1]: https://github.com/claudiosoaresdev/nextjs-trpc-setup/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/claudiosoaresdev/nextjs-trpc-setup/releases/tag/v1.0.0
