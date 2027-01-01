#!/usr/bin/env bash
set -euo pipefail

root=$1
release=$2
[[ $root =~ ^/var/www/[a-zA-Z0-9._-]+(/[a-zA-Z0-9._-]+)*$ && ! $root =~ (/\.{1,2})(/|$) ]]
[[ $release =~ ^[a-f0-9]{40}-[0-9]+-[0-9]+$ ]]
[[ -d $root && -w $root ]]
umask 022
mkdir -p -- "$root/releases"
stage=$(mktemp -d "$root/releases/.incoming-XXXXXX")
pending="$root/.current-$release"
cleanup() {
  rm -f -- "$pending"
  if [[ -n $stage ]]; then rm -rf -- "$stage"; fi
}
trap cleanup EXIT

# Bash reads the script from disk, leaving stdin available for the artifact.
python3 -c '
import pathlib, re, shutil, sys, tarfile
root = pathlib.Path(sys.argv[1])
total = 0
with tarfile.open(fileobj=sys.stdin.buffer, mode="r|gz") as archive:
    for count, item in enumerate(archive):
        name = item.name.removeprefix("./")
        if count >= 200 or total + item.size > 64 * 1024 * 1024:
            raise ValueError("Artifact exceeds size or file limit")
        if item.isdir() and name in (".", "", "assets"):
            continue
        if not item.isfile() or not re.fullmatch(r"(?:assets/)?[a-zA-Z0-9][a-zA-Z0-9_.-]*", name):
            raise ValueError("Unexpected archive entry")
        total += item.size
        target = root / name
        target.parent.mkdir(exist_ok=True)
        with archive.extractfile(item) as source, target.open("xb") as dest:
            shutil.copyfileobj(source, dest)
' "$stage"
[[ -s $stage/index.html && -s $stage/sw.js && -s $stage/manifest.webmanifest ]]
[[ $(cat "$stage/release.txt") == "${release%%-*}" ]]
chmod 755 "$stage"
mv -T -- "$stage" "$root/releases/$release"
stage=""
ln -s -- "releases/$release" "$pending"
mv -Tf -- "$pending" "$root/current"
printf 'Published %s\n' "$release"
