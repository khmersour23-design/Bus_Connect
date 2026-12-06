#!/usr/bin/env bash
# Bus Connect: one-command deploy on a fresh Ubuntu EC2.
#   unzip bus-connect.zip && cd bus-connect && bash deploy.sh
# Re-run the same command any time to update the site. Data is kept in a Docker volume.
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v docker >/dev/null; then
  echo "==> Installing Docker"
  curl -fsSL https://get.docker.com | sudo sh
fi

if [ ! -f .env ]; then
  echo "==> Creating .env with random secrets"
  ADMIN_PASS="$(openssl rand -base64 24 | tr -dc 'A-Za-z0-9' | head -c 14)"
  cp .env.example .env
  sed -i "s|^JWT_SECRET=.*|JWT_SECRET=$(openssl rand -hex 32)|" .env
  sed -i "s|^ADMIN_PASSWORD=.*|ADMIN_PASSWORD=$ADMIN_PASS|" .env
  echo
  echo "  Admin login:  admin@busconnect.com  /  $ADMIN_PASS"
  echo "  (saved in $(pwd)/.env)"
  echo
fi

echo "==> Building and starting"
sudo docker compose up -d --build

echo "==> Waiting for the site"
for i in $(seq 1 30); do
  curl -fs http://127.0.0.1/api/health >/dev/null && break || sleep 2
done
curl -fs http://127.0.0.1/api/health && echo
echo "DONE. Open  http://$(curl -s --max-time 3 http://checkip.amazonaws.com || echo YOUR_EC2_PUBLIC_IP)"
