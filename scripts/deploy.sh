#!/bin/bash
# Zero-downtime deploy to the Hostinger VPS.
#
#   ./scripts/deploy.sh user@vps-host
#
# Layout on the VPS:
#   /var/www/5e/releases/<timestamp>/   each deploy
#   /var/www/5e/current                 symlink to the active release
#   /var/www/5e/.env                    environment (never in git)
#   /var/www/5e/logs/                   pm2 logs
#
# First-time VPS setup (once):
#   apt install nginx nodejs npm && npm i -g pm2
#   mkdir -p /var/www/5e/{releases,logs}; cp .env.example /var/www/5e/.env (fill it)
#   copy deploy/nginx.conf.example into sites-available + certbot
#   pm2 start ecosystem.config.js && pm2 startup && pm2 save
set -euo pipefail

HOST="${1:?usage: deploy.sh user@host}"
STAMP=$(date +%Y%m%d%H%M%S)
REMOTE_BASE="/var/www/5e"
RELEASE="$REMOTE_BASE/releases/$STAMP"
# dedicated deploy key if present (falls back to ssh defaults)
KEY="$HOME/.ssh/5e_deploy"
SSH="ssh"
[ -f "$KEY" ] && SSH="ssh -i $KEY"

echo "── build ──────────────────────────────────────────"
npm ci
npm run build

echo "── package ────────────────────────────────────────"
# the standalone server plus everything it serves and reads
STAGE=$(mktemp -d)
cp -r .next/standalone/. "$STAGE/"
mkdir -p "$STAGE/.next"
cp -r .next/static "$STAGE/.next/static"
cp -r public "$STAGE/public"
cp -r content "$STAGE/content"
cp ecosystem.config.js "$STAGE/"

echo "── upload → $HOST:$RELEASE ────────────────────────"
# tar-over-ssh: no rsync dependency on either end, one compressed stream
$SSH "$HOST" "mkdir -p '$RELEASE' '$REMOTE_BASE/logs'"
tar -C "$STAGE" -czf - . | $SSH "$HOST" "tar -C '$RELEASE' -xzf -"
rm -rf "$STAGE"

echo "── activate ───────────────────────────────────────"
$SSH "$HOST" "
  ln -sfn '$RELEASE' '$REMOTE_BASE/current' &&
  ln -sfn '$REMOTE_BASE/.env' '$RELEASE/.env' &&
  pm2 startOrReload '$REMOTE_BASE/current/ecosystem.config.js' --update-env &&
  pm2 save &&
  ls -dt '$REMOTE_BASE/releases/'* | tail -n +6 | xargs -r rm -rf
"

echo "── smoke test ─────────────────────────────────────"
$SSH "$HOST" "curl -sf -o /dev/null -w '/ -> %{http_code}\n' http://127.0.0.1:3000/ &&
             curl -sf -o /dev/null -w '/sitemap.xml -> %{http_code}\n' http://127.0.0.1:3000/sitemap.xml"

echo "DEPLOYED $STAMP"
