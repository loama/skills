#!/bin/sh
# Clone gokayfem/imprint-glsl at the tested commit and build its Python 3.12 venv.
# Usage: setup.sh [DIR]   (default ~/.cache/imprint-glsl). Prints the directory.
set -eu
DIR=${1:-${IMPRINT_HOME:-$HOME/.cache/imprint-glsl}}
COMMIT=4d7ddd14f5de55e08efa7b182e1498d461faee08
if [ ! -d "$DIR/.git" ]; then
  git clone -q https://github.com/gokayfem/imprint-glsl "$DIR"
fi
git -C "$DIR" fetch -q origin "$COMMIT" 2>/dev/null || true
git -C "$DIR" checkout -q "$COMMIT"
if [ ! -x "$DIR/.venv/bin/python" ]; then
  if command -v uv >/dev/null 2>&1; then
    uv venv -q -p 3.12 "$DIR/.venv"
    uv pip install -q -p "$DIR/.venv/bin/python" -r "$DIR/requirements.txt"
  else
    python3.12 -m venv "$DIR/.venv"
    "$DIR/.venv/bin/python" -m pip install -q -r "$DIR/requirements.txt"
  fi
fi
command -v ffmpeg >/dev/null || echo "warning: ffmpeg with libx264 is required" >&2
echo "$DIR"
