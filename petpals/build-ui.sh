#!/usr/bin/env bash
# PetPals Neighbor, December 2026. Build the UI from the public source checkout.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
git submodule update --init lemmy-translations
HUSKY=0 npx --yes pnpm@10.11.0 install --frozen-lockfile
revision=9d84bcfb
echo "export const VERSION: string = \"0.19.22-petpals.$revision\";" > src/shared/version.ts
echo "export const BUILD_DATE_ISO8601 = \"$(date -u +%FT%TZ)\";" > src/shared/build-date.ts
node generate_translations.js
node_modules/.bin/tsc --noEmit
NODE_OPTIONS=--max-old-space-size=6144 node_modules/.bin/webpack --env COMMIT_HASH="$revision" --mode=production
