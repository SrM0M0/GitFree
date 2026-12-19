#!/usr/bin/env bash
# Solo en un runner desechable y aislado
set -euo pipefail
cd "$(dirname "$0")"
export GF_HOST=127.0.0.1 GF_BIND=127.0.0.1 GF_WEB=13080 GF_SSH=12222
tmp=$(mktemp -d)
export COMPOSE_PROJECT_NAME="gf-test-$(openssl rand -hex 6)"
trap 'docker compose down -v; rm -rf "$tmp"' EXIT
docker compose config -q
bash gitfree up
base=http://127.0.0.1:13080
password=$(openssl rand -hex 24)
docker compose exec -T --user git forge forgejo admin user create --username tester --email tester@example.org --password "$password" --must-change-password=false --admin
curl -fsS -u "tester:$password" -H 'Content-Type: application/json' -d '{"name":"demo","private":true}' "$base/api/v1/user/repos" >/dev/null
url="http://tester:$password@127.0.0.1:13080/tester/demo.git"
git init -b main "$tmp/work"
echo GitFree > "$tmp/work/README"
git -C "$tmp/work" add README
git -C "$tmp/work" -c user.name=tester -c user.email=tester@example.org commit -m test
git -C "$tmp/work" push "$url" main
bash gitfree backup
docker compose down -v
bash gitfree restore "$(ls -t backups/*.tar.gz | head -1)"
git clone -b main "$url" "$tmp/copy"
cmp "$tmp/work/README" "$tmp/copy/README"
