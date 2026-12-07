# Carnet d'entraînement EPS

Appli web (GitHub Pages + Firebase) où les élèves remplissent leur carnet d'entraînement, corrigé automatiquement selon le référentiel (CA5 · Cross training pour l'instant).

## Rôles

| Rôle | Accès |
|---|---|
| **Développeur** | Tout ce que fait un prof + écran « Développeur » : demandes d'accès, création des comptes profs |
| **Prof** | Ses classes → comptes élèves (identifiants anonymes) → activité → carnets des élèves, AFL3, réglages du référentiel, export CSV |
| **Élève** | Choisit une activité → son carnet (profil, séances, bilan) |

RGPD : aucun nom d'élève n'est enregistré. Chaque élève a un identifiant anonyme (`1g2-07-k4m`). La colonne « Repère » de la liste des élèves reste dans le navigateur du prof (localStorage), elle n'est jamais envoyée en ligne. Exception, au choix du prof (onglet Élèves › « Noms visibles par les élèves ») : le nom et prénom est alors enregistré dans `logins/{identifiant}.nom`, lisible seulement par les élèves de la classe et le prof, pour choisir un coach, un juge, un arbitre ou un joueur.

## Installation (une seule fois)

### 1. Projet Firebase
1. https://console.firebase.google.com → **Ajouter un projet** (ex. `carnet-eps`). Google Analytics inutile.
2. **Authentication** → Commencer → **E-mail/Mot de passe** → Activer.
3. **Firestore Database** → Créer une base → mode production → région `europe-west` (ex. `eur3`).
4. **Firestore → Règles** : coller le contenu de `firestore.rules`, remplacer `DEV_EMAIL_A_REMPLACER` par votre e-mail, **Publier**.
5. **Paramètres du projet → Vos applications → Web (</>)** → enregistrer l'appli (sans Hosting) → copier l'objet `firebaseConfig`.
6. **Authentication → Paramètres → Domaines autorisés** → ajouter `VOTRE-PSEUDO.github.io`.

### 2. Configuration
Dans `config.js` : coller `firebaseConfig` et mettre votre e-mail dans `DEV_EMAIL` (le même que dans les règles).

### 3. GitHub Pages
1. Nouveau dépôt (ex. `carnet-eps`), y déposer tous les fichiers (dont `.nojekyll`).
2. **Settings → Pages** → Source : branche `main`, dossier `/ (root)`.
3. L'appli est en ligne à `https://VOTRE-PSEUDO.github.io/carnet-eps/`.

### 4. Compte développeur
Ouvrir l'appli avec `?init` à la fin de l'adresse (ex. `…/carnet-eps/?init`) : le bouton **Initialiser le compte développeur** apparaît (il est caché sinon) → choisir un mot de passe. Le compte est créé avec le rôle développeur (autorisé uniquement pour l'e-mail `DEV_EMAIL`).

## Utilisation

- **Nouveau prof** : il clique « Demander un accès » sur la page de connexion. La demande apparaît dans l'écran Développeur → « Créer le compte » génère un mot de passe provisoire et un message à lui envoyer. Il peut ensuite changer son mot de passe dans « Mon compte » (ou « Mot de passe oublié »).
- **Prof** : Mes classes → Nouvelle classe → onglet Élèves → « Créer les comptes » (30 par défaut) → Imprimer les fiches à découper ou copier la liste.
- **Élève** : se connecte avec son identifiant → Cross training → son carnet. Une séance validée est verrouillée ; seul le prof peut la déverrouiller depuis le carnet de l'élève.
- **Coach** : dans la partie « Je réalise », l'élève entre l'identifiant d'un camarade de sa classe. Ce camarade retrouve la séance dans « Séances à coacher » et relève depuis son propre téléphone les temps de passage, les NO REP et les adaptations, qui s'affichent en direct chez l'élève. Le coach n'a accès qu'à cette partie de cette séance, et plus rien une fois la séance validée.

## Publier une nouvelle version
Changer le numéro de version au même endroit partout (`version.json`, `APP_VERSION` et les `?v=` dans `index.html`, `app.js`, `fb.js`, `ia.js`), puis déposer les fichiers sur GitHub. Les appareils qui ont l'appli ouverte affichent alors un bandeau « Mettre à jour » (vérification toutes les 5 minutes et à chaque retour sur l'appli), et les onglets en arrière-plan se mettent à jour seuls.

## Si Firestore demande un index
Si l'écran « Carnets des élèves » affiche une erreur d'index, ouvrez la console du navigateur : Firebase fournit un lien qui crée l'index en un clic.

## Carnets créés avec l'IA (Gemini)
- Onglet **Carnets IA** (profs) : importer un référentiel (PDF, photo ou texte) → l'IA Gemini prépare une ébauche de carnet (parties, champs, critères, barème, correction automatique).
- Le prof la vérifie dans l'aperçu (« Tester la correction »), la modifie en écrivant ses demandes à l'IA (avec annulation), l'enregistre puis l'active pour ses classes.
- Les élèves de ces classes voient l'activité à côté du CA5 ; le prof suit les carnets comme pour le CA5.
- IA : Firebase AI Logic, API Gemini Developer (palier gratuit, quota limité par jour et partagé entre les profs), protégée par App Check (Fraud Defense / reCAPTCHA Enterprise, clé de site dans config.js).
- Quota personnel : un prof peut coller sa propre clé Gemini gratuite (aistudio.google.com/apikey) dans « Compte » ; elle est stockée dans `prefs/{uid}` (lisible par lui seul) et ses demandes IA utilisent alors son propre quota.

## Sécurité (firestore.rules)
- Un élève ne lit et n'écrit que son propre carnet, et ne peut plus modifier une séance validée.
- Un prof ne voit que ses classes, ses élèves et leurs carnets ; il ne peut modifier que l'AFL3 et le verrouillage des séances.
- Les mots de passe élèves sont visibles du seul prof de la classe.
- Un coach ne peut lire que la séance qui le désigne et n'écrire que ses tours (règle `coachUid`).
- L'affichage reste sur fond blanc, même si le téléphone est en mode sombre.
- Supprimer un élève efface ses données Firestore ; son compte d'authentification reste (inutilisable) et peut être supprimé dans la console Firebase.

## Fichiers
- `index.html` : page et styles
- `app.js` : application (correction automatique, écrans élève/prof/développeur)
- `fb.js` : accès Firebase
- `config.js` : configuration à compléter
- `firestore.rules` : règles de sécurité à publier dans la console

## 2026.11.27-1 — Feuille de match partagée, aller-retour, noms chiffrés
- Feuille de match restylée (une poule par écran : en-tête bleu, Terrains, classement V/N/D/Diff, cartes de rotation, « J'arbitre » ; score saisi en touchant la pastille).
- Aller simple / aller-retour par poule (automatique : aller-retour à 3 joueurs, aller simple à partir de 4). Match retour : clé + « _r ».
- « Nouvelle feuille (même séance) » : nouvelle poule avec d'autres joueurs (sessions libre:true, parId = séance).
- Une feuille préparée (élève ou prof) s'affiche en direct dans la classe (onSnapshot) ; chacun arbitre depuis son téléphone.
- Noms visibles par les élèves chiffrés AES-GCM 256 (clé classes/{cid}.cleNoms) ; les anciens noms en clair sont rechiffrés à l'ouverture de la classe par le prof.
- Règles Firestore modifiées (sessions : création par l'élève ; logins.nom ≤ 300).

## 2026.11.27-2 — Noms chiffrés partout
- En base : seulement des identifiants ou des noms chiffrés (clé de la classe). À l'écran, nomL(login) affiche le nom déchiffré : coach, observateur, séances à coacher, membres du groupe, arbitre, auteur d'une feuille.
- Joueurs écrits à la main sur une feuille de match : nom chiffré (noms[x_…].nomC) ; « Invité n » si la classe n'a pas de clé.
- Le prof crée la clé de la classe dès l'ouverture de la classe.

## 2026.12.04-1 — Création d'activité en 3 étapes
- L'écran d'une activité devient un assistant : 1. Construire (nom, champ, présentation, 6 cartes de contenus, aperçu) · 2. Préparer (supports rangés par catégorie, pastilles 👁 consultable / 🔒 réservé au prof / ⚙️ à configurer) · 3. Diffuser (récapitulatif, classes, stock, dupliquer, supprimer).
- « ＋ Créer une activité » crée le dossier « Nouvelle activité » (nom vide à l'écran, obligatoire pour avancer) ; il est supprimé si on revient en arrière sans rien y mettre.
- En-tête et onglets de l'appli masqués sur cet écran (barre de retour propre à l'assistant).
- Aucun nouveau champ en base : règles Firestore inchangées.

## 2026.12.05-5 — Connexion, pause, un écran, évaluation sur feuille de match, fiche expliquée
- Identifiants : police qui distingue 1 / l / I (appli et fiches PDF en Helvetica gras espacé) ; nouveaux mots de passe sans « l » ni « 1 » ; à la connexion, un « l » tapé dans une partie chiffrée est lu « 1 ».
- QR code : le paramètre des mises à jour (`&t=`) entrait en conflit avec le jeton du QR → renommé `&u=` ; jeton gardé 2 min si la page se recharge ; 3 essais si le réseau est lent ; bouton « 📷 Scanner mon QR code » sur la page de connexion (BarcodeDetector, sinon jsQR depuis jsDelivr, ou photo).
- Mises à jour : rechargement seulement si le site répond (évite la page « pas de connexion » de Chrome quand un onglet en arrière-plan se recharge hors réseau).
- QCM d'entraînement : toujours ouverts aux classes qui ont l'activité (l'appli du prof les ajoute à `qcmsPub`).
- Prof : noms (repères) partout à la place des pseudos, sinon « N° x ».
- En séance : ⏸ Pause (écran plein chez les élèves, message facultatif) ; 📊 note de la leçon activée/désactivée (`seanceJour.noteOff`).
- Feuille de match : 📱 mode un écran (toute la feuille sur une tablette, appli bloquée, code de sortie facultatif) ; feuille terminée → « 🎯 En faire l'évaluation » : tableau cliquable degrés AFL (autoévaluation en contour, degré du prof en plein), note /20, nom → sa poule, export CSV.
- Carnets : 🖼️ fiche expliquée par l'IA (exemple rempli + flèches), PDF, image, ajout aux documents du cycle.
- Règles Firestore inchangées.

## 2026.12.07-8 — Time cap auto, noms toujours visibles, bandeau observateur, écran allumé, poule privée
- HYROX / time cap : temps d'arrivée inférieur au time cap (lu dans la case « Time cap 15' ») → « 0 — parcours terminé » se coche seul (gAutoCap : à la saisie, à « Arrivée », à la validation, à la correction).
- Noms : toujours visibles par les élèves de la classe (réglage supprimé). Poussés à l'ouverture de la classe par le prof (nvAuto), seuls les noms changés sont réécrits ; un appareil sans les noms (autre navigateur) n'efface plus jamais ceux déjà en ligne. Liste de classe élève rechargée si un nom n'a pas pu être déchiffré (loadRoster).
- Observateur : bandeau orange en haut de l'appli « X t'a choisi en tant qu'observateur » + « Observer → » (coachings suivis en direct : fb.watchCoachings), sans bouton fermer ; il disparaît quand le temps d'arrivée (ou toutes les cases observateur) est rempli, ou quand la page est validée / l'observateur retiré. Ouverture de la page réessayée une fois. Chrono proposé dès qu'il y a une case de temps.
- Chrono lancé : l'écran du téléphone ne se met plus en veille (Wake Lock API).
- Feuille de poule partagée : un élève joueur/arbitre ne voit que sa poule (pas d'onglets) et ne peut ni arbitrer ni saisir un score ailleurs ; un élève hors poule la consulte en lecture seule (sauf groupes libres ou feuille qu'il a préparée).
