#!/usr/bin/env bash
set -Eeuo pipefail

target=${1:?Expected the full GitHub commit SHA}
[[ "$target" =~ ^[0-9a-f]{40}$ ]]

live=/var/www/skincare
cd "$live"
exec 9>/var/lock/orinoca-deploy.lock
flock -w 120 9

git fetch --no-tags origin main
if [[ "$(git rev-parse origin/main)" != "$target" ]]; then
  echo "Skipping $target because main has advanced."
  exit 0
fi

previous=$(git rev-parse HEAD)
git diff --quiet HEAD
git merge-base --is-ancestor "$previous" "$target"
test -s .next/BUILD_ID
test -d node_modules

release=$(mktemp -d /var/www/backups/orinoca-release.XXXXXXXX)
candidate="$release/candidate"
smoke_pid=
switching=false
rollback() {
  local path
  for path in .next node_modules; do
    if [[ -d "$release/$path" ]]; then
      if [[ -e "$path" ]]; then
        mv "$path" "$release/failed-$path" || return 1
      fi
      mv "$release/$path" "$path" || return 1
    fi
  done
  git reset --keep "$previous" && pm2 restart orinoca-natural
}

cleanup() {
  status=$?
  trap - EXIT
  set +e
  if [[ -n "$smoke_pid" ]]; then
    kill "$smoke_pid" 2>/dev/null
    wait "$smoke_pid" 2>/dev/null
  fi
  cd "$live"
  if (( status != 0 )) && "$switching"; then
    echo "Deployment failed. Restoring $previous." >&2
    if ! rollback; then
      echo "Rollback failed. Recovery files are in $release." >&2
      exit "$status"
    fi
  fi
  if [[ -d "$candidate" ]]; then
    git worktree remove --force "$candidate" || exit "$status"
  fi
  rm -rf -- "$release"
  exit "$status"
}
trap cleanup EXIT
trap 'exit 1' HUP INT TERM

smoke() {
  local url=$1
  curl --silent --fail --max-time 3 --retry 12 --retry-delay 1 \
    --retry-connrefused "$url/api/health" | grep -q '"success":true' || return 1
  curl --silent --show-error --fail --max-time 20 "$url/" -o /dev/null || return 1
  curl --silent --show-error --fail --max-time 20 "$url/shop" -o /dev/null
}

git worktree add --detach "$candidate" "$target"
cd "$candidate"
for env_file in .env .env.local .env.production .env.production.local; do
  if [[ -f "$live/$env_file" ]]; then
    ln -s "$live/$env_file" "$env_file"
  fi
done
npm ci --include=dev --no-audit --no-fund
npm run build
test -s .next/BUILD_ID

node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 13006 >"$release/smoke.log" 2>&1 &
smoke_pid=$!
if ! smoke http://127.0.0.1:13006; then
  tail -n 40 "$release/smoke.log" >&2
  exit 1
fi
kill "$smoke_pid"
wait "$smoke_pid" || true
smoke_pid=

cd "$live"
switching=true
git merge --ff-only "$target"
for path in .next node_modules; do
  mv "$path" "$release/$path"
  mv "$candidate/$path" "$path"
done
pm2 restart orinoca-natural
smoke http://127.0.0.1:3006
smoke https://orinocanatural.com
test "$(git rev-parse HEAD)" = "$target"
echo "Deployed $target to https://orinocanatural.com"
