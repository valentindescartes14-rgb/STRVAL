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

Contrôles : clic gauche pour sélectionner, clic droit pour donner un ordre.

### Tests

```
node tests/smoke.js
```

Simule une partie complète sous Node (DOM stubbé) : collecte, construction,
recrutement, combat, vagues, victoire et défaite.
