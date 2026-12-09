#!/usr/bin/env bash
# Diagnosi/fix rapido per upload video che falliscono ~90% con 403
set -euo pipefail

REPO="${VILLA_REPO:-$HOME/projects/gazzetta-villa-lecce}"
BACKEND="$REPO/backend"
CONF_SRC="$REPO/deploy/nginx-villacomunalelecce.conf"
CONF_DST="/etc/nginx/sites-available/villacomunalelecce"

echo "=== Fix upload 403 (video ~90%) ==="
cd "$REPO"
git pull --ff-only origin main || true

echo "[1] Permessi uploads..."
mkdir -p "$BACKEND/uploads"
chmod 775 "$BACKEND/uploads" || true
sudo chown -R "$(whoami):$(whoami)" "$BACKEND/uploads" 2>/dev/null || true
touch "$BACKEND/uploads/.write-test" && rm -f "$BACKEND/uploads/.write-test"
echo "    OK scrittura su $BACKEND/uploads"

echo "[2] Quale processo ascolta la 4000?"
sudo ss -tlnp | grep ':4000' || ss -tlnp | grep ':4000' || true
pm2 list || true

echo "[3] Aggiorno Nginx (niente HTTP/2 + location /api/media/)..."
if [[ -f "$CONF_SRC" ]]; then
  sudo cp "$CONF_SRC" "$CONF_DST"
  sudo ln -sfn "$CONF_DST" /etc/nginx/sites-enabled/villacomunalelecce
  if [[ ! -f /etc/letsencrypt/options-ssl-nginx.conf ]]; then
    sudo sed -i 's|include /etc/letsencrypt/options-ssl-nginx.conf;|# include /etc/letsencrypt/options-ssl-nginx.conf;|' "$CONF_DST"
  fi
  if [[ ! -f /etc/letsencrypt/ssl-dhparams.pem ]]; then
    sudo sed -i 's|ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;|# ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;|' "$CONF_DST"
  fi
  sudo nginx -t
  sudo systemctl reload nginx
fi

echo "[4] Riavvio backend Villa..."
if pm2 describe villa-backend >/dev/null 2>&1; then
  pm2 restart villa-backend --update-env
elif pm2 describe api-server >/dev/null 2>&1; then
  echo "    ATTENZIONE: trovato api-server (forse non e' la Villa). Riavvio comunque villa se presente."
  pm2 restart villa-backend --update-env 2>/dev/null || true
else
  pm2 start npm --name villa-backend --cwd "$BACKEND" -- run start
fi
pm2 save || true

echo ""
echo "Fatto. Riprova upload MP4 dall'admin (hard refresh Ctrl+F5)."
echo "Se ancora 403 e ModSecurity e' installato, in nginx location /api/media/ decommenta: modsecurity off;"
