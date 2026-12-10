# Journal des versions - GendKit

## 0.11.6 - 2026-12-10

- **Points de permis revérifiés** : les 46 infractions dont les points venaient du référentiel ONISR ont été recoupées une à une avec leur article réprimant en vigueur (décembre 2026) ; toutes concordent.
- **Conduite en ayant manifestement fait usage de stupéfiants** (NATINF 40246 à 40249) : retrait de 6 points désormais affiché.
- **Fiche mémo trottinette (EDPM)** : la circulation de front (33352) est une contravention de 4e classe, et non de 2e ; suppression de la mention « casque obligatoire pour les mineurs », que le code ne prévoit pas (le casque n'est exigé que hors agglomération, sur autorisation).

## 0.11.5 - 2026-12-10

- **Nomenclature NATINF d'octobre 2026** (17 239 infractions, contre 17 163 en juillet) : 113 ajouts, dont la conduite en ayant manifestement fait usage de stupéfiants (NATINF 40246 à 40249), l'organisation ou la participation à un rassemblement de type rodéo motorisé (40250, 40251), la fausse déclaration ou le maintien en circulation lié au SIV (40275, 40276) ; 37 suppressions. Aucune infraction utilisée par l'app (barèmes, points, observations, mémos) n'a été supprimée ni requalifiée.
- Préparation de la bêta de la nouvelle GendKit, servie à part sous /GendKit/beta/ : l'app actuelle ne l'intercepte plus.

## 0.11.4 - 2026-10-03

- **Sous-catégories de recherche classées par ordre alphabétique** (par exemple dans Code de la route : Accidents et fuite, Âge minimum de conduite, Alcool et stupéfiants, Amende du titulaire...), à tous les niveaux. « Autres » reste toujours en dernier.
- **Favoris** : les dossiers sont classés par ordre alphabétique (« Sans dossier » en dernier) et, dans chaque dossier, les infractions sont triées par numéro NATINF croissant.

## 0.11.3 - 2026-10-03

- **Correctif de classement** : le maintien en circulation d'un véhicule léger sans contrôle technique (NATINF 12522 voiture, 12523 utilitaire) n'apparaissait pas dans « Code de la route › Équipement et contrôle du véhicule › Contrôle technique » : il était rangé en « Poids Lourds » à cause du mot « PTAC », que portent aussi les véhicules de PTAC inférieur à 3,5 tonnes. Le classement distingue désormais PTAC supérieur et inférieur à 3,5 tonnes.
- Toutes les infractions « sans contrôle technique » ou « sans visite technique » (taxis, transports sanitaires, voitures de remise, deux-roues, petit train routier...) sont regroupées sous une rubrique « Contrôle technique » par mode de transport.
- 68 infractions mieux rangées au total : véhicules légers sortis de « Poids Lourds », surcharges de poids sorties de « Dépassement », ventes de véhicules rangées en Consommation, véhicules de plus de 3,5 tonnes rangés en Poids Lourds.
- **Favoris** : un dossier ouvert affiche la même liste que les résultats de recherche (numéro, nature, intitulé). Un toucher ouvre la fiche détaillée, où l'étoile et le sélecteur « Dossier » permettent de retirer ou de ranger le favori.
- Tests de non-régression ajoutés sur le classement des catégories.

## 0.11.2 - 2026-10-03

- **Favoris en dossiers repliés** : chaque dossier créé s'affiche sur une ligne (nom + nombre d'infractions) et s'ouvre au toucher. Chaque infraction montre son numéro NATINF, son intitulé et sa catégorie complète (catégorie › sous-catégorie › sous-sous-catégorie) ; un toucher ouvre la fiche détaillée.
- Les dossiers vides sont maintenant visibles, et les dossiers ouverts restent ouverts après un rechargement de l'app.

## 0.11.1 - 2026-10-03

- **Base NATINF mise à jour** : édition de juillet 2026 du Ministère de la Justice (17 163 infractions, contre 17 168 en avril) : 90 infractions ajoutées (dont les crimes et délits de guerre, NATINF 40099 et suivants), 95 retirées (essentiellement douanes, formation professionnelle, vente en liquidation et démarchage assurance), ainsi que des mises à jour d'articles de peine et de références.
- Aucun des NATINF utilisés par le barème de points, les mémos ou les observations n'a été retiré ou requalifié.
- **Vérification des retraits de points et des suspensions** (recoupement avec Légifrance et la fiche NATINFo de chaque infraction) :
  - NATINF 29130 (conduite malgré interdiction, antidémarrage éthylotest) : L234-16 ne prévoit aucune réduction de points, la fiche affichait 6 points à tort.
  - NATINF 35273 et 35274 (excès de moins de 5 km/h) : 0 point dans le barème Vitesse aussi, comme dans le barème principal (aucun retrait depuis le 1er janvier 2024).
  - NATINF 7953 (violation d'une suspension judiciaire, Code pénal 434-41) : la note décrivait par erreur les peines de l'article L224-16, qui concernent le NATINF 5707.
  - NATINF 2000 (refus de vérification, Code de la santé publique) : la note annonçait à tort une suspension de permis jusqu'à 3 ans, que ce texte ne prévoit pas.
  - Alcool (NATINF 1247 et 41) : suspension et annulation portées à 5 ans maximum par l'article L234-2 dans sa version en vigueur depuis le 20 août 2026 (3 ans pour des faits antérieurs). Le refus de vérification (NATINF 51) reste à 3 ans.
  - NATINF 22988 (refus d'analyse stupéfiants, L235-3) : 3 ans de suspension maximum, et non 5. NATINF 23761 : mention erronée « durée plus longue que pour l'alcool » retirée.
  - NATINF 23800 (téléphone) : ajout de la suspension jusqu'à 3 ans (R412-6-1), article de la rétention corrigé (L224-1 et L224-2).
  - Tests de non-régression ajoutés : concordance automatique des points entre les barèmes Vitesse, Alcool et le barème principal.
- Le script de mise à jour détecte désormais l'encodage du fichier officiel (il a changé de Latin-1 à CP850 entre les deux éditions, ce qui aurait transformé « Délit » en « D‚lit » et cassé les filtres).

## 0.11.0 - 2026-09-20

- **Nouvel onglet « Mémos »** : des fiches mémo de terrain, consultables hors connexion. Première fiche : EDPM - Trottinettes (obligations, interdictions, exceptions et tableau des NATINF associés, chacun ouvrant la fiche NATINF complète au toucher).
- Les fiches sont décrites dans un fichier de données (`src/data/memos.json`) : en ajouter une ne demande aucun code.
- Le bandeau flèche retour + titre reste maintenant collé au bord haut de l'écran pendant le défilement, sans laisser de vide au-dessus.

## 0.10.0 - 2026-09-05

- Barème des retraits de points remplacé par des correspondances explicites issues du référentiel DSR/GNDC publié par l'ONISR (bilan 2024, pages 74-75), avec compléments législatifs. Ajout du sens interdit (NATINF 256 : 4 points) et de nombreuses fiches manquantes.
- Correction des retraits omis à tort : détecteurs de radar, éclairage nocturne, distances de sécurité, ligne de bande d'arrêt d'urgence, gants à moto et conduite malgré suspension (5707). Correction inverse des gants sur cyclomoteur : aucun retrait.
- Distinction conducteur/passager et responsabilité pécuniaire L121-3. Affichage explicite d'un retrait connu, de zéro point ou d'une information non renseignée ; source consultable dans les fiches. La couverture reste partielle.
- Association stupéfiants et alcool au seuil légal : 9 points. L'annulation n'est plus confondue avec le barème numérique des points.
- Historique des dernières mises à jour accessible dans À propos et disponible hors connexion.
- Tests de non-régression exécutés avant chaque déploiement.

**Rectificatif sur l'historique :** la vérification annoncée en 0.5.1 comportait des erreurs. Les anciennes affirmations d'absence de retrait pour les détecteurs de radar, l'éclairage nocturne, les distances sur ouvrage à risque, la ligne de bande d'arrêt d'urgence et le NATINF 5707 sont erronées et remplacées par cette version. Un permis suspendu peut toujours faire l'objet d'un retrait de points.

## 0.9.0 — 2026-08-18

- **Lecture de plaque retirée** : malgré le correctif de la version précédente, la fonctionnalité restait peu fiable en usage réel. Elle est retirée (bouton de scan, remplissage automatique depuis une photo) — l'immatriculation se saisit désormais uniquement à la main.
- **Correctif important — navigation NATINF** : la flèche retour + nom de catégorie ne restait visible que sur une infime portion du défilement (bug de mise en page : son conteneur ne couvrait pas la liste de résultats). Elle reste maintenant bien en place en haut de l'écran pendant tout le défilement d'une catégorie, et redescend à sa position normale en remontant en haut de la liste.

## 0.8.1 — 2026-08-18

- **Correctif important — lecture de plaque** : le mode de segmentation utilisé pour la photo n'était pas adapté (Tesseract s'attendait à la mise en page d'un document), ce qui faisait échouer la lecture sur de vraies photos de plaque ("plaque introuvable"). L'image est maintenant prétraitée (niveaux de gris, contraste renforcé, agrandissement si besoin) et analysée en mode "texte épars", adapté à une photo.
- **Correctif important — fausses plaques** : ajouter une photo de la voiture entière (galerie) pouvait faire apparaître une plaque aléatoire, lue par erreur dans du texte parasite de l'image (carrosserie, reflets...). Le remplissage automatique n'accepte désormais que les lectures à confiance élevée ; en dessous, le champ reste vide plutôt que de se remplir avec une valeur incertaine.
- **Photos agrandissables** : cliquer sur une photo du PVE l'affiche en plein écran (avec croix pour fermer).

## 0.8.0 — 2026-08-18

- **Catégories NATINF réorganisées en 2 sections** : en haut, les 6 modes de transport (Code de la route, 2 Roues, Poids Lourds, Maritime, Ferroviaire, Aérien), chacun sous-classé individuellement ; en dessous, séparées par un simple trait, les « Autres infractions », avec Ivresse publique (IPM), Outrage et rébellion et Stupéfiants mises en avant en premier — ces infractions courantes en gendarmerie mais sans lien avec un véhicule restent faciles à trouver au lieu d'être noyées dans « Droit pénal général ».
- **Retour en haut de page automatique** : ouvrir une catégorie, une sous-catégorie ou revenir en arrière avec la flèche remonte maintenant toujours en haut de la liste, au lieu de rester à la position de défilement précédente.

## 0.7.0 — 2026-08-18

- **Classement routier affiné** : le fourre-tout "Autres infractions routières" passe de 33 % à 13 % des 1105 infractions routières, grâce à 6 nouvelles sous-catégories (Âge minimum de conduite, Publicité et enseignes, Amende du titulaire, Obligations administratives et péage, Animaux sur la route, Autres règles de circulation) qui couvrent des cas auparavant non classés.
- **Navigation simplifiée** : le fil d'ariane cliquable est remplacé par une flèche retour claire en haut à gauche, qui remonte d'un niveau à chaque tap (catégorie → sous-catégorie → sous-sous-catégorie → catégories), avec le titre du niveau actuel affiché à côté.

## 0.6.1 — 2026-08-18

- **Géolocalisation refusée** : une fois la permission de localisation refusée, le navigateur mémorise ce blocage pour le site et ne réaffiche plus jamais le pop-up automatiquement — réinstaller l'app ou changer les réglages Android ne suffit pas, c'est une limitation du navigateur, pas de l'app. Le message d'erreur explique maintenant précisément quoi faire (réinitialiser l'autorisation du site dans Brave) au lieu d'afficher le message brut du navigateur. Un avertissement apparaît aussi dès l'ouverture d'un PVE si la localisation est déjà bloquée, sans attendre d'appuyer sur GPS.

## 0.6.0 — 2026-08-18

- **Correctif important** : l'étoile "favori" et la croix "fermer" de la fiche NATINF (et des autres fenêtres modales) étaient invisibles sur mobile — les icônes s'écrasaient à une taille quasi nulle faute de dimension explicite dans ce contexte. Corrigé pour toutes les modales de l'app ; testé et confirmé visible et fonctionnel.
- **Persistance de la recherche** : la recherche, les filtres (nature, catégorie, sous-catégorie routière) et l'onglet actif sont maintenant sauvegardés en continu. Si le téléphone décharge l'application en arrière-plan puis la recharge, vous retrouvez exactement où vous en étiez au lieu de repartir de zéro.

## 0.5.1 — 2026-08-17

- **Correctif important** : re-vérification complète, un par un, des 46 NATINF du barème de points (suite à un signalement sur le non-port de ceinture par un passager majeur, affiché à tort comme perdant des points). **17 erreurs corrigées** — le schéma general était : seul le conducteur perd des points, jamais le passager (ceinture, casque, gants). Autres corrections : pas de retrait de points pour l'excès de vitesse < 5 km/h, l'usage/détention d'un détecteur de radar, le défaut d'éclairage nocturne, le non-respect de distance de sécurité sur ouvrage à risque, le franchissement de ligne sur bande d'arrêt d'urgence, et la conduite malgré suspension (le permis étant déjà suspendu, il n'y a plus de points à retirer).

## 0.5.0 — 2026-08-17

- **PVE — lecture automatique de plaque** : un petit bouton appareil photo à côté du champ Immatriculation ouvre la caméra, lit la plaque par reconnaissance de texte (entièrement dans le téléphone, aucune donnée envoyée à un serveur) et remplit le champ.
- Ajouter une photo (caméra ou galerie) alors que le champ Immatriculation est vide déclenche aussi automatiquement cette lecture en arrière-plan ; le champ n'est jamais écrasé s'il est déjà rempli.
- Nécessite une connexion réseau la première fois (téléchargement du moteur de lecture, ~quelques Mo, mis en cache par le navigateur ensuite).

## 0.4.1 — 2026-08-17

- **Correctif** : dans Vitesse, une vitesse relevée inférieure (ou égale) à la vitesse limite affichait à tort une infraction. Corrigé — plus aucune infraction n'est affichée tant que la vitesse retenue ne dépasse pas réellement la limite.
- Le lien « voir la fiche » NATINF dans Vitesse et Alcool est remplacé par un vrai bouton pleine largeur, plus facile à toucher sur téléphone.

## 0.4.0 — 2026-08-17

- **Correctif important** : sur mobile, le bouton/geste "retour" quittait l'application au lieu de fermer la fiche NATINF ouverte. Corrigé — il ferme maintenant la fiche, comme la croix. Ce bug empêchait aussi d'ouvrir les fiches dans certains cas (favoris compris), c'est réparé.
- **Vitesse et Alcool** : le NATINF affiché dans le résultat (et dans les seuils renforcés / cas particuliers de l'écran Alcool) est cliquable pour ouvrir directement sa fiche détaillée, en plus du bouton d'envoi vers PVE.
- **Observations** enrichies sur les peines complémentaires, notamment la suspension du permis pour les infractions routières : alcool (contravention et délit), stupéfiants, excès de vitesse ≥ 30 km/h, conduite malgré suspension — chaque durée vérifiée individuellement (3 ans pour l'alcool et la vitesse, 5 ans pour les stupéfiants).
- **PDF PVE** : titre renommé « GendKit — Mémo PVE » ; les photos ne ressortent plus pivotées à 90° (l'orientation de la prise de vue est maintenant correctement appliquée) et respectent leur véritable ratio au lieu d'être déformées.

## 0.3.1 — 2026-08-16

- Retrait du badge de catégorie sur la fiche NATINF détaillée.
- Ajout d'une carte « Observation » sur la fiche NATINF pour les remarques ponctuelles vérifiées (n'apparaît que si une remarque existe pour ce NATINF). Première entrée : usage du téléphone tenu en main cumulé avec une autre infraction de conduite → rétention puis suspension du permis possible jusqu'à 6 mois (art. R.224-19-1 C.route).

## 0.3.0 — 2026-08-16

**NATINF** — refonte mobile-first des filtres :
- Nature et catégorie en gros boutons carrés/pilules à plusieurs lignes (plus de défilement horizontal), icône par catégorie.
- Nature : retrait des douanières, délits fiscaux et infractions civiles.
- Vraie navigation par menus pour « Circulation routière » : catégories → sous-catégories → sous-sous-catégories → liste des infractions triée par numéro NATINF, avec fil d'ariane pour remonter.

**PVE** :
- Nouveau champ **Heure**, pré-rempli à l'heure de rédaction, modifiable manuellement.
- **Localisation manuelle** en complément du GPS (adresse, lieu-dit, PK...) quand la géolocalisation n'est pas fiable ou disponible.
- Import de photos **depuis la galerie**, en plus de la prise de photo directe.

## 0.2.1 — 2026-08-16

- Les filtres NATINF (nature, catégorie) sont désormais des boutons plutôt que des menus déroulants, avec une petite icône par catégorie.
- Le filtre nature n'affiche plus les variantes douanières (toujours accessibles par la recherche texte).
- La catégorie « Circulation routière » se déplie en un vrai classement à deux niveaux : 14 sous-catégories (Vitesse, Alcool et stupéfiants, Permis de conduire, Priorités et signalisation, Dépassement et circulation, Stationnement, Équipements, Poids et chargement, Transport, Accidents et fuite, etc.), certaines se subdivisant encore (ex. Alcool et stupéfiants → Alcool / Stupéfiants), construites à partir d'une analyse réelle des 1105 infractions routières du dataset.

## 0.2.0 — 2026-08-16

- **NATINF** : retrait de la section « Dépistage alcool/stupéfiants » et du texte explicatif sous le badge de points (jugés inutiles à l'usage).
- Ajout des **favoris** : bouton étoile sur chaque fiche NATINF, organisables en **dossiers** personnalisés (créer, déplacer, supprimer un dossier sans perdre les favoris qu'il contient), consultables dans un nouvel onglet « Favoris ».
- Ajout d'un **filtre par catégorie d'infraction** (Circulation routière, Environnement, Droit du travail, Stupéfiants/Santé publique, Douanes, etc.), déduit automatiquement des codes juridiques cités par chaque infraction, combinable avec le filtre par nature existant.

## 0.1.4 — 2026-08-16

- **NATINF** : la fiche détaillée affiche désormais, pour les contraventions, les montants d'amende minorée/forfaitaire/majorée par classe (5e classe : amende judiciaire jusqu'à 1 500 €).
- Ajout d'une section « Dépistage alcool / stupéfiants » rappelant le cadre légal (art. L234-3 et L234-9 pour l'alcool, L235-2 pour les stupéfiants), avec un repère « Alcool obligatoire » pour les infractions du sous-ensemble vérifié qui sont punies de la suspension du permis de conduire (alcool, stupéfiants, excès de vitesse ≥ 30 km/h, conduite malgré suspension).

## 0.1.3 — 2026-08-16

- **NATINF** : la fiche détaillée affiche désormais le nombre de points retirés du permis quand l'infraction en fait perdre (barème officiel sécurité routière, ~45 infractions du code de la route couvertes). Les cas de récidive donnant lieu à annulation du permis sont signalés spécifiquement. Les NATINF « redevable de l'amende » (titulaire du certificat d'immatriculation, conducteur non identifié) sont volontairement exclus car ils ne retirent pas de points.

## 0.1.2 — 2026-08-16

Correctif critique d'installation.

- Le manifest PWA pointait `start_url`/`scope` vers la racine du domaine au lieu de `/GendKit/` : l'app installée sur téléphone ouvrait une page 404 au lieu de GendKit. Corrigé — ces valeurs suivent maintenant le chemin réel de déploiement.
- **Si vous aviez déjà installé l'app avant ce correctif, désinstallez-la et réinstallez-la** (le raccourci créé à l'installation garde l'ancienne cible).

## 0.1.1 — 2026-08-16

Corrections esthétiques suite aux premiers retours.

- Vrai mode sombre (fond neutre noir) au lieu du bleu marine.
- Menu latéral desktop redessiné (icônes sur fond teinté, « À propos » séparé en bas).
- PVE : bouton « Enregistrer » toujours visible en bas de la fiche, et bouton supprimer directement sur chaque brouillon dans la liste.

## 0.1.0 — 2026-08-16

Première version.

- **NATINF** : recherche offline dans les 17 168 infractions en vigueur (dataset Ministère de la Justice, avril 2026).
- **Vitesse** : calcul de la vitesse retenue (marge radar fixe/mobile) et rattachement automatique au NATINF correspondant.
- **Alcool** : calcul de la valeur retenue (marge éthylomètre, arrêté du 8 juillet 2003) et rattachement automatique au NATINF correspondant, y compris seuils renforcés et cas particuliers (ivresse manifeste, refus).
- **PVE** : brouillons avec géolocalisation automatique, immatriculation, NATINF liés, observations et photos ; export PDF en aide-mémoire.
- Application installable sur Android, iOS, Windows et macOS (PWA), fonctionne hors-ligne.
