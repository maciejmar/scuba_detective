#!/usr/bin/env bash
set -euo pipefail
umask 077

host=95.158.64.196
port=2222
site=https://scuba-detective.webaby.io
: "${SSH_USER:?Set DEPLOY_USER in GitHub}"
: "${DEPLOY_ROOT:?Set DEPLOY_ROOT in GitHub}"
: "${SSH_KEY:?Set DEPLOY_SSH_KEY in GitHub}"
: "${SSH_HOST_KEY:?Set DEPLOY_KNOWN_HOSTS in GitHub}"
[[ $SSH_USER =~ ^[a-z_][a-z0-9_-]*$ && $SSH_USER != root ]]
[[ $DEPLOY_ROOT =~ ^/var/www/[a-zA-Z0-9._-]+(/[a-zA-Z0-9._-]+)*$ && ! $DEPLOY_ROOT =~ (/\.{1,2})(/|$) ]]

work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
printf '%s\n' "$SSH_KEY" > "$work/key"
printf '%s\n' "$SSH_HOST_KEY" > "$work/known_hosts"
options=(-i "$work/key" -o BatchMode=yes -o IdentitiesOnly=yes -o ConnectTimeout=15
  -o StrictHostKeyChecking=yes -o "UserKnownHostsFile=$work/known_hosts")
server="$SSH_USER@$host"
release="$GITHUB_SHA-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT"

# Confirm the virtual host and TLS before modifying the document root.
curl --silent --show-error --max-time 15 --output /dev/null "$site/"
node tools/build-release.cjs "$GITHUB_SHA" "$work/site"
chmod -R u=rwX,go=rX "$work/site"
tar -czf "$work/site.tar.gz" -C "$work/site" .
scp -P "$port" "${options[@]}" "$work/site.tar.gz" "$server:.scuba-$release.tar.gz"
ssh -p "$port" "${options[@]}" "$server" \
  "bash -s -- '$DEPLOY_ROOT' '$release'" < deploy/install-release.sh

curl --fail --silent --show-error --retry 4 --max-time 15 \
  --header 'Cache-Control: no-cache' "$site/release.txt?release=$release" > "$work/live-release"
[[ $(cat "$work/live-release") == "$GITHUB_SHA" ]]
curl --fail --silent --show-error --max-time 15 --output /dev/null "$site/"
printf 'Verified %s at %s\n' "$GITHUB_SHA" "$site"
