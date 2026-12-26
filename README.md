# DARK HOUSE

[Ouvrir le jeu](https://hugotronel-boop.github.io/dark-house/) · [Découvrir Les Ormes](https://hugotronel-boop.github.io/dark-house/?maison=ormes) · [Monter à bord de L’Alcyon](https://hugotronel-boop.github.io/dark-house/?maison=alcyon)

Pour explorer sans chasseur ni chronomètre, choisis une carte puis **Visiter**.

Le clair de lune passe par les fenêtres. Les luminaires, les écrans et la cheminée restent éteints.
En visite comme en partie, tu démarres dans le noir. Appuie sur **Lampe** pour allumer ou éteindre ta torche.

## Partie entre amis

Choisis **Jouer entre amis**, saisis ton pseudo et crée un salon. Les autres
joueurs ouvrent la même version et entrent ton code à huit caractères. Restez
dans l’onglet pendant la manche. Le micro se lance uniquement via **Micro**.
Il se coupe en arrière-plan et en fin de partie.

- L’hôte choisit de 1 à 3 chasseurs pour 2 à 8 joueurs, en gardant au moins un survivant. Durées de 5, 8, 10 ou 15 minutes. Chacun prend la chasse à tour de rôle.
- Choisis entre la maison meublée d’origine, **Les Ormes** et le paquebot **L’Alcyon**. L’hôte choisit la carte du salon. En solo ou en visite, le choix se fait sur l’accueil. Changer de maison recharge la page et conserve le salon.
- La chasse commence près de la cellule avec six balles. **+1 balle** consomme une cartouche et **Barillet** utilise un barillet de remplacement. Les deux se trouvent dans la maison. Les obstacles arrêtent les tirs. Un chasseur peut fouiller les cachettes.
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
`node --test tests/*.cjs` pour les règles et le paquebot.
Complète avec `DH_MAP=0 node --test tests/scene.cjs` et
`DH_MAP=1 node --test tests/scene.cjs` pour les deux maisons. Les tests chargent les modèles 3D,
contrôlent les trajets, les cachettes et les objets à ramasser. Le DOM,
le rendu GPU et les connexions réseau sont simulés. Pour la recette sur téléphone, utiliser HTTPS et tester les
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
- **SOLO** — cache-toi pendant le décompte puis échappe au chasseur IA.
  Trouve la clé pour libérer les prisonniers. Au troisième impact, tu perds.
- **Ramper** permet de passer sous les tables et les bureaux sur les trois cartes. Ressors du plateau avant de te relever.
- **VISITER** — explore librement, ouvre les portes et essaie les cachettes.
  Le bandeau de visite indique la pièce où tu te trouves.
- **PERSONNAGES ET TENUES** — le vestiaire 3D.

## Contrôles

Maintiens **Vue 3e** et glisse le doigt sur le bouton pour tourner autour de ton personnage. Relâche pour retrouver ta vue et ta direction initiales.

- **Tactile (pensé pour iPhone)** : joystick à gauche pour avancer, glisser sur
  l'écran pour diriger la caméra — les deux doigts en même temps fonctionnent.
  Boutons d'action à droite (interagir, lampe, accroupi, courir…).
- **Clavier/souris** : ZQSD ou WASD, Maj pour courir, C accroupi, X ramper,
  E interagir, F lampe, H soin, glisser la souris pour regarder.

## Les cartes

**Maison meublée** : la maison d'origine, entièrement meublée, avec garage,
cave, cellule au sous-sol et cachettes dans les meubles (armoires, lits,
canapés). La disposition de meubles enregistrée s'y applique.

**Les Ormes** est une maison familiale meublée sur quatre niveaux.
Trois escaliers relient les pièces sans écran de chargement.

- Au **sous-sol**, la salle de garde fait face à la cellule. La buanderie
  offre un deuxième chemin. La chaufferie et la cave à vin communiquent.
- Au **rez-de-chaussée**, le vestibule donne sur le salon avec son piano
  et sa cheminée en pierre. La salle à manger relie la cuisine au bureau.
  La galerie mène aux WC et au grand escalier.
- À **l’étage**, le palier dessert trois chambres, une salle de bain et
  une bibliothèque. Le dressing offre une autre sortie à la chambre parentale.
- Au **grenier**, les poutres apparentes surplombent un atelier de peinture,
  des archives, des caisses et un vieux canapé.

Les 27 cachettes se trouvent dans les armoires, sous les lits, sous les tables
et bureaux ou derrière les canapés. Les vases peuvent tomber et trahir un
passage. Cherche aussi la clé et les piles sur les meubles, à tous les étages.
Les pas changent selon le sol et les marches peuvent grincer.

### L’Alcyon

Le paquebot comporte quatre ponts. Deux escaliers relient chaque paire de
ponts voisins. Les panneaux au-dessus des marches indiquent la destination.

- Le **pont A** abrite la cellule, le poste de garde, la soute à bagages, les vestiaires et les moteurs.
- Le **pont B** réunit la réception, le restaurant, l’office, les cuisines et le salon panoramique. En visite, tourne le dos au comptoir pour monter aux cabines.
- Le **pont C** dessert l’infirmerie et cinq cabines. Une porte relie les cabines 202 et 204.
- Le **pont D** donne sur la piscine intérieure, la passerelle et la cabine du capitaine.

Chacune des six cabines propose au moins une armoire et une cachette sous
le lit. Les 32 cachettes du navire comprennent aussi les recoins derrière
les canapés et sous les tables et bureaux. En multijoueur, le chasseur peut
ouvrir une armoire et forcer le joueur qui s’y cache à sortir.
Les prisonniers peuvent observer la cellule, la réception, la coursive et
la piscine depuis les quatre caméras.

## À propos du projet

Le jeu vient d’un export de Muse du 23 décembre 2026. La nouvelle maison est
développée dans ce dépôt GitHub. Les deux versions évoluent indépendamment.

Ces sources ne dépendent d'**aucun outillage
interne Muse** : c'est du HTML/JavaScript classique, tous les chemins sont
relatifs, et le jeu tourne tel quel sur n'importe quel hébergement statique
(GitHub Pages sous `/dark-house/` comme à la racine d'un domaine). La police Google Fonts est facultative. Le mode entre amis nécessite une connexion.

## Structure

```
index.html                  coquille : musique de menu en boucle, cadre du jeu
jeu.html                    interface, rendu, audio, IA et éditeur
alcyon.js                   ponts, aménagements, hublots et objets du paquebot
ormes.js                    plan, escaliers, mobilier et objets des Ormes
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
