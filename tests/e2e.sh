#!/usr/bin/env bash
# Ponta a ponta: create-next-app → nextjs-quality-setup → nextjs-trpc-setup → verify (com e2e) → smoke.
# Precisa de rede. Uso: bash tests/e2e.sh [pasta-de-trabalho] [pasta-da-skill-de-qualidade]
set -euo pipefail

here=$(cd "$(dirname "$0")/.." && pwd)
work="${1:-$(mktemp -d)}"
quality_dir="${2:-}"
ST() { node "$here/skills/nextjs-trpc-setup/scripts/stack.mjs" "$@"; }
SMOKE="$here/skills/nextjs-trpc-setup/scripts/smoke.mjs"

mkdir -p "$work" && cd "$work"
if [ -z "$quality_dir" ]; then
  git clone -q --depth 1 https://github.com/claudiosoaresdev/nextjs-quality-setup.git quality-skill
  quality_dir="$work/quality-skill"
fi
QS() { node "$quality_dir/skills/nextjs-quality-setup/scripts/quality.mjs" "$@"; }

npx --yes create-next-app@latest app --ts --eslint --tailwind --app --src-dir --import-alias "@/*" --use-npm --yes >/dev/null
cd app
# no CI, sem identidade git, o create-next-app pode não criar o repositório
[ -d .git ] || { git init -q && git add -A && git -c user.name=ci -c user.email=ci@example.com commit -qm "Initial commit from Create Next App"; }

echo "::group::nextjs-quality-setup"
QS install
npx playwright install --with-deps chromium >/dev/null 2>&1 || npx playwright install chromium
QS files
echo "::endgroup::"

echo "::group::nextjs-trpc-setup"
ST detect
ST install
ST files
ST db
echo "::endgroup::"

npm run format >/dev/null
# idempotência: depois do format, rodar files de novo não muda nada
before=$(git status --porcelain | sort; git diff | shasum)
ST files >/dev/null
after=$(git status --porcelain | sort; git diff | shasum)
[ "$before" = "$after" ] || { echo "stack files não é idempotente" >&2; exit 1; }

QS verify --e2e
node "$SMOKE"
echo "e2e ok"
