// Construit la variante APK (fichiers à la racine, sans service worker) et la copie dans le projet Android.
// Le fichier .apk lui-même est fabriqué par GitHub (workflow), qui dispose de Java et des outils Android.
import { execSync } from 'node:child_process'

const env = { ...process.env, VITE_CANAL: 'apk', VITE_BASE_PATH: '/' }
const run = (cmd) => execSync(cmd, { stdio: 'inherit', env })
run('node scripts/sync-data.mjs')
run('npx tsc -b')
run('npx vite build')
run('npx cap sync android')
