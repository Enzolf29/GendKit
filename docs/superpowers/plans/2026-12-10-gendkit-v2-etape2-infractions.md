# GendKit v2 — Étape 2 : recherche d'infractions et données juridiques — Plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remplir l'onglet Infractions de la bêta : recherche qui comprend le langage du terrain, infractions courantes en premier avec leurs repères juridiques vérifiés (AF / AFD, points, rétention, suspension, immobilisation et fourrière), fiche détaillée, favoris en dossiers repris de la v1.

**Architecture:** La nomenclature (`public/data/natinf.json` racine, édition octobre 2026) est copiée dans la bêta au build. Deux fichiers de contenu propres à la v2 — `courantes.json` (titres courants, mots-clés, thèmes, rang, données juridiques sourcées) et `synonymes.json` — alimentent un index de recherche construit une fois en mémoire. Les points restent dans `src/data/points-rules.json` (racine, partagé v1/v2, lu par import relatif) ; les vérifications de cette étape profitent donc aussi à la v1. Les favoris vivent dans la base `gendkit-beta` (Dexie) et sont copiés en lecture seule depuis la base v1 `gendkit`.

**Tech Stack:** Projet `v2/` de l'étape 1 (Vite 8, React 19, TS 6, vite-plugin-pwa), Dexie 4 + dexie-react-hooks (mêmes versions que la racine), tests `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-10-gendkit-v2-design.md` (§5.3, §5.3 bis, §5.8, §2 anti-objectifs) — plan précédent : `docs/superpowers/plans/2026-12-10-gendkit-v2-etape1-socle.md`.

## Global Constraints

- Texte visible en français ; style B et variables CSS de `v2/src/styles/tokens.css` (étape 1) ; zones tactiles ≥ 44 px ; icônes SVG en traits.
- **Aucune donnée juridique sans source.** Chaque valeur (montant, points, rétention, suspension, immobilisation, fourrière) porte un identifiant de source pointant vers un article Légifrance (URL `https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI…` ou `…/loda/id/…`) en vigueur au 10/12/2026, lu par l'implémenteur. Une valeur non vérifiable reste `null` et **n'est pas affichée**. Montants en euros entiers.
- Nomenclature de référence : « Liste Natinf_octobre2026.csv » (17 239 entrées). Tout NATINF cité doit exister dans cette édition avec la nature attendue.
- Isolation bêta (étape 1) : base `gendkit-beta`, préfixe `gk2-` ; la base v1 `gendkit` n'est **ouverte qu'en lecture**, connexion fermée aussitôt la copie faite, et n'est **jamais créée** si elle n'existe pas.
- Hors-ligne : toutes les données nécessaires à la recherche sont précachées (la nomenclature ~4 Mo comprise : `maximumFileSizeToCacheInBytes` 8 Mo déjà réglé).
- Rien n'est poussé sur `main` sans le « publie » explicite du porteur du projet. Branche locale `v2-etape2`. Démonstration en dev, écran 375×812, clair et sombre.
- Le porteur du projet **relit les données juridiques** (document de revue, Task 12) avant publication.

## Review Focus

1. **Fautes de frappe, pluriels, accents manquants** (« telephonne », « feux rouges », « permi », « alcolemie ») → la bonne infraction reste dans les 3 premiers. (Test : Task 3, `search tolère les fautes`.)
2. **Requête très courte ou vide de sens** (« a », « de », « - ») → aucune erreur, liste vide ou courantes, réponse immédiate. (Test : Task 3, `requêtes dégénérées`.)
3. **Requête très large** (« vehicule », « conduite ») → au plus 50 résultats, les infractions courantes en tête. (Test : Task 3, `requête large`.)
4. **Premier lancement hors réseau ou nomenclature indisponible** → message clair « Nomenclature indisponible, reconnectez-vous une fois » et bouton Réessayer, pas d'écran blanc. (Test : Task 1, `loadNatinf échec` ; vérification dev réseau coupé.)
5. **Favori v1 dont le NATINF n'existe plus dans l'édition d'octobre** → conservé, affiché avec l'intitulé mémorisé et la mention « absent de la nomenclature en vigueur ». (Test : Task 11, `favori orphelin conservé`.)

---

### Task 1 : Données de base dans la bêta (nomenclature, points, amendes par classe, observations)

**Files:**
- Create: `v2/scripts/sync-data.mjs`, `v2/src/lib/types.ts`, `v2/src/lib/natinfData.ts`, `v2/src/lib/legal.ts`, `v2/tests/data.test.mjs`
- Modify: `v2/package.json` (scripts `predev`, `prebuild` → `node scripts/sync-data.mjs`), `v2/vite.config.ts` (`server.fs.allow: ['..']`), `.gitignore` (ajouter `v2/public/data/`)

**Interfaces:**
- Produces (`types.ts`): `NatinfEntry { numero: string; nature: string; qualification: string; definiePar: string; reprimeePar: string }` ; `Source { label: string; url: string }`.
- Produces (`natinfData.ts`): `normalize(s: string): string` (minuscules, sans accents, `'` `’` `-` `/` → espace, espaces multiples réduits) ; `loadNatinf(fetchFn?: typeof fetch, url?: string): Promise<NatinfEntry[]>` (défaut `${import.meta.env.BASE_URL}data/natinf.json`, rejette avec `Error('Nomenclature indisponible')` sur échec réseau ou statut non 2xx) ; `useNatinf(): { status: 'loading' | 'ready' | 'error'; entries: NatinfEntry[]; byNumero: Map<string, NatinfEntry>; retry(): void }` ; `natureShort(nature: string): string` (« Contravention de classe 4 » → « 4e classe », « 1re classe » pour la 1re ; autres natures inchangées).
- Produces (`legal.ts`, lit `../../src/data/points-rules.json`, `amendes-classes.json`, `observations.json` par import JSON) : `getPoints(entry: NatinfEntry): { points: number; source: Source; note?: string } | undefined` (même règle que `src/lib/points.ts` v1, y compris « REDEVABLE DE L'AMENDE » + `ART.L.121-3` → 0 point) ; `getAmendeClasse(nature: string): { minoree: number | null; forfaitaire: number; majoree: number } | { note: string } | undefined` ; `getObservation(numero: string): string | undefined`.

- [ ] **Step 1: Créer la branche** — `git checkout -b v2-etape2` ; `npm --prefix v2 install dexie@^4.4.5 dexie-react-hooks@^4.4.0`.
- [ ] **Step 2: Tests qui échouent** — `v2/tests/data.test.mjs` :

```js
test('normalize', () => {
  assert.equal(normalize("Défaut d'assurance"), 'defaut d assurance')
  assert.equal(normalize('  Téléphone–tenu  '), 'telephone tenu')
})
test('natureShort', () => {
  assert.equal(natureShort('Contravention de classe 1'), '1re classe')
  assert.equal(natureShort('Contravention de classe 4'), '4e classe')
  assert.equal(natureShort('Délit'), 'Délit')
})
test('loadNatinf lit la nomenclature', async () => {
  const fake = async () => new Response(JSON.stringify({ infractions: [{ numero: '23800', nature: 'Contravention de classe 4', qualification: 'X', definiePar: '', reprimeePar: '' }] }))
  assert.equal((await loadNatinf(fake, 'x'))[0].numero, '23800')
})
test('loadNatinf échec → erreur claire', async () => {
  await assert.rejects(loadNatinf(async () => { throw new TypeError('offline') }, 'x'), /Nomenclature indisponible/)
  await assert.rejects(loadNatinf(async () => new Response('', { status: 404 }), 'x'), /Nomenclature indisponible/)
})
test('Points et amendes repris de la v1', () => {
  const e = { numero: '23800', nature: 'Contravention de classe 4', qualification: "USAGE D'UN TELEPHONE TENU EN MAIN PAR LE CONDUCTEUR D'UN VEHICULE EN CIRCULATION", definiePar: '', reprimeePar: '' }
  assert.equal(getPoints(e)?.points, 3)
  assert.deepEqual(getAmendeClasse('Contravention de classe 4'), { minoree: 90, forfaitaire: 135, majoree: 375 })
  assert.match(getAmendeClasse('Contravention de classe 5').note, /Pas d'amende forfaitaire/)
  assert.equal(getPoints({ ...e, numero: '99999', qualification: "REDEVABLE DE L'AMENDE X", definiePar: 'ART.L.121-3 C.ROUTE' })?.points, 0)
})
```

- [ ] **Step 3: Lancer** `npm --prefix v2 test` → FAIL (modules absents).
- [ ] **Step 4: Implémenter** `sync-data.mjs` (copie `../public/data/natinf.json` → `public/data/natinf.json`, crée le dossier), puis `types.ts`, `natinfData.ts`, `legal.ts` selon Interfaces. Vérifier dans la v1 que 23800 vaut bien 3 points dans `points-rules.json` ; sinon corriger le test sur la valeur v1 (la v1 fait foi).
- [ ] **Step 5: Lancer** les tests → PASS ; `npm --prefix v2 run build` → `dist/data/natinf.json` présent et listé dans `dist/sw.js`.
- [ ] **Step 6: Commit** — `"v2: nomenclature, points et amendes dans la beta"`.

### Task 2 : Format des infractions courantes et des synonymes, avec garde-fous

**Files:**
- Create: `v2/src/data/courantes.json`, `v2/src/data/synonymes.json`, `v2/src/lib/courantes.ts`, `v2/tests/courantes.test.mjs`

**Interfaces:**
- Produces (`courantes.ts`, types et accès) :
  - `ThemeId = 'vitesse' | 'alcool-stup' | 'telephone-equipements' | 'signalisation' | 'papiers' | 'stationnement' | 'deux-roues-edpm' | 'comportements' | 'ordre-public'`, libellés : Vitesse ; Alcool et stupéfiants ; Téléphone, ceinture, équipements ; Feux, stop, priorités ; Permis, assurance, papiers ; Stationnement ; Deux-roues et trottinettes ; Comportements dangereux ; Ordre public.
  - `Amende = { type: 'AF'; minoree: number | null; forfaitaire: number; majoree: number; source: string } | { type: 'AFD'; minoree: number; forfaitaire: number; majoree: number; exclusions?: string; source: string } | { type: 'aucune'; precision: string; source: string }`
  - `Mesure = { possible: boolean; precision?: string; source: string }` (rétention)
  - `Suspension = { texte: string; source: string }`
  - `Immobilisation = { possible: boolean; provisoire: boolean; fourriere: boolean; precision?: string; source: string }`
  - `Courante = { natinf: string; titre: string; theme: ThemeId; rang: number; motsCles: string[]; amende: Amende | null; retention: Mesure | null; suspension: Suspension | null; immobilisation: Immobilisation | null; note?: string }`
  - `COURANTES: Courante[]`, `THEMES: { id: ThemeId; label: string }[]`, `SOURCES: Record<string, Source>`, `getCourante(numero: string): Courante | undefined`, `SYNONYMES: Record<string, string[]>` (clé : expression terrain normalisée, une ou plusieurs mots ; valeurs : termes officiels normalisés).
- Format de `courantes.json` : `{ "edition": "Liste Natinf_octobre2026.csv", "updatedAt": "AAAA-MM-JJ", "sources": { "<id>": { "label", "url" } }, "entries": [Courante…] }`.

- [ ] **Step 1: Tests qui échouent** — `v2/tests/courantes.test.mjs` (lit aussi `../../public/data/natinf.json`), un test par règle :
  - chaque `natinf` existe dans l'édition et n'apparaît qu'une fois ; `rang` entiers ≥ 1 uniques ; `theme` ∈ `THEMES` ; `titre` non vide, ≤ 60 caractères ; `motsCles` normalisés (`normalize(m) === m`).
  - chaque champ juridique non nul a une `source` présente dans `sources`, dont l'URL commence par `https://www.legifrance.gouv.fr/`.
  - `amende.type === 'AF'` seulement pour les contraventions de classe 1 à 4, montants égaux à `getAmendeClasse(nature)` (minorée `null` permise pour la 1re classe) ; `'AFD'` seulement pour un `Délit`, `minoree < forfaitaire < majoree` ; contravention de 5e classe ⇒ `amende` `null` ou `'aucune'`.
  - `immobilisation.provisoire` ou `.fourriere` vrai ⇒ `possible` vrai.
  - les clés et valeurs de `SYNONYMES` sont normalisées ; aucune valeur vide.
- [ ] **Step 2: Lancer** → FAIL.
- [ ] **Step 3: Contenu de départ** — `courantes.json` avec 5 entrées sans données juridiques (champs `null`) : 23800 « Téléphone tenu en main en conduisant » (telephone-equipements), 210 « Feu rouge non respecté » (signalisation), 203 « Stop non respecté » (signalisation), 6163 « Défaut d'assurance » (papiers), 12522 « Voiture sans contrôle technique » (papiers) ; `synonymes.json` avec au moins : `portable`, `smartphone`, `gsm` → `telephone` ; `stup`, `cannabis`, `shit`, `beuh`, `drogue` → `stupefiant` ; `bourre`, `alcoolemie`, `alcolemie` → `alcool` ; `feu grille`, `feu rouge grille` → `feu rouge` ; `ct` → `controle technique` ; `plaque` → `immatriculation` ; `trottinette`, `trottinette electrique` → `engin de deplacement personnel motorise` ; `sans permis` → `sans permis de conduire` ; `volant` → `conduisant`, `conducteur`, `conduite` (aucun intitulé officiel ne contient « volant »). Implémenter `courantes.ts`.
- [ ] **Step 4: Lancer** → PASS.
- [ ] **Step 5: Commit** — `"v2: format des infractions courantes et synonymes"`.

### Task 3 : Moteur de recherche

**Files:**
- Create: `v2/src/lib/search.ts`, `v2/tests/search.test.mjs`

**Interfaces:**
- Consumes: `NatinfEntry`, `normalize` (Task 1) ; `Courante`, `SYNONYMES` (Task 2).
- Produces: `SearchResult = { entry: NatinfEntry; courante?: Courante }` ; `buildIndex(entries: NatinfEntry[], courantes: Courante[], synonymes: Record<string, string[]>): SearchIndex` ; `search(index: SearchIndex, query: string, limit?: number): SearchResult[]` (défaut 50) ; `listCourantes(index: SearchIndex, theme?: ThemeId): SearchResult[]` (triées par `rang`).
- Règles fixées : requête numérique → NATINF commençant par ces chiffres, le numéro exact en premier, puis les courantes, puis ordre numérique. Requête texte → mots vides ignorés (`de du des la le les l d un une en a au aux et par pour sur dans avec`), expressions de `SYNONYMES` remplacées par leurs alternatives (une expression est satisfaite si **l'une** de ses alternatives correspond ; une alternative de plusieurs mots correspond si tous ses mots correspondent ; le mot d'origine reste lui-même une alternative), chaque mot doit correspondre par **début de mot** au titre, aux mots-clés ou à l'intitulé officiel. Classement : courantes avant le reste ; à l'intérieur, correspondance dans le titre > mots-clés > intitulé, puis `rang`, puis intitulé le plus court. Pluriel : un `s` ou `x` final est toujours ignoré, dans la requête comme dans l'index, pour les mots de 4 lettres ou plus (« feux rouges » = « feu rouge » ; deux intitulés officiels contiennent « FEUX ROUGES », il faut que 210 passe quand même grâce à son titre courant). Tolérance aux fautes : si aucun résultat, réessayer en acceptant pour chaque mot de 5 lettres ou plus une erreur (insertion, suppression, substitution ou inversion). L'index normalise tout une fois à la construction (aucune normalisation par entrée pendant la recherche).

- [ ] **Step 1: Tests qui échouent** — `v2/tests/search.test.mjs` sur le vrai dataset et les vrais `courantes`/`synonymes` :

```js
const top = (q, n = 1) => search(index, q).slice(0, n).map((r) => r.entry.numero)
test('langage du terrain', () => {
  assert.equal(top('portable')[0], '23800')
  assert.equal(top('telephone au volant')[0], '23800')
  assert.equal(top('feu grillé')[0], '210')
  assert.equal(top('stop')[0], '203')
  assert.ok(top('sans assurance', 3).includes('6163'))
  assert.ok(top('ct', 3).includes('12522'))
})
test('numéro NATINF', () => {
  assert.equal(top('23800')[0], '23800')
  assert.ok(search(index, '238').every((r) => r.entry.numero.startsWith('238')))
})
test('search tolère les fautes', () => {
  assert.ok(top('telephonne', 3).includes('23800'))
  assert.ok(top('feux rouges', 3).includes('210'))
})
test('requêtes dégénérées', () => {
  for (const q of ['', ' ', 'a', 'de', '-', "l'"]) assert.doesNotThrow(() => search(index, q))
  assert.deepEqual(search(index, ''), [])
})
test('requête large', () => {
  const r = search(index, 'vehicule')
  assert.ok(r.length <= 50)
  assert.ok(r[0].courante, 'une courante en tête')
})
test('Chaque courante se retrouve par son titre et ses mots-clés', () => {
  for (const c of COURANTES) {
    assert.ok(top(c.titre, 3).includes(c.natinf), c.titre)
    for (const m of c.motsCles) assert.ok(top(m, 10).includes(c.natinf), `${c.natinf} « ${m} »`)
  }
})
```

- [ ] **Step 2: Lancer** → FAIL.
- [ ] **Step 3: Implémenter** `search.ts` selon les règles fixées.
- [ ] **Step 4: Lancer** → PASS. Mesurer une fois (hors test) : 100 recherches variées sur le dataset complet en moins de 1 s sous Node ; sinon optimiser avant de continuer.
- [ ] **Step 5: Commit** — `"v2: moteur de recherche"`.

### Tasks 4 à 8 : Contenu juridique par thèmes

Une même procédure pour chaque tâche ; seuls les thèmes changent. **Files:** Modify `v2/src/data/courantes.json`, `v2/src/data/synonymes.json` (et `src/data/points-rules.json` racine pour la Task 8). **Test:** `npm --prefix v2 test` (les garde-fous de la Task 2 et le test « Chaque courante se retrouve… » de la Task 3 couvrent chaque ajout).

Procédure :
- [ ] **Step 1: Choisir les infractions** du thème réellement constatées en patrouille (ordre de grandeur indiqué), retrouver leur NATINF dans l'édition d'octobre 2026 (recherche dans `public/data/natinf.json` sur l'intitulé officiel), fixer `titre` (langage courant, ≤ 60 car.), `motsCles` (mots du terrain, argot compris), `rang` (fréquence estimée sur le terrain ; 1 = la plus fréquente, numérotation globale continue entre les tâches).
- [ ] **Step 2: Vérifier chaque donnée juridique sur Légifrance** (article en vigueur au 10/12/2026, lu par un agent `web-fetch` si besoin) : type d'amende et montants (AF : `getAmendeClasse` ; AFD : article qui la prévoit, montants minorée/forfaitaire/majorée et exclusions utiles), rétention (L224-1 C. route et suivants), suspension (durée maximale, administrative/judiciaire), immobilisation, immobilisation provisoire et fourrière (L325-1 et suivants, L325-1-2, R325-…). Ajouter chaque article à `sources`. Ce qui n'est pas confirmé reste `null`.
- [ ] **Step 3: Ajouter les synonymes** utiles au thème.
- [ ] **Step 4: Lancer** `npm --prefix v2 test` → PASS (corriger les données, jamais les garde-fous).
- [ ] **Step 5: Commit** — `"v2: contenu <thèmes>"`.

| Task | Thèmes | Ordre de grandeur |
|---|---|---|
| 4 | Vitesse ; Alcool et stupéfiants (route, usage de stupéfiants, ivresse publique manifeste) | 30–40 |
| 5 | Téléphone, ceinture, équipements ; Feux, stop, priorités | 30–40 |
| 6 | Permis, assurance, papiers (dont SIV, contrôle technique, plaques) ; Stationnement | 30–40 |
| 7 | Deux-roues et trottinettes (dont les 12 NATINF de la fiche mémo EDPM) ; Comportements dangereux (refus d'obtempérer, délit de fuite, rodéos dont 40250/40251) ; Ordre public (outrage, rébellion, armes, IPM si non traitée en Task 4) | 40–60 |
| 8 | **Points** : vérifier sur Légifrance les 46 NATINF de source « onisr » de `src/data/points-rules.json` (remplacer la source par l'article, corriger ou retirer le NATINF si non confirmé) et ajouter les points des nouveaux NATINF d'octobre 2026 cités par les courantes (40246–40249, 40250, 40251, 40275, 40276) ; mettre à jour `updatedAt` ; `npm test` **racine** et `npm --prefix v2 test` → PASS | — |

La Task 8 modifie une donnée de la v1 : elle entraînera une version v1 0.11.6 (Task 12).

### Task 9 : Écran Infractions (recherche, résultats, courantes par thème)

**Files:**
- Create: `v2/src/components/SearchField.tsx`, `v2/src/components/ResultCard.tsx`, `v2/src/components/ResultRow.tsx`, `v2/src/components/ThemeChips.tsx`, `v2/src/lib/badges.ts`, `v2/tests/badges.test.mjs`, `v2/src/styles/infractions.css`
- Modify: `v2/src/screens/InfractionsScreen.tsx`

**Interfaces:**
- Consumes: `useNatinf` (T1), `buildIndex`/`search`/`listCourantes` (T3), `getPoints`/`getAmendeClasse` (T1), `Courante` (T2).
- Produces (`badges.ts`): `Badge = { kind: 'points' | 'amende' | 'retention' | 'immobilisation'; valeur: string; libelle: string; ton: 'danger' | 'neutre' }` ; `badgesFor(entry: NatinfEntry, courante?: Courante): Badge[]` — dans cet ordre, uniquement les données présentes : points (« −3 » / « points », ton danger ; 0 point → « 0 » / « point ») ; amende (AF : « 135 € » / « forfaitaire » ; AFD : « 800 € » / « AFD » ; `aucune` → pas de repère) ; rétention si `possible` (« Possible » / « rétention ») ; immobilisation si `possible` (« Possible » / « immobilisation », « provisoire » ajouté au libellé si `provisoire`). Sans courante : seulement les points.
- État de l'écran persistant : requête (clé `infractions-query`), thème choisi (clé `infractions-theme`). L'ouverture d'une fiche est fournie par la Task 10 via `onOpen(numero: string)`.

- [ ] **Step 1: Test qui échoue** — `v2/tests/badges.test.mjs` : une courante AF 4e classe avec rétention et immobilisation provisoire donne 4 repères dans l'ordre points, amende, rétention, immobilisation avec les valeurs ci-dessus ; une courante AFD donne « 800 € » / « AFD » ; une entrée sans courante ni points donne `[]` ; une donnée `null` ne produit aucun repère.
- [ ] **Step 2: Lancer** → FAIL. **Step 3: Implémenter** `badges.ts` → PASS.
- [ ] **Step 4: Écran** selon la maquette B : champ de recherche (`type="search"`, `enterKeyHint="search"`, `autoFocus`, bouton effacer), sous lequel : requête vide → puces de thèmes (`ThemeChips`, « Toutes » + `THEMES`) et liste des courantes du thème (`ResultRow`) ; requête non vide → premier résultat en `ResultCard` (NATINF, badge de classe `natureShort`, titre courant ou intitulé officiel, intitulé officiel en petit, grille de repères `badgesFor`), suivants en `ResultRow` (NATINF, badge, titre ou intitulé tronqué à 2 lignes, repère points s'il existe) ; aucun résultat → « Aucune infraction trouvée. Essayez un autre mot ou le numéro NATINF. » ; `useNatinf` en chargement → squelette ; en erreur → message du Review Focus 4 + bouton Réessayer. Recherche relancée à chaque frappe (sans délai artificiel si < 16 ms, sinon `useDeferredValue`).
- [ ] **Step 5: Vérification en dev** (375×812, clair et sombre) : « portable », « 23800 », « feu grillé », « vehicule », thème Vitesse ; réseau coupé au premier chargement (vider le cache) → message et Réessayer. Captures.
- [ ] **Step 6: Commit** — `"v2: ecran Infractions"`.

### Task 10 : Fiche détaillée d'une infraction

**Files:**
- Create: `v2/src/screens/InfractionDetail.tsx`, `v2/src/lib/detail.ts`, `v2/tests/detail.test.mjs`
- Modify: `v2/src/App.tsx` (ouverture en plein écran au-dessus des onglets, fermeture par retour + bouton retour du téléphone, comme les Réglages de l'étape 1), `v2/src/screens/InfractionsScreen.tsx` (`onOpen`)

**Interfaces:**
- Consumes: `getPoints`, `getAmendeClasse`, `getObservation` (T1), `getCourante`, `SOURCES` (T2), favoris (T11 branche le bouton étoile ; en T10 l'étoile est absente).
- Produces (`detail.ts`): `SanctionLine = { titre: string; texte: string; source?: Source }` ; `sanctionsFor(entry: NatinfEntry, courante?: Courante): SanctionLine[]` — dans cet ordre : Amende (AF : « Minorée 90 € · Forfaitaire 135 € · Majorée 375 € » ; AFD : idem + exclusions ; `aucune` : précision ; sans courante, contravention 1–4 : montants de classe avec le texte « Barème de la classe — l'éligibilité à l'amende forfaitaire n'a pas été vérifiée pour ce NATINF », 5e classe : note de classe), Retrait de points (`getPoints` : « 3 points » / « Aucun retrait de points » + note), Rétention du permis, Suspension, Immobilisation (« Immobilisation possible », « dont immobilisation provisoire », « mise en fourrière possible », précision). Lignes absentes quand la donnée est absente.
- Contenu de l'écran : NATINF, badge de classe, titre courant, intitulé officiel, section Sanctions (`sanctionsFor`, chaque ligne avec son lien source ouvrant Légifrance dans un nouvel onglet), section Observations (`getObservation`), section Textes (« Défini par », « Réprimé par »).

- [ ] **Step 1: Test qui échoue** — `v2/tests/detail.test.mjs` : courante AF → première ligne « Amende » avec le texte exact ci-dessus ; entrée non courante de 4e classe → texte de barème de classe avec l'avertissement ; 5e classe non courante → note « Pas d'amende forfaitaire… » ; 23800 → ligne « Retrait de points » « 3 points » ; aucune ligne pour une donnée `null`.
- [ ] **Step 2: Lancer** → FAIL. **Step 3: Implémenter** `detail.ts` puis l'écran → PASS.
- [ ] **Step 4: Vérification en dev** : ouvrir 23800 depuis la recherche, liens sources, bouton retour du téléphone (`history.back()`), clair/sombre. Captures.
- [ ] **Step 5: Commit** — `"v2: fiche detaillee"`.

### Task 11 : Favoris en dossiers et reprise depuis la v1

**Files:**
- Create: `v2/src/lib/db.ts`, `v2/src/lib/favorites.ts`, `v2/src/lib/v1Import.ts`, `v2/src/components/FavoritesView.tsx`, `v2/tests/favorites.test.mjs`
- Modify: `v2/src/screens/InfractionsScreen.tsx` (bascule « Rechercher | Favoris » sous le titre), `v2/src/screens/InfractionDetail.tsx` (étoile + choix du dossier), `v2/src/screens/ReglagesScreen.tsx` (bouton « Recopier mes favoris depuis l'app actuelle »), `v2/src/App.tsx` (copie automatique au premier lancement)

**Interfaces:**
- Produces (`db.ts`): base Dexie `DB_NAME` (`gendkit-beta`), version 1 : `favoriteFolders: '++id, name'`, `favorites: '++id, &natinf, folderId'` ; types `FavoriteFolder { id?: number; name: string; createdAt: string }`, `Favorite { id?: number; natinf: string; qualification: string; folderId: number | null; addedAt: string }` (mêmes champs que la v1).
- Produces (`favorites.ts`): `createFolder(name: string): Promise<number>`, `deleteFolder(id: number): Promise<void>` (les favoris repassent « Sans dossier »), `toggleFavorite(entry: NatinfEntry): Promise<boolean>` (renvoie le nouvel état), `setFavoriteFolder(natinf: string, folderId: number | null): Promise<void>`, `groupFavorites(folders: FavoriteFolder[], favorites: Favorite[]): { folder: FavoriteFolder | null; items: Favorite[] }[]` (dossiers par ordre alphabétique `localeCompare('fr', { sensitivity: 'base', numeric: true })`, dossiers vides inclus, « Sans dossier » en dernier et seulement s'il a des éléments, éléments triés par numéro NATINF croissant).
- Produces (`v1Import.ts`): `mapV1Favorites(folders: FavoriteFolder[], favorites: Favorite[]): { folders: FavoriteFolder[]; favorites: Favorite[] }` (renumérote les dossiers, remappe `folderId`, dédoublonne par `natinf` en gardant le plus ancien, sans `id`) ; `readV1Favorites(): Promise<{ folders; favorites } | null>` (IndexedDB brut : `indexedDB.databases()` doit lister `gendkit`, sinon `null` sans rien ouvrir ; ouverture sans numéro de version, transaction `readonly` sur `favoriteFolders` et `favorites`, `db.close()` dans tous les cas ; magasin absent → `null`) ; `importFromV1(): Promise<'copie' | 'rien'>` (remplace entièrement les favoris de la bêta) ; copie automatique une seule fois (clé `v1-import-done`).
- Favori orphelin : dans `FavoritesView`, un favori dont le NATINF est absent de `byNumero` s'affiche avec sa `qualification` mémorisée et la mention « absent de la nomenclature en vigueur ».

- [ ] **Step 1: Tests qui échouent** — `v2/tests/favorites.test.mjs` : `groupFavorites` (ordre « Alcool, Bateau, école, Zone rurale, Sans dossier », éléments 41, 1247, 13322, 33362, dossier vide présent, « Sans dossier » absent s'il est vide) ; `mapV1Favorites` (folderId remappés vers les nouveaux index, doublon de `natinf` réduit au plus ancien, favori orphelin `natinf: '99999'` conservé avec sa qualification).
- [ ] **Step 2: Lancer** → FAIL. **Step 3: Implémenter** → PASS.
- [ ] **Step 4: Vérification en dev** : créer la base v1 `gendkit` (version Dexie 2, mêmes tables) avec 2 dossiers et 3 favoris dont un orphelin dans le navigateur de test, lancer la bêta → favoris copiés, base `gendkit` inchangée (même nombre d'enregistrements, version toujours 20) ; sans base v1 → `indexedDB.databases()` ne liste toujours pas `gendkit` après lancement ; ajout/retrait d'étoile, changement de dossier, suppression de dossier. Nettoyer les bases de test.
- [ ] **Step 5: Commit** — `"v2: favoris et reprise depuis la v1"`.

### Task 12 : Document de revue, versions et publication

**Files:**
- Create: `v2/scripts/export-revue.mjs`, `docs/revue/2026-12-etape2-donnees-juridiques.md` (généré)
- Modify: `v2/package.json` (version `2.0.0-beta.2`), si la Task 8 a modifié `points-rules.json` : `package.json`, `package-lock.json`, `CHANGELOG.md`, `src/data/releases.json` racine (v1 `0.11.6`)

- [ ] **Step 1: Document de revue** — `export-revue.mjs` produit un tableau Markdown par thème : rang, NATINF, titre courant, intitulé officiel, amende, points, rétention, suspension, immobilisation, sources (liens), puis la liste des changements de `points-rules.json` (NATINF, avant → après, source). Lancer `node v2/scripts/export-revue.mjs`.
- [ ] **Step 2: Versions** — bêta `2.0.0-beta.2` ; v1 `0.11.6` si les points ont changé (entrée CHANGELOG/releases : « Points vérifiés sur Légifrance pour N infractions, corrections : … »). `npm test` racine et `npm --prefix v2 test` → PASS ; builds racine et bêta OK (`MSYS_NO_PATHCONV=1` sous Git Bash).
- [ ] **Step 3: Commit** — `"v2 beta.2 - recherche d'infractions et donnees juridiques"`.
- [ ] **Step 4: Relecture et feu vert** — revue finale de branche (agent relecteur), corrections, puis présenter au porteur du projet le document de revue et les captures. **Attendre sa validation des données et son « publie ».**
- [ ] **Step 5: Publication** — `git checkout main && git merge --ff-only v2-etape2 && git push origin main` ; suivre le run GitHub Actions jusqu'à `completed/success` ; vérifier en ligne `GendKit/beta/data/natinf.json` et la version de la bêta ; v1 0.11.6 si concernée.
