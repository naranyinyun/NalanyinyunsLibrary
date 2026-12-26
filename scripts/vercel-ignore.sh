#!/bin/sh
set -e

PREV="${VERCEL_GIT_PREVIOUS_SHA:-}"
CURR="${VERCEL_GIT_COMMIT_SHA:-HEAD}"

# Build when there is no previous commit to compare against (e.g. first deploy or shallow clone).
if [ -z "$PREV" ] || ! git cat-file -e "$PREV^{commit}" 2>/dev/null; then
	exit 1
fi

# Only build when files affecting the site output or deployment have changed.
if git diff --quiet "$PREV" "$CURR" -- \
	src \
	public \
	astro.config.mjs \
	package.json \
	bun.lock \
	vercel.json \
	pagefind.yml \
	postcss.config.mjs \
	svelte.config.js \
	tailwind.config.cjs \
	tsconfig.json \
	friends.json
then
	echo "No build-relevant changes detected; skipping Vercel build."
	exit 0
fi

exit 1
