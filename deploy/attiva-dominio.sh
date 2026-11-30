#!/usr/bin/env bash
# Attiva Nginx + HTTPS (Let's Encrypt Certbot) per villacomunalelecce.it e www.villacomunalelecce.it
set -euo pipefail

SERVER_IP="87.27.78.247"
CONF_SRC="$HOME/projects/gazzetta-villa-lecce/deploy/nginx-villacomunalelecce.conf"
CONF_AVAIL="/etc/nginx/sites-available/villacomunalelecce"
CONF_ENABLED="/etc/nginx/sites-enabled/villacomunalelecce"

echo "=== Attivazione dominio www.villacomunalelecce.it su Nginx ==="

if [ ! -f /etc/letsencrypt/live/villacomunalelecce.it/fullchain.pem ]; then
  echo "[1/3] Installazione configurazione Nginx HTTP..."
  sudo cp "$CONF_SRC" "$CONF_AVAIL"
  sudo ln -sfn "$CONF_AVAIL" "$CONF_ENABLED"
  sudo nginx -t
  sudo systemctl reload nginx
  echo "      Nginx attivo per villacomunalelecce.it e www.villacomunalelecce.it!"
else
  echo "[1/3] Certificato SSL gia' presente, ricarico Nginx..."
  sudo nginx -t
  sudo systemctl reload nginx
fi

echo "[2/3] Verifica puntamento DNS del dominio..."
CURRENT_IPS="$(getent ahostsv4 www.villacomunalelecce.it 2>/dev/null | awk '{print $1}' | sort -u | tr '\n' ' ' || true)"
echo "      IP attuale di www.villacomunalelecce.it: ${CURRENT_IPS:-nessuno}"

if echo "$CURRENT_IPS" | grep -qw "$SERVER_IP"; then
  echo "[3/3] DNS punta correttamente a $SERVER_IP! Attivazione HTTPS con Certbot..."
  sudo certbot --nginx \
    -d villacomunalelecce.it \
    -d www.villacomunalelecce.it \
    --non-interactive \
    --agree-tos \
    --redirect \
    --register-unsafely-without-email
  echo ""
  echo "=== COMPLETATO! Sito online in HTTPS su https://www.villacomunalelecce.it ==="
else
  echo ""
  echo "ATTENZIONE: Il DNS di villacomunalelecce.it punta ancora a: ${CURRENT_IPS:-altro IP} (Aruba)"
  echo "Nginx sul server $SERVER_IP e' GIA' PRONTO e attivo!"
  echo ""
  echo "Adesso nel pannello DNS Aruba di villacomunalelecce.it:"
  echo "  - Modifica il Record A (@ / vuoto) mettendolo a: $SERVER_IP"
  echo "  - (www e' gia' in CNAME su villacomunalelecce.it, oppure metti Record A www -> $SERVER_IP)"
  echo ""
  echo "Appena il DNS si propaga (5-30 minuti), rilancia questo comando per attivare anche il lucchetto HTTPS!"
fi
