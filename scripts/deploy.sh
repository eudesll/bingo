#!/bin/sh
# Publica a pasta dist na branch gh-pages, de onde o GitHub Pages serve o site.
set -e
remote=$(git remote get-url origin)
name=$(git config user.name); email=$(git config user.email)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cp -R dist/. "$tmp"
touch "$tmp/.nojekyll"
cd "$tmp"
git init -q -b gh-pages
git add -A
git -c user.name="$name" -c user.email="$email" commit -q -m "Publica o site"
git push -f "$remote" gh-pages
