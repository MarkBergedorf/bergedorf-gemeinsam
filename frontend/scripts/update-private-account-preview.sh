#!/usr/bin/env bash
# Run only in the operator's existing, access-protected Cloud Shell preview.
set -euo pipefail

preview_dir="$(realpath -e -- "${1:?Pfad zum bestehenden privaten Vorschauordner fehlt.}")"
test -f "$preview_dir/index.html" && test -d "$preview_dir/assets"
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."

# Recover only the restricted browser key embedded in the old preview. A
# normal production build is rejected. The key is never printed.
preview_api_key="$(node --input-type=module - "$preview_dir" <<'NODE'
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const root=process.argv[2];
const knownPublic=readFileSync('.env.production','utf8').match(/^VITE_FIREBASE_API_KEY=(.+)$/m)?.[1]?.trim();
const index=readFileSync(resolve(root,'index.html'),'utf8');
const tag=index.match(/<script\b[^>]*\bsrc="([^"]+\.js)"/);
if(!tag||!knownPublic)throw Error('Vorschaukonfiguration nicht gefunden.');
const path=new URL(tag[1],'https://preview.invalid').pathname;
if(!/^\/bergedorf-gemeinsam\/assets\/[a-zA-Z0-9._-]+\.js$/.test(path))throw Error('Unerwarteter Vorschaupfad.');
const bundle=readFileSync(resolve(root,path.replace('/bergedorf-gemeinsam/','')),'utf8');
const keys=new Set((bundle.match(/AIza[0-9A-Za-z_-]{35}/g)||[]).filter(key=>key!==knownPublic));
if(keys.size!==1)throw Error('Der separate Vorschau-Schlüssel ist nicht eindeutig im bisherigen Vorschau-Bundle vorhanden.');
process.stdout.write([...keys][0]);
NODE
)"
unset VITE_FIREBASE_AUTH_EMULATOR_HOST VITE_FIRESTORE_EMULATOR_HOST
export VITE_FIREBASE_API_KEY="$preview_api_key"
export VITE_PLATFORM_NOTIFICATIONS=true
export VITE_PARTICIPATION_ENABLED=false

pnpm install --frozen-lockfile
node scripts/generate-public-data.mjs
pnpm exec vite build
node scripts/verify-dist.mjs

# Serve new versioned assets before replacing the HTML entry point. Keep older
# bundles available until already open pages have been reloaded.
for artifact in dist/* dist/.nojekyll; do
  case "${artifact##*/}" in
    index.html|404.html) continue ;;
  esac
  cp -a -- "$artifact" "$preview_dir/"
done
for entry in 404.html index.html; do
  install -m 644 "dist/$entry" "$preview_dir/$entry.45-9.new"
  mv -f -- "$preview_dir/$entry.45-9.new" "$preview_dir/$entry"
done
printf 'Private Vorschau aktualisiert. Kontotab neu laden und mit Schritt 8.4 fortfahren.\n'
