#!/usr/bin/env bash
set -euo pipefail

command=${SSH_ORIGINAL_COMMAND:-}
if [[ ! $command =~ ^publish\ ([a-f0-9]{40}-[0-9]+-[0-9]+)$ ]]; then
  printf '%s\n' 'This SSH key can only publish a Scuba Detective release.' >&2
  exit 1
fi
release=${BASH_REMATCH[1]}
dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
exec /bin/bash "$dir/install-release.sh" /var/www/scuba-detective "$release"
