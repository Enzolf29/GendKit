# GendKit v2 — Étape 4 : Calculs et Mémos

**But :** remplir les onglets Calculs (alcool, vitesse) et Mémos de la bêta, avec les mêmes règles que l'app actuelle, remises en forme dans le style B, et l'envoi d'un résultat vers un nouveau PVE.

**Spec :** docs/superpowers/specs/2026-12-10-gendkit-v2-design.md

**Exécution :** en direct, sans assistants ; tests lancés à chaque tâche (`npm --prefix v2 test`), build bêta avant publication.

## Contraintes

- Les règles de calcul ne changent pas : la bêta lit les mêmes fichiers que l'app actuelle (`src/data/alcohol-brackets.json`, `src/data/speed-brackets.json`, `src/data/memos.json`), comme elle le fait déjà pour les points.
- Partout, l'intitulé officiel complet de la nomenclature (pas de titre court).
- Le résultat affiche les mêmes repères que la recherche (amende, points, rétention, immobilisation) en reprenant les fiches des infractions courantes, et ouvre la fiche détaillée.
- Pas de suspension affichée.
- Rien n'est publié sans le feu vert.

## Tâche 1 — Logique de calcul dans la bêta

- `v2/src/lib/alcool.ts` : `evaluerAlcool(mesure: number)` → { mesurée, marge, libellé de marge, retenue, palier (NATINF) | null }. Même marge que la v1 (0,032 mg/L sous 0,400 ; 8 % jusqu'à 2,000 ; 30 % au-delà), arrondi au millième.
- `v2/src/lib/vitesse.ts` : `evaluerVitesse(relevee, limite, appareil: 'fixe' | 'mobile', recidive: boolean)` → { relevée, marge, retenue, excès, palier | null }. Même marge (5 km/h ou 5 % fixe, 10 km/h ou 10 % mobile, seuil 100 km/h) ; pas d'infraction si la retenue ne dépasse pas la limite ; récidive ≥ 50 km/h → 22037.
- Tests `v2/tests/calculs.test.mjs` : 0,35 → 0,318 → 13322 ; 0,45 → 0,414 → 1247 ; 0,26 → 0,228 → aucun ; 2,5 → 1,75 → 1247 ; vitesse 78 en 50 fixe → 73, excès 23 → 11302 ; 56 en 50 fixe → 51, excès 1 → 35273 ; 55 en 50 fixe → aucun ; 140 en 90 mobile → 126, excès 36 → 11301 ; 160 en 90 fixe, récidive → 152, 22037 ; chaque NATINF de palier existe dans la nomenclature d'octobre.

## Tâche 2 — Envoyer vers un PVE

- `v2/src/lib/pve.ts` : `ficheDepuisCalcul(now, position, natinf {numero, qualification}, observation)` → fiche « en cours » avec l'infraction et l'observation déjà remplies.
- Test : la fiche contient l'infraction et le texte (ex. « Alcoolémie mesurée 0,350 mg/L – retenue 0,318 mg/L après marge de l'éthylomètre »).
- Dans App : un appui sur « Envoyer vers un PVE » crée la fiche, bascule sur l'onglet PVE et l'ouvre directement.

## Tâche 3 — Écran Calculs

- Sélecteur en haut : Alcool / Vitesse (mémorisé).
- **Alcool** : grand champ « valeur mesurée (mg/L) », résultat calculé en direct (sans bouton « Calculer ») : valeur retenue en gros, détail mesurée − marge, puis la carte de l'infraction (intitulé officiel + repères), boutons « Voir la fiche » et « Envoyer vers un PVE ».
  En dessous : seuils renforcés 0,10 mg/L (probatoire, apprentissage, transport en commun, EAD) — mis en avant quand la valeur retenue atteint 0,10 — et cas particuliers (ivresse manifeste, refus de vérification, refus après accident), chacun ouvrable et envoyable vers un PVE.
- **Vitesse** : choix radar fixe / mobile-embarqué, limite en boutons rapides (30, 50, 70, 80, 90, 110, 130) + saisie libre, vitesse relevée en grand champ, case récidive ; même présentation du résultat.
- Les rappels de marge (textes de référence) en pied d'écran.

## Tâche 4 — Écran Mémos

- Liste des fiches mémo (pour l'instant : EDPM – Trottinettes), puis la fiche : Obligations / Interdictions / Exceptions avec icônes et couleurs du thème, puis la liste des NATINF avec l'intitulé officiel complet et les repères ; un appui ouvre la fiche détaillée.
- Le mémo EDPM est déjà corrigé (33352 en 4e classe, ligne « casque mineurs » retirée). La ligne « GHV de nuit ou visibilité insuffisante » est confirmée par la nomenclature (NATINF 33361) : elle reste.

## Tâche 5 — Vérification et publication

- Tests et build bêta ; essai en local, clair et sombre, format téléphone ; version 2.0.0-beta.4.
- Publication uniquement sur feu vert.
