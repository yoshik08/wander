#!/usr/bin/env bash
# Bowlby One (headings, money) and Grandstander 800 (small text). Both OFL, both cover Portuguese.
set -e; cd "$(dirname "$0")/.."; mkdir -p fonts art_reference/fonts; t=$(mktemp -d); (cd "$t" && npm pack --silent @fontsource/bowlby-one@6.0.0 @fontsource/grandstander@6.0.0 >/dev/null && for f in *.tgz; do mkdir "${f%.tgz}" && tar xzf "$f" -C "${f%.tgz}"; done)
cp "$t"/fontsource-bowlby-one-6.0.0/package/files/bowlby-one-latin-400-normal.woff2 fonts/bowlby.woff2; cp "$t"/fontsource-bowlby-one-6.0.0/package/LICENSE fonts/OFL-bowlby.txt
cp "$t"/fontsource-grandstander-6.0.0/package/files/grandstander-latin-800-normal.woff2 fonts/grandstander.woff2; cp "$t"/fontsource-grandstander-6.0.0/package/LICENSE fonts/OFL-grandstander.txt
cp fonts/*.woff2 art_reference/fonts/; rm -rf "$t"; ls fonts
