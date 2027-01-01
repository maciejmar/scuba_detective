#!/usr/bin/env bash
set -euo pipefail

root=$1
release=$2
[[ $root =~ ^/var/www/[a-zA-Z0-9._-]+(/[a-zA-Z0-9._-]+)*$ && ! $root =~ (/\.{1,2})(/|$) ]]
[[ $release =~ ^[a-f0-9]{40}-[0-9]+-[0-9]+$ ]]
[[ -d $root && -w $root ]]
archive="$HOME/.scuba-${release}.tar.gz"
stage=""
pending="$root/.current-$release"
cleanup() {
  rm -f -- "$archive" "$pending"
  if [[ -n $stage ]]; then rm -rf -- "$stage"; fi
}
trap cleanup EXIT

umask 022
mkdir -p -- "$root/releases"
stage=$(mktemp -d "$root/releases/.incoming-XXXXXX")
tar -xzf "$archive" --no-same-owner --no-same-permissions -C "$stage"
[[ -s $stage/index.html && -s $stage/sw.js && -s $stage/manifest.webmanifest ]]
[[ $(cat "$stage/release.txt") == "${release%%-*}" ]]
chmod 755 "$stage"
mv -T -- "$stage" "$root/releases/$release"
stage=""
ln -s -- "releases/$release" "$pending"
mv -Tf -- "$pending" "$root/current"
printf 'Published %s\n' "$release"
