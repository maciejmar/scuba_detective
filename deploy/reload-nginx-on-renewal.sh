#!/usr/bin/env bash
set -euo pipefail

[[ ${RENEWED_LINEAGE:-} == /etc/letsencrypt/live/scuba-detective.webaby.io ]] || exit 0
/usr/sbin/nginx -t
/usr/bin/systemctl reload nginx
