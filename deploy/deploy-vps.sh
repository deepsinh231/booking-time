#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/var/www/booking-time"
SERVICE_NAME="booking-time"

cd "$APP_DIR"

if [ ! -f ".env" ]; then
  echo "ERROR: $APP_DIR/.env not found. Create .env from .env.example first."
  exit 1
fi

echo "==> Installing dependencies..."
pnpm install --frozen-lockfile

echo "==> Generating Prisma client and syncing database..."
pnpm exec prisma generate
pnpm exec prisma db push
pnpm exec prisma db seed

echo "==> Building Next.js production app..."
pnpm build

echo "==> Installing systemd service ($SERVICE_NAME)..."
cp "$APP_DIR/deploy/booking-time.service" "/etc/systemd/system/${SERVICE_NAME}.service"
systemctl daemon-reload
systemctl enable "$SERVICE_NAME"
systemctl restart "$SERVICE_NAME"

if command -v nginx >/dev/null 2>&1; then
  echo "==> Configuring Nginx reverse proxy on port 80..."
  cp "$APP_DIR/deploy/nginx-booking-time.conf" /etc/nginx/sites-available/booking-time
  ln -sf /etc/nginx/sites-available/booking-time /etc/nginx/sites-enabled/booking-time
  rm -f /etc/nginx/sites-enabled/default
  nginx -t
  systemctl reload nginx
fi

if command -v ufw >/dev/null 2>&1 && ufw status | grep -q "Status: active"; then
  ufw allow 80/tcp || true
  ufw allow 6541/tcp || true
fi

echo "==> Service status:"
systemctl status "$SERVICE_NAME" --no-pager -l
