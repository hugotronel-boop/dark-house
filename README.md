# DARK HOUSE

[Ouvrir le jeu](https://hugotronel-boop.github.io/dark-house/)

Le clair de lune passe par les fenêtres. Les luminaires, les écrans et la cheminée restent éteints.
En visite comme en partie, tu démarres dans le noir. Appuie sur **Lampe** pour allumer ou éteindre ta torche.

## Partie entre amis

Choisis **Jouer entre amis**, saisis ton pseudo et crée un salon. Les autres
joueurs ouvrent la même version et entrent ton code à huit caractères. Restez
dans l’onglet pendant la manche. Le micro se lance uniquement via **Micro**.
Il se coupe en arrière-plan et en fin de partie.

- L’hôte choisit de 1 à 3 chasseurs pour 2 à 8 joueurs, en gardant au moins un survivant. Durées de 5, 8, 10 ou 15 minutes. Chacun prend la chasse à tour de rôle.
- Deux maisons au choix : la **maison meublée** d'origine (garage, cave et cellule) et la **maison vide sur quatre niveaux** (sous-sol, rez-de-chaussée, étage, grenier, sans meubles, niches architecturales comme cachettes). L'hôte choisit la carte du salon ; en solo, le choix se fait sur l'accueil. Changer de maison recharge la page avec l'autre maison, le salon est conservé.
- La chasse commence au sous-sol avec six balles. **+1 balle** consomme une cartouche et **Barillet** utilise un barillet de remplacement. Les deux se trouvent dans la maison. Les obstacles arrêtent les tirs. Un chasseur peut vérifier les niches de cachette.
- Les survivants ont une lampe permanente et une trousse au départ. Le bouton d’interaction s’adapte à la direction du regard. **Sac** permet de laisser une batterie, la clé ou une trousse au sol. Le soin prend cinq secondes et s’annule en bougeant ou en appuyant une deuxième fois.
- Au troisième impact, le survivant part en cellule. Il y garde sa lampe et peut sélectionner quatre vues fixes avec **Vidéo**. Les conversations restent localisées près de son personnage. Un voyant s’allume sur chaque caméra consultée.
- La clé délivre toute la cellule. Elle change de place après une capture ou une libération et tombe lors d’un départ volontaire. Si un survivant reste libre à la fin, les prisonniers gagnent aussi.
- **Chat** échange directement entre survivants et prisonniers. **Voix** diffuse une des cinq répliques françaises du chasseur. Les voix et les sons tiennent compte de la distance et des cloisons. Un bruit fort au micro révèle brièvement une silhouette au chasseur.
- Une fois les résultats affichés, l’hôte ramène le groupe au salon. Le code change si une autre personne reprend l’hébergement.

Sur un navigateur sans WebGL 2, le mode léger dessine la même scène sur le processeur. Il réduit la résolution et simplifie l’éclairage, les textures et les ombres.

## Points à valider en conditions réelles

Il s’agit d’une première version entre amis. PeerJS 1.5.5 se charge depuis
jsDelivr à l’ouverture d’une connexion. PeerJS Cloud assure la mise en
relation. Chaque appareil communique ensuite directement avec les autres
par WebRTC. Aucun relais TURN dédié au projet n’est configuré. Certains
réseaux peuvent refuser les connexions ou couper des flux audio. Le code
est une invitation, à réserver à des personnes de confiance. L’hôte et son
remplaçant ont l’état de simulation. Le chat écrit exclut les chasseurs.
Le mixage du micro est effectué chez le destinataire. Une voix atténuée
ne constitue donc pas une conversation confidentielle.

La reconnexion d’un survivant dure jusqu’à 60 secondes dans l’onglet ouvert.
Son personnage reste vulnérable. Fermer ou recharger la page perd la session.
Le départ d’un chasseur déclenche son remplacement, sauf victoire immédiate
du dernier survivant libre. La migration repose sur les pairs encore reliés.
Une coupure simultanée ou la suspension des navigateurs peut scinder le salon.

Le barème est provisoire. La participation rapporte 40 XP et 20 pièces,
la victoire ajoute 60 XP et 30 pièces. Chaque capture ou libération ajoute
15 points de mérite et chaque collecte 2. Un point vaut 1 XP et une demi-pièce arrondi par défaut sur le total. Quitter en cellule retire 25 % des
gains de la manche. Le cumul reste local dans `dh.gains`, sans compte ni
protection contre la modification. Les vibrations dépendent du navigateur.

## Vérification

Depuis la racine du dépôt avec Node 22 ou plus récent, lance
`node --test tests/*.cjs`. Les tests chargent les modèles et calculent les
chemins sur les deux cartes. Le DOM, le rendu GPU et les connexions réseau
sont simulés. Pour la recette sur téléphone, utiliser HTTPS et tester les
points suivants avec au moins trois appareils.

1. Tester Safari et Chrome, dans les deux orientations. Démarrer avec un micro refusé et un autre autorisé.
2. Traverser chaque escalier, tester une porte fermée puis ouverte, écouter derrière le mur, tirer contre un mur et à travers une porte ouverte.
3. Vérifier les communications d’un prisonnier, le voyant de chaque caméra, la libération collective et la fin au chrono.
4. Couper brièvement le réseau d’un survivant, puis tester une coupure de plus de 60 secondes. Faire quitter l’hôte, vérifier le chrono, la relève et la rotation à la relance.

## Lancement local

Le site peut être servi en HTTP sur localhost pour charger les modèles.

```bash
python3 -m http.server 8000
# puis ouvrir http://localhost:8000/
```

## Modes locaux

- **MULTIJOUEUR** — salons privés entre amis (voir plus haut). Au lancement,
  les survivants se cachent pendant que les chasseurs regardent la vidéo
  d’intro ; le décompte s’affiche en haut au centre et le chrono de la
  partie ne démarre qu’à la libération des chasseurs.
- **SOLO** — même phase de cachette contre le chasseur IA : chrono, bruits
  (pas, portes qui grincent), lampe torche à batterie limitée, niches de
  cachette, clé à trouver, cellule du sous-sol, trois impacts et c'est fini.
- **PERSONNAGES ET TENUES** — le vestiaire 3D.

## Contrôles

- **Tactile (pensé pour iPhone)** : joystick à gauche pour avancer, glisser sur
  l'écran pour diriger la caméra — les deux doigts en même temps fonctionnent.
  Boutons d'action à droite (interagir, lampe, accroupi, courir…).
- **Clavier/souris** : ZQSD ou WASD, Maj pour courir, C accroupi, X ramper,
  E interagir, F lampe, H soin, glisser la souris pour regarder.

## Les maisons

**Maison meublée** : la maison d'origine, entièrement meublée, avec garage,
cave, cellule au sous-sol et cachettes dans les meubles (armoires, lits,
canapés). La disposition de meubles enregistrée s'y applique.

**Maison vide — 4 niveaux** : sans meubles, quatre niveaux reliés par des
escaliers :

- **Sous-sol** : cellule (grille, prisonniers, caméras), chaufferie,
  buanderie, rangement et couloir.
- **Rez-de-chaussée** : entrée, salon, salle à manger, cuisine, bureau,
  WC et couloir.
- **Étage** : trois chambres, salle de bain et palier.
- **Grenier** : grand espace sous toit en pente et rangement.

Les portes s’ouvrent et se ferment, les sols changent selon les pièces
(parquet, moquette, carrelage, béton, vieux plancher du grenier) et les
cachettes sont des niches dans les murs. La clé, les batteries, la trousse
de soins et les munitions apparaissent au sol, répartis sur les niveaux.

## À propos du projet

Le jeu vient d’un export de Muse du 23 décembre 2026. La nouvelle maison est
développée dans ce dépôt GitHub. Les deux versions évoluent indépendamment.

Ces sources ne dépendent d'**aucun outillage
interne Muse** : c'est du HTML/JavaScript classique, tous les chemins sont
relatifs, et le jeu tourne tel quel sur n'importe quel hébergement statique
(GitHub Pages sous `/dark-house/` comme à la racine d'un domaine). La police Google Fonts est facultative. Le mode entre amis nécessite une connexion.

## Structure

```
index.html                  interface, rendu, audio, IA et éditeur
canvas.js                   rendu logiciel de secours si WebGL 2 est indisponible
match.js                    règles de manche et collisions
network.js                  salons et commandes WebRTC
assets/phrases.mp3          cinq répliques du chasseur
tests/                      vérifications Node
assets/three.min.js         Three.js + GLTFLoader, en local
assets/models/LICENSES.txt  licences des modèles 3D
assets/models/kaykit/       modèles KayKit (.gltf + .bin + texture)
assets/models/kenney/       modèles Kenney (.glb)
```

## Crédits et licences

- Meubles 3D : **KayKit Furniture Bits 1.0** (Kay Lousberg,
  <https://github.com/KayKit-Game-Assets/KayKit-Furniture-Bits-1.0>) et
  **Kenney Furniture Kit 2.0** (<https://kenney.nl/assets/furniture-kit>),
  tous deux sous licence **CC0** — textes complets dans
  `assets/models/LICENSES.txt`. Texture KayKit réduite et reteintée « nuit
  chaude » pour le jeu.
- Moteur 3D : **Three.js** (<https://threejs.org>), licence MIT.
- Sons : bruitages Web Audio et cinq répliques originales générées en français sans profil vocal. Aucune musique en partie.
- Le code du jeu lui-même n'a pas de licence accordée pour le moment : le dépôt
  est public pour jouer et regarder, pas pour republier le jeu.

### Essai avec deux onglets

Si la liaison WebRTC ne s’ouvre pas en quelques secondes, deux onglets du même
profil de navigateur peuvent échanger leurs données par BroadcastChannel sur
la même origine. Le salon indique « onglet local » à côté du joueur concerné.
Ce secours est limité à la simulation, aux actions et au chat écrit. Les voix
en direct et les connexions entre appareils différents utilisent WebRTC.
