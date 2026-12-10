# GendKit v2 — refonte complète

Date : 2026-12-10 · Statut : brouillon, à valider

## 1. Intention

GendKit est l'outil de poche d'un réserviste de la Gendarmerie (et de ses camarades, à qui le lien est partagé). La v1 (0.11.4) fonctionne mais a grossi par ajouts successifs : elle n'est « pas forcément très pratique », l'esthétique est « des fois fonctionnelle ». Le porteur du projet veut **repartir de zéro** : nouvelle organisation, nouvelle présentation, nouvelles fonctionnalités.

Usage réel sur le terrain, par ordre d'importance :

1. **Trouver une infraction** pour verbaliser. Quand le porteur du projet connaît le NATINF, il le tape ; sinon il cherche avec ses mots (« portable », « feu rouge »…). Aujourd'hui la recherche ne trouve que les mots exacts de l'intitulé officiel du ministère : « portable » ne trouve rien, parce que le texte officiel dit « TELEPHONE TENU EN MAIN ». **Il faut que les mots-clés correspondent aux recherches.**
2. **PVE différé** : noter sur le téléphone une infraction constatée qu'on ne peut pas verbaliser tout de suite, pour la **retaper plus tard dans l'application PVE officielle**, sans papier. GendKit n'émet aucun PV ; c'est un bloc-notes de constatation.
3. **Savoir où on est** : chercher l'adresse sur Google Maps pour verbaliser est pénible. L'adresse courante doit être visible directement.
4. Calculs **alcool** et **vitesse** : le contenu actuel convient, à remettre en forme.
5. **Fiches mémo** (ex. EDPM – Trottinettes) : à conserver et remettre en forme.

## 2. Objectifs, non-objectifs, anti-objectifs

**Objectifs**
- Recherche d'infraction qui comprend le langage du terrain, classe les infractions courantes en premier, et affiche points / amende / rétention dès le résultat.
- PVE en un seul écran, enregistrement automatique, photos prises dans l'app, adresse et heure relevées automatiquement.
- Barre d'adresse toujours visible.
- Nouvelle présentation : style « B » validé, en clair **et** en sombre.
- Reprise des données existantes des utilisateurs (favoris, dossiers, brouillons PVE et photos).

**Non-objectifs**
- Rien sur le propriétaire du véhicule (on ne l'a pas sur place ; il est retrouvé au SIV à partir de la plaque).
- Pas d'émission de PV, pas de lien avec les systèmes officiels, pas de compte utilisateur, pas de serveur.
- Pas d'app native ni de publication sur les stores (option écartée par le porteur du projet).

**Anti-objectifs (échec même si « ça marche »)**
- Une app à moitié refaite entre les mains des camarades : la v1 reste en service jusqu'à la bascule.
- Perdre les favoris, dossiers ou brouillons PVE d'un utilisateur à la bascule.
- Afficher une information juridique (points, suspension, rétention, montant) non vérifiée : en cas de doute, on n'affiche rien plutôt que quelque chose de faux.
- Une recherche qui oblige à connaître l'intitulé officiel.
- Une app qui ne marche plus sans réseau (seule l'adresse en toutes lettres peut en dépendre).

## 3. Contraintes

- **PWA statique** hébergée sur GitHub Pages (`https://enzolf29.github.io/GendKit/`, dépôt `Enzolf29/GendKit`), installable depuis un lien, mises à jour par bannière « Mettre à jour ». Doit fonctionner hors-ligne.
- Appareils : surtout Android (le porteur du projet utilise Brave), aussi iOS Safari. Écran de référence 375–390 px de large.
- **Même origine pour la bêta et la v1** (`enzolf29.github.io`) : IndexedDB et localStorage sont partagés entre `/GendKit/` et toute adresse de test sur ce domaine. La bêta ne doit **jamais écrire** dans la base de la v1.
- Le service worker de la v1 a pour portée `/GendKit/` et renvoie `index.html` pour toute navigation sous cette portée : une bêta servie sous `/GendKit/...` serait interceptée par la v1 sur les téléphones qui l'ont installée (voir §6.1).
- Données juridiques : nomenclature NATINF officielle (data.gouv.fr, Ministère de la Justice, script `scripts/update-natinf.mjs`). La v1 embarque l'édition juillet 2026 (17 163 entrées) ; **la v2 utilise la dernière édition en vigueur : « Liste Natinf_octobre2026.csv » (publiée le 20/10/2026)**, ou une plus récente si elle paraît pendant la construction. Toutes les données qui citent un NATINF sont revérifiées contre cette édition (NATINF supprimés ou requalifiés). Points dans `src/data/points-rules.json` (sources Légifrance par groupe), notes de suspension dans `src/data/observations.json`, barèmes dans `speed-brackets.json`, `alcohol-brackets.json`, `amendes-classes.json`. Ces fichiers ont été vérifiés (oct. 2026) et sont **repris tels quels** ; 46 NATINF de source « onisr » n'ont pas été recoupés.
- Préférences de travail : réponses en français ; chaque étape est montrée en version de développement (mobile 375×812) avant publication ; on ne publie que sur son feu vert.

## 4. Approches envisagées

1. **Nouvelle app construite à côté de la v1, puis bascule — retenue.** Page blanche, même socle technique (Vite + React + TypeScript + vite-plugin-pwa + Dexie), publiée sur une adresse de test séparée ; les camarades gardent la v1 ; à la fin, la v2 remplace la v1 à la même adresse et reprend les données. Coût : rien n'arrive aux autres avant la bascule.
2. Remplacer la v1 écran par écran — écartée : mélange ancien/nouveau pendant des semaines et conserve l'architecture que le porteur du projet veut quitter.
3. App native (stores) — écartée : comptes développeur, validation des stores, plus de mise à jour instantanée par lien.

Le choix du socle technique identique à la v1 est un choix de Claude : il a fait ses preuves pour une PWA hors-ligne et permet de reprendre la base IndexedDB sans conversion.

## 5. Ce qui a été décidé

### 5.1 Présentation

- **Style B** des maquettes (https://claude.ai/artifact/7pNbZEtvWt3Nc1K6tPVnqU, artboards « B · Jour » et « B · Sombre ») : fond gris très clair / bleu nuit, cartes arrondies sans bordure, accent bleu (`#1D4ED8` en clair, `#7FA6FF` en sombre, bouton plein `#2F5FE0`), police Inter, grosses zones tactiles (≥ 44 px).
- **Clair et sombre** : suit le réglage du téléphone par défaut ; interrupteur dans l'app pour forcer clair / sombre / automatique.
- Icônes en traits (SVG), pas d'emoji.

### 5.2 Organisation

- **Barre d'adresse en haut**, sur tous les écrans (voir §5.5).
- **4 onglets en bas** : Infractions · PVE · Calculs · Mémos.
- **Bouton flottant « Nouveau PVE »** accessible depuis l'onglet Infractions (maquette B).
- Réglages, à propos, historique des versions, sources des données : accessibles par une icône discrète (pas un onglet).

### 5.3 Onglet Infractions (priorité n° 1)

- La **recherche est l'écran d'ouverture** : champ en haut, clavier prêt.
- Taper un nombre → recherche par numéro NATINF (comme aujourd'hui).
- Taper des mots → la recherche comprend le **langage du terrain** : synonymes et expressions courantes (« portable » → téléphone tenu en main, « stup » → stupéfiants, « feu grillé » → feu rouge, « sans permis », « pas de casque », « trottinette »…), insensible aux accents et à la casse.
- **Classement** : les infractions courantes du terrain d'abord, puis le reste de la nomenclature par pertinence (pas par ordre de numéro).
- Chaque infraction courante a un **titre en langage courant** affiché au-dessus de l'intitulé officiel (« Téléphone tenu en main en conduisant » / « USAGE D'UN TELEPHONE TENU EN MAIN… »).
- Le **résultat principal** montre directement : NATINF, classe (badge), titre courant, intitulé officiel, et les repères juridiques de §5.3 bis — **uniquement quand l'information est vérifiée** ; un repère sans donnée vérifiée n'est pas affiché.
- Sans recherche : liste « Les plus courantes » (accès en un appui).
- La **fiche détaillée** d'une infraction reprend tout le contenu de la v1 (textes « définie par » / « réprimée par », points, observations, ajout aux favoris, envoi vers un PVE).
- **Favoris et dossiers** conservés (fonctions de la v1 : dossiers créés par l'utilisateur, triés par ordre alphabétique, infractions triées par numéro), accessibles depuis cet onglet.
- La navigation par catégories de la v1 (classement automatique par mots-clés, source de bugs) **n'est pas reconduite telle quelle** ; la recherche et la liste des courantes la remplacent. Le builder peut proposer une navigation par thèmes si elle s'appuie sur la liste des courantes (thèmes attribués à la main) plutôt que sur des expressions régulières.

**Contenu à produire** : un fichier de données « infractions courantes » (NATINF, titre courant, mots-clés/synonymes, thème, rang de fréquence) et un dictionnaire de synonymes terrain → termes officiels. Claude le rédige à partir de la nomenclature ; **le porteur du projet le relit** avant publication. Un test vérifie que chaque NATINF référencé existe dans le dataset.

### 5.3 bis Données juridiques par infraction (décidé)

Les données de la v1 ne suffisent pas (amende connue seulement par classe, AFD absentes, rétention en texte libre). On produit donc des **données structurées par NATINF**, au minimum pour toutes les infractions courantes :

- **Amende forfaitaire** (contraventions) : montants minoré / forfaitaire / majoré, et indication explicite quand l'infraction **n'ouvre pas droit** à l'amende forfaitaire.
- **AFD — amende forfaitaire délictuelle** (délits) : à préciser soigneusement — si l'AFD est applicable, montants minoré / forfaitaire / majoré, et conditions d'exclusion utiles sur le terrain.
- **Retrait de points**.
- **Rétention du permis de conduire** possible ou non.
- **Suspension** (administrative / judiciaire, durée maximale).
- **Immobilisation du véhicule** possible ou non, **y compris l'immobilisation provisoire**, et mise en fourrière le cas échéant.

Chaque information porte sa **source** (article Légifrance, lien) ; vérification sur Légifrance comme lors de la v0.11.1. Les 46 NATINF de source « onisr » de `points-rules.json` sont **vérifiés à cette occasion**. Le porteur du projet relit l'ensemble avant publication. Les fichiers v1 vérifiés (`points-rules.json`, `observations.json`, barèmes) restent la base et sont fusionnés ou référencés plutôt que recopiés à la main. Des tests vérifient la cohérence (NATINF existants, montants cohérents avec la classe, chaque donnée a une source). Affichage : repères compacts sur le résultat (points, montant, rétention, immobilisation), détail complet avec sources sur la fiche.

### 5.4 Onglet PVE

Rôle : bloc-notes pour retaper ensuite dans l'application PVE officielle.

- **Une fiche = un seul écran**, dans cet ordre (ordre utile pour la ressaisie) :
  1. **Infraction** : NATINF + intitulé, choisis avec la même recherche que l'onglet Infractions (plusieurs infractions possibles, comme en v1).
  2. **Plaque** : en très gros, saisie facilitée (formatage automatique AA-123-AA, autres formats acceptés : ancien FNI, étranger, libre).
  3. **Date, heure, lieu** : relevés automatiquement à la création (adresse de la barre + coordonnées GPS), modifiables.
  4. **Observations** : texte libre.
  5. **Photos** : optionnelles, preuve de la constatation, prises **dans l'app** (caméra intégrée, plusieurs clichés à la suite sans quitter l'écran) ; l'import depuis la galerie reste possible. Pas mises en avant.
- **Enregistrement automatique** à chaque modification, aucun bouton « enregistrer ».
- **Ressaisie** : chaque champ a un bouton « copier » et une case « reporté » ; quand tout est reporté, la fiche passe à « reportée » et quitte la liste active pour un **historique** (pas d'effacement automatique ; suppression manuelle possible).
- Liste PVE : fiches en cours en premier (plaque, infraction, heure, adresse), historique ensuite.
- Les calculs alcool / vitesse peuvent toujours envoyer leur résultat vers un PVE (fonction existante en v1).
- **Pas d'export PDF** (décidé) : la fonction de la v1 et la dépendance `jspdf` ne sont pas reprises.
- **Lecture de plaque sur photo** : souhaitée « si possible ». Elle est traitée **en dernier, comme un essai séparé** : elle doit marcher hors-ligne et ne jamais empêcher la saisie manuelle ; la saisie lue est toujours proposée, jamais imposée. Si l'essai n'est pas concluant (fiabilité, poids), on ne la livre pas.

### 5.5 Barre d'adresse

- Affiche l'adresse courante au format PV : numéro, rue, code postal, commune ; plus l'ancienneté de la position.
- Actualisée à l'ouverture de l'app et quand on la touche ; **pas de suivi GPS continu** (batterie). Appui long : copie l'adresse.
- Adresse en toutes lettres via le **service d'adresses officiel de l'État** (Base Adresse Nationale / Géoplateforme) à la place d'OpenStreetMap/Nominatim utilisé en v1. Le builder vérifie l'adresse actuelle du service (l'ancien `api-adresse.data.gouv.fr` migre vers la Géoplateforme).
- Hors réseau : afficher les coordonnées GPS (ou la commune la plus proche si le builder trouve un moyen léger hors-ligne) ; une fiche PVE créée hors réseau **complète son adresse automatiquement** au retour du réseau.
- Refus d'autorisation de localisation : message clair expliquant comment la réautoriser (la v1 a déjà ce texte pour Brave, à reprendre).

### 5.6 Onglet Calculs

- **Vitesse** et **alcool** : mêmes règles et mêmes barèmes que la v1 (fichiers de données repris), présentation refaite dans le style B. Résultat lisible d'un coup d'œil (valeur retenue en grand, NATINF, points, suites), envoi vers un PVE.

### 5.7 Onglet Mémos

- Repris (fiche EDPM – Trottinettes, `src/data/memos.json`), présentation refaite. Ajouter une fiche ne demande que des données.

### 5.8 Reprise des données

- La v2 reprend : favoris, dossiers de favoris, fiches PVE et leurs photos (base IndexedDB `gendkit`, version Dexie 2, tables `pveDrafts`, `pvePhotos`, `favoriteFolders`, `favorites`).
- **Pendant la bêta** (testée par le porteur du projet seul) : la v2 utilise sa propre base, et copie au premier lancement les données de la v1 **en lecture seule** pour qu'il voie ses favoris et PVE. Elle n'écrit jamais dans `gendkit`. **Les données saisies dans la bêta sont jetables** : une mention visible « version de test, les données saisies ici ne seront pas conservées » l'indique ; les vraies fiches restent dans la v1 jusqu'à la bascule. Pas de fusion bêta → v1. Un bouton « recopier depuis l'app actuelle » permet de rafraîchir la copie (choix de Claude).
- **À la bascule** : la v2 utilise la base `gendkit` avec une montée de version Dexie qui convertit les données en place. Les brouillons v1 (`statut: 'brouillon'`) deviennent des fiches en cours ; les `archive` deviennent des fiches reportées.
- Les préférences localStorage de la v1 (`gendkit-*`) peuvent être ignorées, sauf le thème si le builder le juge utile.

## 6. Laissé au builder

### 6.1 Adresse de test (choix de Claude, à confirmer en construisant)
Bêta publiée sur une adresse qui **n'est pas sous `/GendKit/`**, pour échapper au service worker de la v1 : par exemple un second dépôt `GendKit-beta` → `https://enzolf29.github.io/GendKit-beta/`, ou la branche `v2` du même dépôt publiée sous un autre chemin avec une petite mise à jour de la v1 excluant ce chemin de son repli de navigation. Le builder choisit l'option la plus simple et explique au porteur du projet ce qu'il doit faire (ex. créer le dépôt). La bêta s'installe comme une app à part (nom « GendKit bêta », icône distincte).

### 6.2 Autres points laissés au builder
- Moteur de recherche : algorithme de score, tolérance aux fautes de frappe, bibliothèque ou code maison (contrainte : instantané sur un téléphone moyen avec 17 000 entrées, hors-ligne).
- Nombre d'infractions courantes (ordre de grandeur : 150 à 300) et choix des thèmes.
- Architecture du code, découpage des composants, gestion de l'état, CSS (thème clair/sombre par variables).
- Caméra intégrée : API utilisée, compression des photos, repli sur le sélecteur de fichier si la caméra intégrée n'est pas disponible.
- Lecture de plaque : technique (OCR embarqué, modèle dédié), sous réserve de rester hors-ligne et d'un poids raisonnable.
- Tests automatiques : au minimum la cohérence des données (NATINF existants, versions), la recherche (requêtes terrain → bon NATINF en tête), la migration des données v1.
- Ordre de construction proposé : (1) socle, thème clair/sombre, onglets, barre d'adresse ; (2) recherche et fiches infraction, avec les données juridiques de §5.3 bis ; (3) PVE ; (4) Calculs et Mémos ; (5) essai lecture de plaque ; (6) reprise des données et bascule. Chaque étape est montrée au porteur du projet sur la bêta avant de passer à la suivante.
