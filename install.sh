#!/usr/bin/env bash
# Деплой SafeTrip на Ubuntu: sudo bash /path/to/repo/install.sh
# Меняете зависимости, сервисы или сборку: обновляйте этот файл.
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PORT="${PORT:-8080}"
WEB_ROOT=/var/www/safetrip
NODE_MAJOR=22
[[ $EUID -eq 0 ]] || { echo "Запустите через sudo"; exit 1; }
OWNER="$(stat -c %U "$REPO")"
as_owner() { if [[ $OWNER == root ]]; then "$@"; else sudo -H -u "$OWNER" "$@"; fi; }

if [[ -d $REPO/.git ]] && [[ -n "$(as_owner git -C "$REPO" remote)" ]]; then
  as_owner git -C "$REPO" pull --ff-only
fi

export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq nginx curl ca-certificates gnupg >/dev/null

have_node() { command -v node >/dev/null && command -v npm >/dev/null && (( $(node -p 'process.versions.node.split(".")[0]') >= NODE_MAJOR )); }
if ! have_node; then
  install -d -m 755 /etc/apt/keyrings
  curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | gpg --dearmor --yes -o /etc/apt/keyrings/nodesource.gpg
  echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_${NODE_MAJOR}.x nodistro main" > /etc/apt/sources.list.d/nodesource.list
  apt-get update -qq
  apt-get install -y -qq nodejs >/dev/null
fi

as_owner bash -c 'cd "$1/web" && npm ci --no-audit --no-fund && npm run build' _ "$REPO"

install -d "$WEB_ROOT"
cp -r "$REPO/web/dist/." "$WEB_ROOT/"
chmod -R a+rX "$WEB_ROOT"

cat > /etc/nginx/sites-available/safetrip <<NGINX
server {
    listen ${PORT};
    root ${WEB_ROOT};
    location / { try_files \$uri \$uri/ /index.html; }
}
NGINX
ln -sfn /etc/nginx/sites-available/safetrip /etc/nginx/sites-enabled/safetrip
nginx -t
if [[ -d /run/systemd/system ]]; then
  systemctl enable -q nginx
  systemctl restart nginx
else
  nginx -s reload 2>/dev/null || nginx
fi

curl -fsS --retry 5 --retry-connrefused "http://127.0.0.1:${PORT}/" | grep -q "SafeTrip" || { echo "Приложение не отвечает"; exit 1; }
echo "Готово: http://localhost:${PORT}"
echo "По сети без HTTPS геолокация и буфер обмена в браузере не работают."
