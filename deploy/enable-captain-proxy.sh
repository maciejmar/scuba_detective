#!/usr/bin/env bash
set -euo pipefail

[[ $EUID -eq 0 ]] || { echo 'Uruchom skrypt przez sudo.' >&2; exit 1; }
path=/etc/nginx/sites-available/scuba-detective.webaby.io
[[ -f $path && ! -L $path ]]
backup=$(mktemp)
cp -- "$path" "$backup"
trap 'rm -f -- "$backup"' EXIT

python3 - "$path" <<'PY'
from pathlib import Path
import sys
path = Path(sys.argv[1])
config = path.read_text()
anchor = '    location = /manifest.webmanifest {'
block = """    location = /api/captain {
        client_max_body_size 2k;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_read_timeout 72s;
        proxy_pass http://127.0.0.1:8357;
    }

"""
if config.count('server_name scuba-detective.webaby.io;') != 2 or config.count(anchor) != 1:
    raise SystemExit('Konfiguracja hosta różni się od oczekiwanej. Pominięto zmianę.')
if 'location = /api/captain' in config:
    old_block = block.replace('proxy_read_timeout 72s;', 'proxy_read_timeout 45s;')
    if old_block in config:
        path.write_text(config.replace(old_block, block, 1))
    elif block not in config:
        raise SystemExit('Istnieje inna konfiguracja /api/captain. Pominięto zmianę.')
else:
    path.write_text(config.replace(anchor, block + anchor, 1))
PY
if ! nginx -t || ! systemctl reload nginx; then
    cat "$backup" > "$path"
    nginx -t && systemctl reload nginx
    exit 1
fi
