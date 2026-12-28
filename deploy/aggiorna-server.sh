#!/usr/bin/env bash
# Deploy completo — La Villa Comunale di Lecce (gazzetta-villa-lecce)
# Uso sul server Linux:
#   bash deploy/aggiorna-server.sh

set -euo pipefail

REPO="${VILLA_REPO:-$HOME/projects/gazzetta-villa-lecce}"
BACKEND="$REPO/backend"
FRONTEND="$REPO/frontend"
ADMIN="$REPO/admin"
WWW_ROOT="${VILLA_WWW_ROOT:-/var/www/villacomunalelecce}"
PORT="${VILLA_BACKEND_PORT:-4000}"

echo "=== Deploy La Villa Comunale di Lecce ==="
echo "Repo:     $REPO"
echo "WWW root: $WWW_ROOT"
echo "Porta BE: $PORT"
echo "-----------------------------------------"

mkdir -p "$(dirname "$REPO")"
if [[ ! -d "$REPO/.git" ]]; then
  echo "[1/6] Clone repository da GitHub..."
  git clone https://github.com/vitopatruno12/gazzetta-villa-lecce.git "$REPO"
else
  echo "[1/6] Aggiornamento codice da GitHub (origin/main)..."
  cd "$REPO"
  git fetch origin main
  git checkout main
  git pull --ff-only origin main
fi

cd "$REPO"

echo "[2/6] Configurazione backend/.env..."
if [[ ! -f "$BACKEND/.env" ]]; then
  RAND_SECRET="$(openssl rand -hex 32 2>/dev/null || date +%s%N)"
  cat > "$BACKEND/.env" <<EOF
PORT=$PORT
USE_PGLITE=1
JWT_SECRET=$RAND_SECRET
JWT_EXPIRES_IN=7d
UPLOAD_DIR=uploads
PUBLIC_SITE_URL=https://www.villacomunalelecce.it
NOTIFY_EMAIL=info@villacomunalelecce.it
CORS_ORIGINS=https://www.villacomunalelecce.it,https://villacomunalelecce.it,http://87.27.78.247,http://localhost:5173,http://localhost:5174
ADMIN_EMAIL="admin@Michele"
ADMIN_PASSWORD="Andamo70@@##"
EOF
  echo "Creato $BACKEND/.env con USE_PGLITE=1, NOTIFY_EMAIL=info@villacomunalelecce.it e JWT_SECRET generato."
fi

if ! grep -q '^NOTIFY_EMAIL=' "$BACKEND/.env" 2>/dev/null; then
  echo "NOTIFY_EMAIL=info@villacomunalelecce.it" >> "$BACKEND/.env"
fi

# Aggiorna sempre le credenziali admin (virgolette: # non deve diventare commento)
upsert_env() {
  local key="$1"
  local val="$2"
  local file="$3"
  if grep -q "^${key}=" "$file" 2>/dev/null; then
    grep -v "^${key}=" "$file" > "${file}.tmp"
    mv "${file}.tmp" "$file"
  fi
  printf '%s=%s\n' "$key" "$val" >> "$file"
}
upsert_env "ADMIN_EMAIL" '"admin@Michele"' "$BACKEND/.env"
upsert_env "ADMIN_PASSWORD" '"Andamo70@@##"' "$BACKEND/.env"
echo "Credenziali admin aggiornate in $BACKEND/.env"

echo "[3/6] Installazione dipendenze (backend, frontend, admin)..."
npm --prefix "$BACKEND" install --omit=dev
npm --prefix "$FRONTEND" install
npm --prefix "$ADMIN" install

echo "[4/6] Build frontend e admin..."
npm --prefix "$FRONTEND" run build
npm --prefix "$ADMIN" run build

echo "[extra] Ottimizzazione foto/video già caricati..."
if command -v ffmpeg >/dev/null 2>&1; then
  echo "ffmpeg trovato: comprimo i video pesanti e creo le anteprime al 2° secondo."
else
  echo "ffmpeg assente: ottimizzo le immagini; i video non verranno più precaricati dal sito."
fi
# PGlite accetta un solo processo: ferma il backend prima di aggiornare il database.
if command -v pm2 >/dev/null 2>&1 && pm2 describe villa-backend >/dev/null 2>&1; then
  pm2 stop villa-backend || true
fi
npm --prefix "$BACKEND" run optimize:uploads || echo "ATTENZIONE: ottimizzazione upload non completata."

echo "[5/6] Avvio / riavvio backend con PM2 (villa-backend)..."
if command -v pm2 >/dev/null 2>&1; then
  if pm2 describe villa-backend >/dev/null 2>&1; then
    pm2 restart villa-backend --update-env
  else
    pm2 start npm --name villa-backend --cwd "$BACKEND" -- run start
  fi
  pm2 save
else
  echo "ATTENZIONE: pm2 non trovato sul server. Avvia manualmente: cd $BACKEND && npm start"
fi

echo "[6/6] Pubblicazione statici in $WWW_ROOT..."
if [[ -w "$(dirname "$WWW_ROOT")" ]] || [[ -w "$WWW_ROOT" ]]; then
  mkdir -p "$WWW_ROOT" "$WWW_ROOT/assets" "$WWW_ROOT/admin" "$WWW_ROOT/admin/assets"
  rsync -a --delete --exclude='admin/' --exclude='assets/index-*' "$FRONTEND/dist/" "$WWW_ROOT/"
  cp -rf "$FRONTEND/dist/assets/"* "$WWW_ROOT/assets/"
  find "$WWW_ROOT/assets" -name 'index-*' -type f -mtime +14 -delete 2>/dev/null || true
  rsync -a --delete --exclude='assets/index-*' "$ADMIN/dist/" "$WWW_ROOT/admin/"
  cp -rf "$ADMIN/dist/assets/"* "$WWW_ROOT/admin/assets/"
  find "$WWW_ROOT/admin/assets" -name 'index-*' -type f -mtime +14 -delete 2>/dev/null || true
elif command -v sudo >/dev/null 2>&1; then
  sudo mkdir -p "$WWW_ROOT" "$WWW_ROOT/assets" "$WWW_ROOT/admin" "$WWW_ROOT/admin/assets"
  sudo rsync -a --delete --exclude='admin/' --exclude='assets/index-*' "$FRONTEND/dist/" "$WWW_ROOT/"
  sudo cp -rf "$FRONTEND/dist/assets/"* "$WWW_ROOT/assets/"
  sudo find "$WWW_ROOT/assets" -name 'index-*' -type f -mtime +14 -delete 2>/dev/null || true
  sudo rsync -a --delete --exclude='assets/index-*' "$ADMIN/dist/" "$WWW_ROOT/admin/"
  sudo cp -rf "$ADMIN/dist/assets/"* "$WWW_ROOT/admin/assets/"
  sudo find "$WWW_ROOT/admin/assets" -name 'index-*' -type f -mtime +14 -delete 2>/dev/null || true
fi

echo "[extra] Cartella upload backend..."
mkdir -p "$BACKEND/uploads"
chmod 775 "$BACKEND/uploads" 2>/dev/null || true
# Utente del processo Node (pm2) deve poter scrivere
if command -v sudo >/dev/null 2>&1; then
  sudo chown -R "$(whoami):$(whoami)" "$BACKEND/uploads" 2>/dev/null || true
fi

NGINX_SRC="$REPO/deploy/nginx-villacomunalelecce.conf"
NGINX_DST="/etc/nginx/sites-available/villacomunalelecce"
SSL_CERT="/etc/letsencrypt/live/villacomunalelecce.it/fullchain.pem"
if [[ -f "$NGINX_SRC" ]] && command -v nginx >/dev/null 2>&1 && command -v sudo >/dev/null 2>&1; then
  if sudo test -f "$SSL_CERT" 2>/dev/null; then
    echo "[extra] Aggiornamento nginx HTTPS Villa (anti-ATLAS + no-cache index.html + upload timeout)..."
    sudo cp "$NGINX_SRC" "$NGINX_DST"
    sudo ln -sfn "$NGINX_DST" /etc/nginx/sites-enabled/villacomunalelecce
    # include SSL opzionali se mancano
    if ! sudo test -f /etc/letsencrypt/options-ssl-nginx.conf 2>/dev/null; then
      sudo sed -i 's|include /etc/letsencrypt/options-ssl-nginx.conf;|# include /etc/letsencrypt/options-ssl-nginx.conf;|' "$NGINX_DST"
    fi
    if ! sudo test -f /etc/letsencrypt/ssl-dhparams.pem 2>/dev/null; then
      sudo sed -i 's|ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;|# ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;|' "$NGINX_DST"
    fi
    sudo nginx -t && sudo systemctl reload nginx || echo "ATTENZIONE: reload nginx fallito, controlla la config."
  else
    echo "[extra] Certificato SSL assente: esegui bash deploy/fix-https-villa.sh per sistemare HTTPS (ora ATLAS potrebbe rispondere su 443)."
  fi
fi

echo ""
echo "=== Deploy completato con successo! ==="
echo "- Backend + Sito diretto: http://127.0.0.1:$PORT (health: /api/health)"
echo "- Cartella web Nginx:     $WWW_ROOT"
echo "- Admin upload video:     max 150MB, timeout nginx 600s"
