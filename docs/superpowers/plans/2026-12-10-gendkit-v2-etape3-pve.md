# GendKit v2 — Étape 3 : PVE

**But :** l'onglet PVE de la bêta devient un bloc-notes de constatation : une fiche sur un seul écran, enregistrée automatiquement, avec photos prises dans l'app, puis une aide à la ressaisie dans l'application PVE officielle.

**Spec :** `docs/superpowers/specs/2026-12-10-gendkit-v2-design.md` §5.4, §5.5, §5.8.

**Exécution :** en direct dans la session (pas d'assistants), tests lancés à chaque tâche, publication seulement après « publie ».

## Contraintes

- Base de la bêta `gendkit-beta` (Dexie) ; la base `gendkit` de l'app actuelle n'est **jamais** écrite, seulement lue.
- Hors-ligne : tout fonctionne sans réseau sauf l'adresse en toutes lettres, complétée au retour du réseau.
- Pas d'export PDF. Pas de bouton « enregistrer ».
- Intitulé officiel des infractions (pas de titre court), comme l'onglet Infractions.
- Style B clair/sombre, cibles tactiles ≥ 44 px.

## Données

```ts
interface PveFiche {
  id?: number
  createdAt: string; updatedAt: string
  heure: string                       // ISO, modifiable
  plaque: string
  natinfs: { numero: string; qualification: string }[]
  observations: string
  lieu: { lat?: number; lng?: number; accuracy?: number; capturedAt: string; adresse?: string; manuel?: boolean } | null
  reporte: Partial<Record<'infraction' | 'plaque' | 'date' | 'lieu' | 'observations', boolean>>
  statut: 'en-cours' | 'reportee'
}
interface PvePhoto { id?: number; ficheId: number; blob: Blob; createdAt: string }
```

Dexie `gendkit-beta` version 2 : ajoute `pveFiches: '++id, statut, updatedAt'` et `pvePhotos: '++id, ficheId'` (favoris inchangés).

## Tâches

### 1. Règles PVE (pur, testé) — `v2/src/lib/pve.ts`, `v2/tests/pve.test.mjs`
- `formatPlaque(saisie)` : majuscules, sans espaces ; 7 caractères au format SIV (2 lettres, 3 chiffres, 2 lettres) → `AA-123-AA` ; tout autre format (FNI, étranger) laissé tel quel en majuscules.
- `nouvelleFiche(now, position)` : heure = now, lieu repris de la dernière position (adresse si connue), statut `en-cours`, `reporte` vide.
- `champsARemplir(fiche)` : liste des champs non vides ; `estReportee(fiche)` : vrai quand tous les champs non vides sont cochés.
- `trierFiches(fiches)` : en cours d'abord (plus récente en premier), puis reportées.
- `aCompleterAdresse(fiche)` : coordonnées présentes et pas d'adresse.

### 2. Liste PVE — `v2/src/screens/PveScreen.tsx`
- Gros bouton « Nouveau PVE » : crée la fiche avec l'heure et la position de la barre du haut, puis l'ouvre.
- Fiches en cours (plaque en gros, infraction, heure, adresse), puis « Historique » repliable.
- La position est remontée au niveau de l'app (`useLocation` partagé entre la barre et le PVE).

### 3. Fiche — `v2/src/screens/PveFiche.tsx`
Un seul écran, dans l'ordre : infraction(s) → plaque → date/heure/lieu → observations → photos.
- Infraction : bouton « Ajouter une infraction » qui ouvre la recherche (même moteur, même affichage) ; plusieurs possibles, retrait par croix.
- Plaque : champ très gros, formaté à la sortie du champ.
- Date/heure et lieu modifiables ; bouton « reprendre ma position actuelle ».
- Enregistrement automatique (écriture Dexie ~400 ms après la dernière frappe, et à la fermeture).
- Ressaisie : sur chaque champ rempli, bouton « copier » et case « reporté ». Quand tout est coché, la fiche passe « reportée » (réversible en décochant).
- Supprimer la fiche : bouton en bas, avec confirmation.
- Retour téléphone : ferme la fiche (même mécanisme que la fiche infraction).

### 4. Photos dans l'app — `v2/src/components/Camera.tsx`, `v2/src/lib/photos.ts`
- Caméra intégrée (`getUserMedia`, caméra arrière) en plein écran : déclencheur, plusieurs clichés à la suite, compteur, « Terminé ».
- Compression JPEG (côté long 1600 px, qualité 0,8).
- Repli automatique sur l'appareil photo du téléphone si la caméra intégrée est refusée ou indisponible ; import depuis la galerie possible.
- Vignettes dans la fiche, agrandissement au toucher, suppression.

### 5. Adresse complétée au retour du réseau
- À l'ouverture de l'onglet PVE et à l'événement `online`, les fiches avec `aCompleterAdresse` reçoivent leur adresse (service de l'État déjà utilisé par la barre).

### 6. Reprise des PVE de l'app actuelle (lecture seule) — `v2/src/lib/v1Import.ts`, `v1Map.ts`
- `mapV1Pve(drafts, photos)` (testé) : `brouillon` → `en-cours`, `archive` → `reportee` ; `immatriculation` → `plaque` ; photos rattachées à la nouvelle fiche.
- Copie au premier lancement avec les favoris ; le bouton des Réglages devient « Recopier mes favoris et PVE depuis l'app actuelle ».

### 7. Finition
- Version bêta 2.0.0-beta.3 ; tests et build ; vérification en développement (mobile, clair et sombre) ; présentation au porteur ; publication sur « publie ».

## Hors étape
- « Envoyer vers un PVE » depuis les calculs alcool/vitesse : étape 4, avec les calculs.
- Lecture de plaque sur photo : étape 5 (essai séparé).
