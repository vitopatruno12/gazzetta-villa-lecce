#!/usr/bin/env bash
# Ripristina HTTPS di www.villacomunalelecce.it sul sito Villa
# (evita che ATLAS o altri vhost sullo stesso server rubino la porta 443).
set -euo pipefail

REPO="${VILLA_REPO:-$HOME/projects/gazzetta-villa-lecce}"
CONF_SRC="$REPO/deploy/nginx-villacomunalelecce.conf"
CONF_AVAIL="/etc/nginx/sites-available/villacomunalelecce"
CONF_ENABLED="/etc/nginx/sites-enabled/villacomunalelecce"
CERT="/etc/letsencrypt/live/villacomunalelecce.it/fullchain.pem"
SERVER_IP="87.27.78.247"

echo "=== Fix HTTPS Villa Comunale (anti-ATLAS) ==="

if [[ ! -f "$CONF_SRC" ]]; then
  echo "ERRORE: manca $CONF_SRC — fai prima git pull nella repo."
  exit 1
fi

echo "[1/4] Installo config Nginx Villa..."
sudo cp "$CONF_SRC" "$CONF_AVAIL"
sudo ln -sfn "$CONF_AVAIL" "$CONF_ENABLED"

# Se manca il certificato, attiva prima solo HTTP (senza blocco 443)
if [[ ! -f "$CERT" ]]; then
  echo "[2/4] Certificato SSL assente: preparo config solo HTTP temporanea..."
  sudo tee "$CONF_AVAIL" >/dev/null <<'EOF'
server {
    listen 80;
    listen [::]:80;
    server_name villacomunalelecce.it www.villacomunalelecce.it 87.27.78.247;
    root /var/www/villacomunalelecce;
    index index.html;
    client_max_body_size 200M;
    location /.well-known/acme-challenge/ { root /var/www/villacomunalelecce; }
    location /api/ {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_request_buffering off;
        proxy_read_timeout 600s;
        proxy_send_timeout 600s;
    }
    location ^~ /uploads/ { proxy_pass http://127.0.0.1:4000; proxy_set_header Host $host; }
    location = /admin { return 301 /admin/; }
    location /admin/ { try_files $uri $uri/ /admin/index.html; }
    location / { try_files $uri $uri/ /index.html; }
}
EOF
  sudo nginx -t
  sudo systemctl reload nginx
  echo "[3/4] Richiedo certificato Let's Encrypt..."
  sudo certbot --nginx \
    -d villacomunalelecce.it \
    -d www.villacomunalelecce.it \
    --non-interactive \
    --agree-tos \
    --redirect \
    --register-unsafely-without-email || true
  echo "[4/4] Reinstallo config completa HTTPS dalla repo..."
  sudo cp "$CONF_SRC" "$CONF_AVAIL"
else
  echo "[2/4] Certificato SSL trovato: $CERT"
  echo "[3/4] Controllo che ATLAS non sia default_server su 443..."
  if grep -R --include='*.conf' -n 'default_server' /etc/nginx/sites-enabled/ 2>/dev/null | grep -i '443' | grep -vi villacomunale; then
    echo "      ATTENZIONE: c'e' un default_server su 443 di un altro sito."
    echo "      La Villa usa server_name esplicito: dovrebbe vincere sul Host header."
  fi
  echo "[4/4] Test e reload Nginx..."
fi

# options-ssl / dhparam: se mancano, commenta le include per non far fallire nginx -t
if [[ ! -f /etc/letsencrypt/options-ssl-nginx.conf ]]; then
  sudo sed -i 's|include /etc/letsencrypt/options-ssl-nginx.conf;|# include /etc/letsencrypt/options-ssl-nginx.conf;|' "$CONF_AVAIL"
fi
if [[ ! -f /etc/letsencrypt/ssl-dhparams.pem ]]; then
  sudo sed -i 's|ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;|# ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;|' "$CONF_AVAIL"
fi

sudo nginx -t
sudo systemctl reload nginx

echo ""
echo "Verifica rapida:"
curl -sI --max-time 10 "https://www.villacomunalelecce.it/" | head -n 8 || true
TITLE="$(curl -sk --max-time 10 "https://www.villacomunalelecce.it/" | tr '\n' ' ' | sed -n 's/.*<title>\([^<]*\)<\/title>.*/\1/p')"
echo "Title HTTPS: ${TITLE:-n/d}"
if echo "$TITLE" | grep -qi 'atlas'; then
  echo "ANCORA ATLAS: controlla /etc/nginx/sites-enabled/ e disabilita il vhost ATLAS su questi server_name."
  exit 2
fi
echo "OK — https://www.villacomunalelecce.it punta al sito Villa (IP $SERVER_IP)."
