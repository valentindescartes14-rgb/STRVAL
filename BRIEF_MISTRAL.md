# STRVAL : consignes de session (vérificateur : Claude)

## Avant tout
- Base de travail : `vibe/v05-correctifs-81daa6`. `strval.html` (branche standalone) est encore en V0.4.
- Fusionner v05, le build autonome et le cahier des charges (branche docs) dans `main`.
- Lire `CAHIER_DES_CHARGES_STRVAL.md`. Une tâche = un commit = une capture d'écran avant/après.
- Lancer `tests/smoke.js` après chaque tâche. Le rendu ne modifie jamais les règles.

## Tâches, dans l'ordre (cocher quand validé)
1. [ ] Intégrer `graphismes.js` après `game.js` (et dans `build-standalone.js`).
2. [ ] Caméra : déplacement (ZQSD, flèches, bords) et zoom molette. Adapter `project`/`unproject` et redessiner le fond.
   Accepté si sélection et placement restent exacts à tous les zooms.
3. [ ] Raccourcis par codes physiques (`event.code`) pour AZERTY : groupes Ctrl+1..9, Échap, H = retour au Siège.
4. [ ] Interface plein écran : barre haute sur une ligne (horloge MM:SS à droite), mini-carte, carte de commande en bas.
5. [ ] Panneau Production : afficher « Aucun bâtiment productif » quand il est vide.
6. [ ] Infobulles sur chaque commande : coût, durée, et raison si grisée.
7. [ ] Sprites : un citoyen puis un soldat (8 directions, marche), d'après `references/`.
8. [ ] Une silhouette propre par bâtiment (tente, tour, chaudière, grange).
9. [ ] Titre du menu : la version affichée doit venir d'une seule constante.

## Rapport de fin de session
Fait / non fait / fichiers modifiés / captures / questions pour Claude.
