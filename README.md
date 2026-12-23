# DARK HOUSE — prototype solo

Cache-cache horreur à la première personne, dans une maison plongée dans le noir.
Le chasseur entend tes pas et voit ta lampe. Trouve la clé, libère la cellule du
sous-sol, et tiens jusqu'à la fin du chrono sans te faire attraper.

Ce dépôt contient un **prototype jouable en solo contre un chasseur IA**, issu du
cahier des charges multijoueur de Hugo (2 à 8 joueurs, 1 à 3 chasseurs contre des
survivants, furtivité sonore, prison au sous-sol, clé unique). Le multijoueur
n'est pas dans cette version : ici, un seul joueur, un chasseur contrôlé par l'IA.

## Jouer

Version jouable (GitHub Pages) : <https://hugotronel-boop.github.io/dark-house/>

Le jeu est 100 % statique : `index.html` + le dossier `assets/` (Three.js et les
modèles 3D). Aucun serveur, aucun compte, aucune installation. Pour le lancer en
local, sers le dossier en HTTP (les modèles 3D ne se chargent pas depuis un
`file://`) :

```bash
python3 -m http.server 8000
# puis ouvrir http://localhost:8000/
```

## Les trois modes

- **JOUER** — la partie solo : chrono, chasseur IA qui patrouille, entend les
  bruits (pas, portes qui grincent, objets) et voit ta lampe torche. Batterie
  limitée, cachettes (armoires, sous les lits…), clé à trouver, cellule du
  sous-sol, trois impacts de revolver et c'est fini.
- **VISITER LA MAISON** — exploration libre, sans chasseur et sans chrono,
  lampe illimitée. Toutes les pièces, sous-sol et cellule compris.
- **PLACER LES MEUBLES** — l'éditeur : inventaire complet des meubles et décors,
  placement au doigt (glisser, rotation, hauteur, duplication), vue haute,
  annuler/rétablir. **ENREGISTRER** applique ta disposition partout (partie,
  visite, collisions, cachettes, navigation du chasseur). **Exporter** produit un
  fichier `dark-house-modele.json` que tu peux partager ou réimporter avec
  **Importer un modèle JSON**.

## Contrôles

- **Tactile (pensé pour iPhone)** : joystick à gauche pour avancer, glisser sur
  l'écran pour diriger la caméra — les deux doigts en même temps fonctionnent.
  Boutons d'action à droite (interagir, lampe, accroupi, courir…).
- **Clavier/souris** : ZQSD ou WASD, Maj pour courir, C accroupi, X ramper,
  E interagir, F lampe, H soin, glisser la souris pour regarder.

## Ta disposition de meubles

La disposition que tu enregistres dans l'éditeur vit **dans le navigateur de
chaque joueur** (`localStorage`) : elle ne quitte pas ton appareil, ne se
synchronise pas entre téléphones, et peut disparaître si le navigateur efface
ses données de site. Pour la garder ou la partager, utilise **Exporter**.

## La maison

Depuis l’entrée, la porte de gauche mène au salon. À droite, la galerie longe le
bureau et rejoint le couloir des chambres. La salle de bain relie la chambre
parentale à la chambre d’enfant. La cuisine communique avec le salon et la salle
à manger.

Au bout du couloir, le palier donne sur le garage et le premier escalier de la
cave. Un second escalier part du garage. Les deux débouchent près de la
chaufferie et de la cellule. En visite libre, le bandeau en haut de l’écran
indique le nom de la pièce.

Les meubles et brouillons de ce plan utilisent des sauvegardes distinctes
(version 2). Les anciennes données restent dans le navigateur. Les exports
version 1 correspondent à l’ancien plan et ne peuvent pas être importés
dans cette maison.

## À propos du projet

Le jeu vient d’un export de Muse du 23 décembre 2026. La nouvelle maison est
développée dans ce dépôt GitHub. Les deux versions évoluent indépendamment.

Ces sources ne dépendent d'**aucun outillage
interne Muse** : c'est du HTML/JavaScript classique, tous les chemins sont
relatifs, et le jeu tourne tel quel sur n'importe quel hébergement statique
(GitHub Pages sous `/dark-house/` comme à la racine d'un domaine). La seule
ressource externe est la police Google Fonts, facultative : sans réseau, le jeu
retombe sur les polices système.

## Structure

```
index.html                  le jeu complet (interface, IA, éditeur, sons)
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
- Sons : synthétisés en WebAudio, aucun fichier audio, aucune musique.
- Le code du jeu lui-même n'a pas de licence accordée pour le moment : le dépôt
  est public pour jouer et regarder, pas pour republier le jeu.
