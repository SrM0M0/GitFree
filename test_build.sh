#!/usr/bin/env bash
set -euo pipefail
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/go" "$tmp/node"
printf 'module example.org/test\ngo 1.20\n' >"$tmp/go/go.mod"
printf 'package main\nimport "fmt"\nfunc main(){fmt.Println("GitFree")}\n' >"$tmp/go/main.go"
echo '{"name":"demo","version":"1.0.0","scripts":{"build":"mkdir dist && echo GitFree > dist/index.html"}}' >"$tmp/node/package.json"
(cd "$tmp/node" && npm install --offline --package-lock-only)
python3 build.py "$tmp/node" --trusted --output "$tmp/artifacts"
python3 build.py "$tmp/go" --trusted --output "$tmp/artifacts"
cd "$tmp/artifacts"
sha256sum -c *.sha256
unzip -p node-*.zip index.html | grep -x GitFree
unzip -p go-*.zip app > "$tmp/app"
chmod +x "$tmp/app"
"$tmp/app" | grep -x GitFree
