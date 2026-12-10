# GendKit v2 — Étape 1 : socle, thème, onglets, barre d'adresse — Plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mettre en ligne une bêta GendKit v2 installable (adresse `/GendKit/beta/`) avec le style B clair/sombre, les 4 onglets (écrans vides), la barre d'adresse fonctionnelle et la mention « version de test », sans perturber la v1.

**Architecture:** La v2 est un projet Vite indépendant dans le dossier `v2/` du même dépôt (son propre `package.json`, ses tests). Le workflow GitHub Pages existant construit la v1 dans `dist/` puis la v2 dans `dist/beta/`. La v1 reçoit une mise à jour 0.11.5 qui exclut `/beta/` de son service worker (sinon elle intercepte la bêta) et passe à la nomenclature NATINF d'octobre 2026.

**Tech Stack:** Vite 8, React 19, TypeScript 6, vite-plugin-pwa 1.x, tests `node --test` sur fichiers `.ts` (comme la v1), service d'adresses Géoplateforme.

**Spec:** `docs/superpowers/specs/2026-12-10-gendkit-v2-design.md` (§5.1, §5.2, §5.5, §5.8 « pendant la bêta », §6.1)

## Global Constraints

- Tout le texte visible est en français.
- Style B : clair — fond `#F3F5F9`, surfaces `#FFFFFF`, texte `#0F172A`, secondaire `#5B6577`, accent `#1D4ED8` ; sombre — fond `#0B1220`, surfaces `#151E30`, barre d'onglets `#111A2C`, bordure `#1F2A40`, texte `#E8ECF4`, secondaire `#9AA6BD`, accent `#7FA6FF`, bouton plein `#2F5FE0` (texte blanc). Police Inter. Cartes arrondies sans bordure (16–20 px). Zones tactiles ≥ 44 px. Icônes SVG en traits, pas d'emoji. Référence visuelle : https://claude.ai/artifact/7pNbZEtvWt3Nc1K6tPVnqU (artboards « B · Jour » et « B · Sombre »).
- Thème : `auto` (suit le téléphone) par défaut ; l'utilisateur peut forcer `clair` ou `sombre`.
- Même origine que la v1 : la bêta **n'écrit jamais** dans la base IndexedDB `gendkit` ni dans les clés localStorage `gendkit-*`. Base de la bêta : `gendkit-beta` ; préfixe localStorage : `gk2-`.
- La bêta s'installe comme une app distincte : nom « GendKit bêta », icône distincte (bandeau orange « BÊTA »).
- Mention visible permanente : « Version de test — les données saisies ici ne seront pas conservées. »
- Pas de suivi GPS continu : position relevée à l'ouverture et sur appui.
- Adresses : `https://data.geopf.fr/geocodage/reverse?lon=<lng>&lat=<lat>&limit=1` (vérifié le 10/12/2026 : renvoie `properties.type`, `name`, `street`, `housenumber`, `postcode`, `city`).
- Rien n'est poussé sur `main` (= publication) sans le feu vert explicite du porteur du projet ; chaque étape est d'abord montrée en version de développement, écran mobile 375×812.
- Travail sur la branche locale `v2-socle` ; fusion dans `main` et push uniquement au feu vert.

## Review Focus

1. **Localisation refusée ou GPS indisponible** → la barre affiche un message court et un lien vers l'explication (texte Brave de la v1), le reste de l'app reste utilisable. (Test : Task 4, `describeLocationError`.)
2. **Pas de réseau à l'ouverture** → la barre affiche les coordonnées GPS, puis l'adresse dès que l'événement `online` arrive, sans appui. (Test : Task 4, `reverseGeocode` hors-ligne → `null` ; vérification manuelle en dev avec le réseau coupé.)
3. **Aucune adresse trouvée** (en mer, zone sans adresse) ou réponse lente → coordonnées affichées, pas d'erreur ; abandon de la requête après 8 s. (Test : Task 4, réponse vide et délai dépassé.)
4. **Le téléphone passe en mode sombre pendant l'utilisation** avec le thème `auto` → l'app suit immédiatement. (Test : Task 2, `resolveTheme` ; vérification dev via `resize_window colorScheme`.)
5. **Téléphone avec la v1 installée qui ouvre `/GendKit/beta/`** → la bêta se charge (pas la v1) une fois la v1 mise à jour en 0.11.5. (Vérification : Task 5, `dist/sw.js` contient l'exclusion ; test réel sur téléphone par le porteur du projet après publication.)

---

### Task 1 : Projet `v2/` et identité de la bêta

**Files:**
- Create: `v2/package.json`, `v2/vite.config.ts`, `v2/index.html`, `v2/tsconfig.json`, `v2/tsconfig.app.json`, `v2/tsconfig.node.json`, `v2/src/main.tsx`, `v2/src/App.tsx`, `v2/src/vite-env.d.ts`, `v2/scripts/make-beta-icons.mjs`, `v2/public/icons/*` (générés), `v2/public/favicon.png`
- Create: `v2/src/lib/storage.ts`, `v2/tests/storage.test.mjs`
- Modify: `.claude/launch.json` (ajouter la configuration `gendkit-v2-dev`)

**Interfaces:**
- Produces: `STORAGE_PREFIX = 'gk2-'`, `DB_NAME = 'gendkit-beta'`, `storageKey(name: string): string`, `usePersistentState<T>(name: string, initial: T): [T, (v: T) => void]` (clé `storageKey(name)`, JSON dans localStorage) — tous dans `v2/src/lib/storage.ts`.

- [ ] **Step 1: Créer la branche** — `git checkout -b v2-socle`.
- [ ] **Step 2: Test qui échoue** — `v2/tests/storage.test.mjs` :

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { STORAGE_PREFIX, DB_NAME, storageKey } from '../src/lib/storage.ts'

test('La bêta isole ses données de la v1', () => {
  assert.equal(STORAGE_PREFIX, 'gk2-')
  assert.equal(DB_NAME, 'gendkit-beta')
  assert.equal(storageKey('theme'), 'gk2-theme')
  assert.ok(!storageKey('x').startsWith('gendkit-'))
})
```

- [ ] **Step 3: Échafaudage** — `v2/package.json` : `name: "gendkit-v2"`, `version: "2.0.0-beta.1"`, `type: "module"`, scripts `dev: "vite --port 5174"`, `build: "tsc -b && vite build"`, `preview`, `test: "node --test tests/*.test.mjs"` ; mêmes versions de react, react-dom, vite, @vitejs/plugin-react, vite-plugin-pwa, typescript, @types/* que `package.json` racine ; `sharp` en devDependency pour les icônes. Les `tsconfig*.json` reprennent ceux de la racine (`allowImportingTsExtensions`, `erasableSyntaxOnly`, `verbatimModuleSyntax`). `vite.config.ts` : `base = process.env.VITE_BASE_PATH || '/'`, `define.__APP_VERSION__`, VitePWA `registerType: 'prompt'`, manifest `name: 'GendKit bêta'`, `short_name: 'GendKit β'`, `id`/`start_url`/`scope: base`, `lang: 'fr'`, `theme_color: '#1D4ED8'`, `background_color: '#F3F5F9'`, `display: 'standalone'`, `orientation: 'portrait-primary'`. `App.tsx` affiche « GendKit bêta » pour l'instant.
- [ ] **Step 4: Icônes** — `v2/scripts/make-beta-icons.mjs` lit `public/icons/*.png` et `public/favicon.png` de la racine, ajoute un bandeau orange (`#F97316`) en bas portant « BÊTA » en blanc gras, écrit dans `v2/public/icons/` et `v2/public/favicon.png` (mêmes noms et tailles). Lancer `node scripts/make-beta-icons.mjs` depuis `v2/`.
- [ ] **Step 5: Implémenter `storage.ts`** selon Interfaces.
- [ ] **Step 6: Vérifier** — `cd v2 && npm install && npm test` → 1 test, PASS ; `npm run build` → OK, `dist/manifest.webmanifest` contient `"name":"GendKit bêta"`.
- [ ] **Step 7: launch.json** — ajouter `{ "name": "gendkit-v2-dev", "runtimeExecutable": "npm", "runtimeArgs": ["--prefix", "v2", "run", "dev"], "port": 5174 }`.
- [ ] **Step 8: Commit** — `git add v2 .claude/launch.json && git commit -m "v2: echafaudage de la beta"` (message terminé par la ligne Co-Authored-By de la session).

### Task 2 : Thème clair / sombre

**Files:**
- Create: `v2/src/lib/theme.ts`, `v2/src/styles/tokens.css`, `v2/src/styles/base.css`, `v2/tests/theme.test.mjs`
- Modify: `v2/src/main.tsx`, `v2/index.html` (lien Google Fonts Inter + `<meta name="theme-color">`)

**Interfaces:**
- Consumes: `usePersistentState` (Task 1).
- Produces: `type ThemePref = 'auto' | 'clair' | 'sombre'`, `resolveTheme(pref: ThemePref, systemDark: boolean): 'light' | 'dark'`, `useTheme(): { pref: ThemePref; setPref(p: ThemePref): void; theme: 'light' | 'dark' }` (clé `theme`, défaut `'auto'`). Variables CSS consommées par tous les écrans : `--bg`, `--surface`, `--surface-2`, `--nav-bg`, `--border`, `--text`, `--text-muted`, `--accent`, `--accent-strong`, `--on-accent`, `--danger-bg`, `--danger-text`, `--warn-bg`, `--warn-text`, `--radius-card` (20px), `--radius-field` (16px).

- [ ] **Step 1: Test qui échoue** — `v2/tests/theme.test.mjs` :

```js
test('resolveTheme', () => {
  assert.equal(resolveTheme('auto', true), 'dark')
  assert.equal(resolveTheme('auto', false), 'light')
  assert.equal(resolveTheme('clair', true), 'light')
  assert.equal(resolveTheme('sombre', false), 'dark')
})
```

- [ ] **Step 2: Lancer** `npm --prefix v2 test` → FAIL (module introuvable).
- [ ] **Step 3: Implémenter** `theme.ts` : `useTheme` écoute `matchMedia('(prefers-color-scheme: dark)')` (événement `change`), pose `document.documentElement.dataset.theme = theme` et met à jour `meta[name=theme-color]` (`#F3F5F9` / `#0B1220`). `tokens.css` : `:root[data-theme=light]` et `:root[data-theme=dark]` avec les couleurs des Global Constraints (danger : `#FDECEF`/`#B4233C` clair, `#3A1720`/`#FF9EAE` sombre ; avertissement : `#FFF1DB`/`#8A4B00` clair, `#3A2A12`/`#FFC266` sombre). `index.html` pose `data-theme` avant le rendu React (petit script inline lisant `gk2-theme` + `matchMedia`) pour éviter un flash.
- [ ] **Step 4: Lancer** `npm --prefix v2 test` → PASS.
- [ ] **Step 5: Commit** — `git commit -am "v2: theme clair/sombre"` (après `git add` des nouveaux fichiers).

### Task 3 : Coque de l'app — onglets, réglages, mention bêta

**Files:**
- Create: `v2/src/components/icons.tsx`, `v2/src/components/TabBar.tsx`, `v2/src/components/BetaNotice.tsx`, `v2/src/screens/InfractionsScreen.tsx`, `v2/src/screens/PveScreen.tsx`, `v2/src/screens/CalculsScreen.tsx`, `v2/src/screens/MemosScreen.tsx`, `v2/src/screens/ReglagesScreen.tsx`, `v2/src/lib/navigation.ts`, `v2/tests/navigation.test.mjs`
- Modify: `v2/src/App.tsx`

**Interfaces:**
- Consumes: `useTheme` (Task 2), `usePersistentState` (Task 1).
- Produces: `type TabId = 'infractions' | 'pve' | 'calculs' | 'memos'`, `TABS: { id: TabId; label: string }[]` dans l'ordre Infractions, PVE, Calculs, Mémos ; `parseTab(value: unknown): TabId` (valeur inconnue → `'infractions'`). Onglet actif persistant (clé `tab`). Écran Réglages ouvert par une icône engrenage (bouton `aria-label="Réglages"`), fermé par un bouton retour ; Android : le bouton retour du téléphone ferme Réglages (via `history.pushState`/`popstate`).

- [ ] **Step 1: Test qui échoue** — `v2/tests/navigation.test.mjs` :

```js
test('Les 4 onglets dans l\'ordre validé', () => {
  assert.deepEqual(TABS.map((t) => t.label), ['Infractions', 'PVE', 'Calculs', 'Mémos'])
})
test('Un onglet inconnu ramène sur Infractions', () => {
  assert.equal(parseTab('natinf'), 'infractions')
  assert.equal(parseTab(undefined), 'infractions')
  assert.equal(parseTab('pve'), 'pve')
})
```

- [ ] **Step 2: Lancer** → FAIL.
- [ ] **Step 3: Implémenter** `navigation.ts`, `TabBar` (barre fixe en bas, grille 4 colonnes, icônes des maquettes : loupe, fiche, cadran, document ; onglet actif en `--accent`, marge basse `env(safe-area-inset-bottom)`), écrans vides avec un titre et une phrase « Arrive à l'étape N » (Infractions 2, PVE 3, Calculs 4, Mémos 4), `ReglagesScreen` avec choix du thème (trois boutons segmentés Automatique / Clair / Sombre), version `__APP_VERSION__`, et la mention bêta. `BetaNotice` : bandeau fin en haut de l'app avec le texte exact des Global Constraints, fond `--warn-bg`, texte `--warn-text`, 12 px.
- [ ] **Step 4: Lancer** → PASS ; `npm --prefix v2 run build` → OK.
- [ ] **Step 5: Commit** — `"v2: onglets, reglages et mention beta"`.

### Task 4 : Barre d'adresse

**Files:**
- Create: `v2/src/lib/location.ts`, `v2/src/lib/useLocation.ts`, `v2/src/components/LocationBar.tsx`, `v2/tests/location.test.mjs`
- Modify: `v2/src/App.tsx` (barre sous la mention bêta, sur tous les écrans)

**Interfaces:**
- Produces (dans `location.ts`, sans React, testables) :
  - `formatBanAddress(p: { type: string; name?: string; postcode?: string; city?: string }): string`
  - `formatCoords(lat: number, lng: number): string` → 5 décimales, `"48.39040, -4.48610"`
  - `reverseGeocode(lat: number, lng: number, fetchFn?: typeof fetch, timeoutMs?: number): Promise<string | null>` (défaut 8000 ms ; `null` si hors-ligne, erreur réseau, statut non 2xx, aucune adresse, délai dépassé)
  - `describeAgo(thenMs: number, nowMs: number): string`
  - `describeLocationError(code: number): string` (1 = refus, 2 = indisponible, 3 = délai ; textes repris de `src/lib/geolocation.ts` v1, celui du refus raccourci à une phrase + « Comment faire ? » qui déplie le texte complet)
- Produces (dans `useLocation.ts`) : `useLocation(): { status: 'idle' | 'locating' | 'ok' | 'error'; lat?: number; lng?: number; accuracy?: number; address: string | null; capturedAt?: number; errorCode?: number; refresh(): void }`. Dernière position conservée (clé `last-position`) et réaffichée à l'ouverture pendant la nouvelle mesure. Sur l'événement `online`, si `address` est `null` et une position existe, relance `reverseGeocode`. Les étapes 3 (PVE) liront ce hook.

- [ ] **Step 1: Tests qui échouent** — `v2/tests/location.test.mjs` :

```js
test('Adresse au format PV', () => {
  assert.equal(formatBanAddress({ type: 'housenumber', name: '23 Place de la Liberté', postcode: '29200', city: 'Brest' }), '23 Place de la Liberté, 29200 Brest')
  assert.equal(formatBanAddress({ type: 'street', name: 'Rue de Siam', postcode: '29200', city: 'Brest' }), 'Rue de Siam, 29200 Brest')
  assert.equal(formatBanAddress({ type: 'municipality', name: 'Brest', postcode: '29200', city: 'Brest' }), '29200 Brest')
})
test('Coordonnées', () => assert.equal(formatCoords(48.3904, -4.4861), '48.39040, -4.48610'))
test('reverseGeocode : adresse trouvée', async () => {
  const fake = async () => new Response(JSON.stringify({ features: [{ properties: { type: 'housenumber', name: '23 Place de la Liberté', postcode: '29200', city: 'Brest' } }] }))
  assert.equal(await reverseGeocode(48.39, -4.48, fake), '23 Place de la Liberté, 29200 Brest')
})
test('reverseGeocode : rien, erreur ou lenteur → null', async () => {
  assert.equal(await reverseGeocode(0, 0, async () => new Response('{"features":[]}')), null)
  assert.equal(await reverseGeocode(0, 0, async () => new Response('', { status: 503 })), null)
  assert.equal(await reverseGeocode(0, 0, async () => { throw new TypeError('offline') }), null)
  assert.equal(await reverseGeocode(0, 0, (_u, init) => new Promise((_r, rej) => init.signal.addEventListener('abort', () => rej(new Error('abort')))), 50), null)
})
test('Ancienneté', () => {
  assert.equal(describeAgo(0, 20_000), "à l'instant")
  assert.equal(describeAgo(0, 60_000), 'il y a 1 min')
  assert.equal(describeAgo(0, 2 * 3600_000), 'il y a 2 h')
})
test('Refus de localisation expliqué', () => assert.match(describeLocationError(1), /bloquée/i))
```

- [ ] **Step 2: Lancer** → FAIL.
- [ ] **Step 3: Implémenter** `location.ts` (URL des Global Constraints ; `navigator.onLine === false` → `null` sans requête ; `AbortController` pour le délai), `useLocation.ts` (`getCurrentPosition` avec `enableHighAccuracy: true, timeout: 15000, maximumAge: 0`, appelé au montage et par `refresh`), `LocationBar` selon la maquette B : pastille ronde avec épingle, adresse (ou coordonnées, ou « Localisation… », ou message d'erreur) sur la 1re ligne, « il y a 1 min · toucher pour actualiser » sur la 2e ; appui = `refresh()` ; appui long (≥ 500 ms) = copie de l'adresse affichée dans le presse-papier et message bref « Adresse copiée » ; `describeAgo` rafraîchi chaque minute.
- [ ] **Step 4: Lancer** → PASS.
- [ ] **Step 5: Vérification en dev** — `preview_start gendkit-v2-dev`, fenêtre mobile 375×812, géolocalisation simulée : la barre affiche une adresse ; réseau coupé (`navigator.onLine` false) → coordonnées ; retour réseau → adresse ; thème `auto` + `colorScheme: dark` → style sombre ; Réglages → Clair force le clair. Capture d'écran pour le porteur du projet.
- [ ] **Step 6: Commit** — `"v2: barre d'adresse"`.

### Task 5 : Publication de la bêta et mise à jour v1 0.11.5

**Files:**
- Modify: `.github/workflows/deploy.yml`, `vite.config.ts` (racine, v1), `public/data/natinf.json`, `package.json`, `package-lock.json`, `CHANGELOG.md`, `src/data/releases.json`, `README.md` (section « Bêta v2 »)

**Interfaces:**
- Consumes: le projet `v2/` (Tasks 1–4).
- Produces: bêta servie à `https://enzolf29.github.io/GendKit/beta/` ; v1 0.11.5.

- [ ] **Step 1: Exclure la bêta du service worker v1** — dans `vite.config.ts` racine, `workbox.navigateFallbackDenylist: [/\/beta\//]`.
- [ ] **Step 2: NATINF octobre 2026 dans la v1** — `npm run update-natinf` ; vérifier que `public/data/natinf.json` a `sourceTitle: "Liste Natinf_octobre2026.csv"` et un encodage correct (pas de `D‚lit`, `nature` « Délit » présent) ; lister les NATINF ajoutés/supprimés par rapport à juillet et les NATINF cités par les données de l'app (`src/data/*.json`) qui auraient disparu ou changé de nature.
- [ ] **Step 3: Workflow** — dans le job `build`, après le build v1 : `npm ci --prefix v2`, `npm test --prefix v2`, build v2 avec `VITE_BASE_PATH: /${{ github.event.repository.name }}/beta/`, puis copie de `v2/dist` vers `dist/beta` avant `upload-pages-artifact`.
- [ ] **Step 4: Version 0.11.5** — `package.json`, `package-lock.json`, `CHANGELOG.md`, `src/data/releases.json` (entrée : nomenclature NATINF octobre 2026 ; préparation de la bêta v2). README : section courte sur la bêta (adresse, données non conservées).
- [ ] **Step 5: Vérifier** — `npm test` (racine) → tout PASS ; `npm run build` → OK ; `dist/sw.js` contient `beta` dans la liste d'exclusion ; simulation locale du déploiement (build v2 avec `VITE_BASE_PATH=/GendKit/beta/`, copie dans `dist/beta`, `npx vite preview --base /GendKit/`) : `/GendKit/` sert la v1, `/GendKit/beta/` sert la bêta.
- [ ] **Step 6: Commit** — `"v0.11.5 - NATINF octobre 2026 + preparation de la beta v2"`.
- [ ] **Step 7: Montrer et attendre le feu vert** — rapport au porteur du projet (captures de la bêta en clair et en sombre, liste des changements NATINF). **Ne pas pousser** avant son « publie ».
- [ ] **Step 8: Publication (après feu vert)** — `git checkout main && git merge --ff-only v2-socle && git push origin main` ; suivre le run GitHub Actions jusqu'à `completed/success` pour ce commit ; vérifier en ligne `https://enzolf29.github.io/GendKit/data/natinf.json` (octobre 2026) et `https://enzolf29.github.io/GendKit/beta/manifest.webmanifest` (`GendKit bêta`). Indiquer au porteur du projet : mettre à jour la v1 sur son téléphone (bannière) **avant** d'ouvrir la bêta, puis l'installer depuis `/GendKit/beta/`.
