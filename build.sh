#!/usr/bin/env bash
# Builds the .alfredworkflow file from the src/ directory.
# Usage: ./build.sh
# Output: dist/OpenTodo.alfredworkflow

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
SRC_DIR="$SCRIPT_DIR/src"
DIST_DIR="$SCRIPT_DIR/dist"
OUTPUT="$DIST_DIR/OpenTodo.alfredworkflow"

# Regenerate info.plist from the generator.
node "$SRC_DIR/generate-plist.js" > "$SRC_DIR/info.plist"

# Clean & create dist.
rm -rf "$DIST_DIR"
mkdir -p "$DIST_DIR"

# Copy the workflow files into a temporary directory, then zip.
TMPDIR=$(mktemp -d)
trap 'rm -rf "$TMPDIR"' EXIT

cp -R "$SRC_DIR"/info.plist "$TMPDIR/"
cp "$SRC_DIR"/icon*.png "$TMPDIR/"
mkdir -p "$TMPDIR/scripts"
cp "$SRC_DIR"/scripts/*.js "$TMPDIR/scripts/"

# Create the .alfredworkflow (which is just a zip).
(cd "$TMPDIR" && zip -r -q "$OUTPUT" .)

echo "✅ Built: $OUTPUT"
echo "   Doppelklick zum Installieren in Alfred."
