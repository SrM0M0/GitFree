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
curl -fsS "$base/assets/gitfree/index.html" | grep 'Panel'
curl -fsS "$base/assets/gitfree/app.js" > "$tmp/app.js"
node --check "$tmp/app.js"
curl -fsS "$base/user/login" > "$tmp/login"
grep -q 'Panel GitFree' "$tmp/login"
password=$(openssl rand -hex 24)
docker compose exec -T --user git forge forgejo admin user create --username tester --email tester@example.org --password "$password" --must-change-password=false --admin
curl -fsS -u "tester:$password" -H 'Content-Type: application/json' -d '{"name":"demo","auto_init":true,"default_branch":"main"}' "$base/api/v1/user/repos" >/dev/null
url="http://tester:$password@127.0.0.1:13080/tester/demo.git"
git clone "$url" "$tmp/work"
echo GitFree TEST > "$tmp/work/README"
git -C "$tmp/work" add README
git -C "$tmp/work" -c user.name=tester -c user.email=tester@example.org commit -m test
git -C "$tmp/work" push "$url" main
curl -fsS -u "tester:$password" "$base/api/v1/repos/tester/demo" | python3 -c 'import json,sys; assert json.load(sys.stdin)["private"]'
curl -fsS -u "tester:$password" "$base/api/v1/licenses/MIT" | python3 -c 'import json,sys; print(sorted(json.load(sys.stdin)))' || true
token=$(curl -fsS -u "tester:$password" -H 'Content-Type: application/json' -d '{"name":"panel","scopes":["read:user","read:repository","read:issue"]}' "$base/api/v1/users/tester/tokens" | python3 -c 'import json,sys; print(json.load(sys.stdin)["sha1"])')
write_token=$(curl -fsS -u "tester:$password" -H "Content-Type: application/json" -d '{"name":"write","scopes":["write:repository"]}' "$base/api/v1/users/tester/tokens" | python3 -c 'import json,sys; print(json.load(sys.stdin)["sha1"])')
source ./test_agents.sh
GF_WRITE="$write_token" GF_TEST_PASSWORD="$password" GF_TEST_TOKEN="$token" python3 test_session.py
bash gitfree backup
docker compose down -v
bash gitfree restore "$(ls -t backups/*.tar.gz | head -1)"
git clone -b main "$url" "$tmp/copy"
cmp "$tmp/work/README" "$tmp/copy/README"
test ! -e "$tmp/copy/mapa.txt" && test ! -e "$tmp/copy/interfaz.txt"
