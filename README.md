# STRVAL

Prototype de **jeu de stratégie temps réel (RTS)** de gestion de civilisation,
dans un univers **steampunk napoléonien**.

## L'univers

- **Ambiance** : un monde gelé façon *Frostpunk*, des uniformes inspirés de l'Épire
  napoléonienne (tricorne, longs manteaux, épaulettes) recouverts de technologie
  steampunk (masques à gaz, engrenages, lanternes à vapeur).
- **Interface** : steampunk vivante — horloge à ampoules (lumière ~2700 K),
  acier, cuivre, laiton, courants d'énergie.
- **Facteur limitant** : la technologie vapeur impose des contraintes
  (pression, chaleur, maintenance) qui rendent chaque action plus difficile
  qu'avec la technologie moderne.

## Boucle de jeu

1. Des **Citoyens** (paysans) récoltent les ressources : nourriture, métal, pierre.
2. Un paysan peut être **transformé en bâtiment** (ex. caserne).
3. Recrutement d'unités : **Milicien** → **Soldat** → **Berserk**.
4. Affrontement de **vagues PvE**.

## Rôles

| Rôle | Devise |
| --- | --- |
| Citoyen | Se protéger. Tenir debout. |
| Milicien | Défendre. S'organiser. |
| Soldat | Combattre. Tenir la ligne. |
| Berserk | Ne plus reculer. |

## V0

Prototype jouable dans le navigateur (HTML5 / JS / Canvas), sans installation.

### Lancer la V0

Ouvre `index.html` dans un navigateur, ou active GitHub Pages et ouvre l'URL du site.

Contrôles : clic gauche pour sélectionner, glisser pour une sélection multiple,
double-clic pour sélectionner tout un type, clic droit pour donner un ordre.

### Nouveautés V0.7

- Multi-sélection de bâtiments : les commandes (recrutement, améliorations)
  s'appliquent à tous les bâtiments sélectionnés du même type
- Transformateur : multiplicateur de conversion x1 / x2 / x5
- Tour Tesla : améliorations distinctes Dégâts et Portée (3 niveaux chacune)
- Nouveau bâtiment : Mur (peu cher, résiste, ralentit les ennemis à proximité)
- Nouvelle unité militaire : Berserk (très cher, Âge de la Vapeur requis,
  consomme un Soldat de la garnison)

### Nouveautés V0.6

- Vitesse de jeu globale x1.5
- Limite de bâtiments par âge (10 + 2 par âge), affichée au Siège
- Soldats accessibles à partir de l'Âge du Laiton
- Patte graphique par âge : accents cuivre/laiton/vapeur/ions/plasma sur les
  bâtiments et les Soldats
- Expansion des bâtiments de production via les améliorations : chaque niveau
  agrandit le bâtiment, ajoute un module rattaché et +1 place d'ouvrier
  (Ferme 1→3, Mine 2→4, Carrière 2→4)

### Nouveautés V0.5

- Plafond d'ouvriers par bâtiment de production (Ferme 3, Mine 4, Carrière 4)
- Construction collaborative : plusieurs Citoyens sur le même chantier,
  la construction est d'autant plus rapide
- Améliorations militaires via l'Atelier : attaque, défense et vitesse des
  Soldats (3 niveaux, applicable aux Soldats existants et futurs)
- Les Âges font évoluer l'apparence des bâtiments (teinte Métal sombre +
  lumières ambre supplémentaires)
- Ajout de `build-standalone.js` / `strval.html` sur la branche standalone :
  fichier unique autonome pour jouer en local et le partager

### Direction artistique (V0.4+)

Refonte grimdark industriel selon `CAHIER_DES_CHARGES_STRVAL.md` et `references/` :
palette centralisée (`PALETTE` dans `game.js` : charbon, métal sombre, brun cuir,
cuivre vieilli, rouge impérial, neige sale, ambre ~2700 K), interface métal sombre
et cuivre vieilli. Mécaniques inchangées, travail par étapes validées visuellement.

### Nouveautés V0.3

- Main-d'œuvre généralisée : les bâtiments productifs ne tournent qu'avec des
  ouvriers affectés (clic droit sur le bâtiment avec des Citoyens sélectionnés)
- Améliorations : 3 niveaux par bâtiment productif (+50 % par niveau),
  panneau « Production » pour suivre production, ouvriers et améliorations
- Cooldown de 3 s sur les conversions du Transformateur
- Carte doublée en taille (1920 × 1200)
- Âges de civilisation depuis le Siège : Cuivre → Laiton → Vapeur → Ions → Plasma
  (coûts en ressources, +25 % de production par âge, déblocages : Tour Tesla
  à l'Âge du Laiton, améliorations niv. 2/3 selon l'âge)

### Nouveautés V0.2

- Vue isométrique 2.5D : sol en losanges, bâtiments en volume, sprites animés
- Hub de construction en cartes (icône, nom, coût) quand un Citoyen est sélectionné
- Anti-empilement : les unités se repoussent entre elles
- Tour Tesla : défense automatique par rayon lumineux
- Ferme, Mine, Carrière : production passive de ressources
- Transformateur : conversion des ressources entre elles (20 → 10)

### Nouveautés V0.1

- Sélection multiple d'unités et ordres de groupe
- Garnison : les Citoyens rentrent dans la caserne (clic droit dessus),
  le Soldat consomme un Citoyen de la garnison
- Bouton « Vague de test » à la place des vagues automatiques
- Transformateur alimentaire : la nourriture livrée là rapporte +50 %
- Atelier de recherche : outils améliorés (récolte plus rapide)
- Personnages détaillés et animés, bâtiments travaillés, fond pré-rendu en cache

### Tests

```
node tests/smoke.js
```

Simule une partie complète sous Node (DOM stubbé) : collecte, construction,
recrutement, combat, vagues, victoire et défaite.
