# Solo en la instancia temporal de test.sh
repo="$base/api/v1/repos/tester/demo"
for agent in mapa interfaz; do
  docker compose exec -T --user git forge forgejo admin user create --username "$agent" --email "$agent@example.org" --password "$password" --must-change-password=false
  curl -fsS -u "tester:$password" -X PUT -H 'Content-Type: application/json' -d '{"permission":"read"}' "$repo/collaborators/$agent" >/dev/null
  curl -fsS -u "$agent:$password" -H 'Content-Type: application/json' -d '{}' "$repo/forks" | python3 -c 'import json,sys; f=json.load(sys.stdin); assert f["private"] and f["fork"]; print(f["full_name"])'
  curl -fsS -u "$agent:$password" -X PUT -H 'Content-Type: application/json' -d '{"permission":"read"}' "$base/api/v1/repos/$agent/demo/collaborators/tester" >/dev/null
  git clone "http://$agent:$password@127.0.0.1:13080/$agent/demo.git" "$tmp/$agent"
  git -C "$tmp/$agent" switch -c "tarea-$agent"
  echo "$agent" > "$tmp/$agent/$agent.txt"
  git -C "$tmp/$agent" add "$agent.txt"
  git -C "$tmp/$agent" -c user.name="$agent" -c user.email="$agent@example.org" commit -m "$agent"
  git -C "$tmp/$agent" push origin "tarea-$agent"
done
curl -fsS -u "mapa:$password" -H 'Content-Type: application/json' -d '{"title":"Cambios del mapa","base":"main","head":"mapa:tarea-mapa"}' "$repo/pulls" >/dev/null
