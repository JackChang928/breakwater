#!/bin/bash
set -eu
root="$(cd "$(dirname "$0")/.." && pwd)"
dir="${PLAYWRIGHT_BROWSERS_PATH:-$HOME/.cache/ms-playwright}/webkit-2227/minibrowser-wpe"
export WEBKIT_EXEC_PATH="$dir/bin" WEBKIT_INJECTED_BUNDLE_PATH="$dir/lib" WEBKIT_INSPECTOR_RESOURCES_PATH="$dir/share"
export LD_LIBRARY_PATH="$dir/lib:$dir/sys/lib:$root/.local-webkit/lib"
exec "$dir/bin/MiniBrowser" "$@"
