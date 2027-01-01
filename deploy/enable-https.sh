#!/usr/bin/env bash
set -euo pipefail

if (( EUID != 0 )); then
  printf '%s\n' 'Uruchom skrypt przez sudo.' >&2
  exit 1
fi

source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
domain=scuba-detective.webaby.io
available="/etc/nginx/sites-available/$domain"
enabled="/etc/nginx/sites-enabled/$domain"
lineage="/etc/letsencrypt/live/$domain"
hook="/etc/letsencrypt/renewal-hooks/deploy/50-scuba-detective-nginx"

if [[ ( -e $enabled || -L $enabled ) && $(readlink "$enabled") != "$available" ]]; then
  printf 'Istnieje inny wpis Nginx dla %s. Sprawdź go przed uruchomieniem.\n' "$domain" >&2
  exit 1
fi
if [[ -e $available || -L $available ]]; then
  if [[ -L $available ]] || {
    ! cmp -s "$available" "$source_dir/nginx.conf" &&
    ! cmp -s "$available" "$source_dir/nginx-acme.conf"
  }; then
    printf 'Istnieje inna konfiguracja w %s. Zachowano ją.\n' "$available" >&2
    exit 1
  fi
fi
if [[ ! -s $lineage/fullchain.pem || ! -s $lineage/privkey.pem ]]; then
  install -m 0644 "$source_dir/nginx-acme.conf" "$available"
  if [[ ! -L $enabled ]]; then ln -s "$available" "$enabled"; fi
  nginx -t
  systemctl reload nginx
fi

certbot certonly --webroot -w /var/www/html --cert-name "$domain" -d "$domain" --keep-until-expiring
install -m 0644 "$source_dir/nginx.conf" "$available"
if [[ ! -L $enabled ]]; then ln -s "$available" "$enabled"; fi
if ! nginx -t; then
  install -m 0644 "$source_dir/nginx-acme.conf" "$available"
  exit 1
fi
install -m 0755 "$source_dir/reload-nginx-on-renewal.sh" "$hook"
systemctl reload nginx
systemctl enable --now certbot.timer
certbot renew --cert-name "$domain" --dry-run
