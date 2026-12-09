#!/bin/zsh
cd "$(dirname "$0")" || exit 1

# Finder does not inherit the PATH from an interactive terminal.
export PATH="/opt/homebrew/bin:/usr/local/bin:$HOME/Library/pnpm:$HOME/.local/share/pnpm:$HOME/.local/bin:$HOME/.volta/bin:$PATH"
arcade_runtime="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies"
arcade_node="$(command -v node)"
arcade_pnpm="$(command -v pnpm)"
# Keep the bundled package manager paired with its standalone Node runtime.
if [[ -z "$arcade_node" || -z "$arcade_pnpm" ||
      "$arcade_node" == */ChatGPT.app/Contents/Resources/node ||
      "$arcade_pnpm" == "$arcade_runtime/bin/fallback/pnpm" ]]; then
  if [[ -x "$arcade_runtime/node/bin/node" && -x "$arcade_runtime/bin/fallback/pnpm" ]]; then
    export PATH="$arcade_runtime/node/bin:$arcade_runtime/bin/fallback:$PATH"
  fi
fi
if ! command -v node >/dev/null 2>&1 || ! command -v pnpm >/dev/null 2>&1; then
  echo "Не найдены Node.js и pnpm. См. README.md, раздел Запуск из исходников."
  read "?Нажмите Enter для выхода."
  exit 1
fi
if [[ "${1:-}" == "--check" ]]; then
  node --version
  pnpm --version
  exit $?
fi
printf 'Проект: %s\n' "$PWD"
if [[ ! -d node_modules ]]; then
  echo "Устанавливаю зависимости. При первом запуске нужен интернет."
  pnpm install --frozen-lockfile || { read "?Не удалось установить зависимости. Нажмите Enter."; exit 1; }
fi
exec pnpm dev
