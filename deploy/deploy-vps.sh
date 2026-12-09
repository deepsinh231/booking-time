#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/var/www/booking-time"
SERVICE_NAME="booking-time"

cd "$APP_DIR"

if [ ! -f ".env" ]; then
  echo "ERROR: $APP_DIR/.env not found. Create .env from .env.example first."
  exit 1
fi

if ! command -v node >/dev/null 2>&1; then
  echo "ERROR: Node.js is not installed. Install Node.js 20+ first."
  exit 1
fi

if ! command -v pnpm >/dev/null 2>&1; then
  echo "==> pnpm not found. Installing pnpm..."
  if command -v corepack >/dev/null 2>&1; then
    corepack enable || true
    corepack prepare pnpm@12.15.0 --activate || npm install -g pnpm@12.15.0
  else
    npm install -g pnpm@12.15.0
  fi
fi

NODE_BIN="$(command -v node)"
NODE_DIR="$(dirname "$NODE_BIN")"

echo "==> Installing dependencies..."
pnpm install --frozen-lockfile

echo "==> Generating Prisma client and syncing database..."
pnpm exec prisma generate
pnpm exec prisma db push
pnpm exec prisma db seed

echo "==> Building Next.js production app..."
pnpm build

echo "==> Installing systemd service ($SERVICE_NAME)..."
sed "s|^ExecStart=.*|ExecStart=${NODE_BIN} ${APP_DIR}/node_modules/next/dist/bin/next start -p 6541|" \
  "$APP_DIR/deploy/booking-time.service" > "/etc/systemd/system/${SERVICE_NAME}.service"

# Ensure PATH includes Node's directory (helpful when using nvm)
if ! grep -q "^Environment=PATH=" "/etc/systemd/system/${SERVICE_NAME}.service"; then
  sed -i "/^Environment=PORT=6541/a Environment=PATH=${NODE_DIR}:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin" "/etc/systemd/system/${SERVICE_NAME}.service"
fi

systemctl daemon-reload
systemctl enable "$SERVICE_NAME"
systemctl restart "$SERVICE_NAME"

if command -v nginx >/dev/null 2>&1; then
  echo "==> Configuring Nginx reverse proxy on port 80..."
  cp "$APP_DIR/deploy/nginx-booking-time.conf" /etc/nginx/sites-available/booking-time
  ln -sf /etc/nginx/sites-available/booking-time /etc/nginx/sites-enabled/booking-time
  nginx -t
  systemctl reload nginx
fi

if command -v ufw >/dev/null 2>&1 && ufw status | grep -q "Status: active"; then
  ufw allow 80/tcp || true
  ufw allow 6541/tcp || true
fi

echo "==> Service status:"
systemctl status "$SERVICE_NAME" --no-pager -l
