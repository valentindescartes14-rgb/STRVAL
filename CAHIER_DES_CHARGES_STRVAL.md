# STRVAL — Cahier des charges artistique et consignes pour Mistral Code

## Objectif

Faire évoluer l'identité visuelle de STRVAL vers un univers de stratégie isométrique **steampunk grimdark**, marqué par le froid, la pénurie, l'industrie de récupération et une guerre humaine permanente.

Le projet doit conserver ses mécaniques, son fonctionnement et son architecture existante. La priorité est la transformation graphique, pas la réécriture du jeu.

## 1. Analyse préalable obligatoire

Avant toute modification :

- Examiner l'intégralité du dépôt GitHub.
- Identifier le moteur graphique, les technologies et les dépendances.
- Identifier le système de rendu des bâtiments, unités, terrains et interfaces.
- Repérer les fichiers responsables de l'interface, des animations et des assets.
- Distinguer strictement la logique de jeu du rendu graphique.
- Présenter un plan de modification et les risques avant de coder.

Ne supprimer aucune fonctionnalité existante pour simplifier le travail graphique. Ne pas remplacer une architecture sans justification et validation.

## 2. Direction artistique

### Intention générale

Le monde est froid, épuisé, industriel et en guerre depuis trop longtemps. Les populations ne vivent pas dans un décor steampunk élégant : elles réparent, récupèrent, renforcent et réutilisent tout ce qu'elles peuvent.

Le style doit évoquer une civilisation militarisée et ancienne, sans copier directement Frostpunk.

### Références historiques des soldats

Pour les silhouettes et l'identité militaire, s'inspirer des fusiliers et fantassins des guerres d'indépendance et de la guerre de Cent Ans : formes simples, équipement porté, couches de vêtements, protections fonctionnelles et identité de troupe.

La tenue de base peut emprunter certains éléments aux vêtements militaires populaires du XXe siècle, mais le résultat doit rester intemporel et cohérent avec l'uchronie.

Éviter :
- le tricorne et les couvre-chefs napoléoniens systématiques ;
- les uniformes contemporains reconnaissables ;
- les armures de science-fiction ;
- le steampunk fantaisiste et les engrenages décoratifs partout ;
- les néons modernes et les surfaces trop propres.

### Matières

Toile épaisse, laine, cuir usé, caoutchouc, métal riveté, pièces de récupération, coutures visibles, plaques réparées et éléments mécaniques exposés.

## 3. Palette et éclairage

Palette indicative :

- Charbon : `#252522`
- Métal sombre : `#45433D`
- Brun cuir : `#493529`
- Cuivre vieilli : `#785536`
- Rouge impérial : `#702E29`
- Gris neige sale : `#A9ADB0`
- Ambre lumineux : `#FFB45C`

L'éclairage intégré doit évoquer une température de couleur de **2700 K** : ambre chaud, localisé, doux mais visible dans la neige et le brouillard.

La lumière doit être intégrée aux vêtements, aux équipements et aux bâtiments. Elle n'est pas un simple accessoire décoratif : elle permet de travailler, de se repérer, de lire les instruments et de survivre.

Éviter de transformer les personnages en silhouettes couvertes de néons. Les sources lumineuses doivent être peu nombreuses, protégées et plausibles.

## 4. Terrain et bâtiments

Conserver la grille et la perspective isométrique existantes.

Faire évoluer progressivement :
- le terrain vers une neige sale, tassée, marquée par les déplacements et les activités ;
- les bâtiments vers le bois noirci, la tôle, la ferronnerie, les toiles militaires et les matériaux récupérés ;
- les installations vers des chaudières, conduites, cheminées et dispositifs mécaniques lisibles ;
- les fenêtres, lanternes et équipements vers une lumière ambre chaude ;
- les surfaces vers un aspect usé, réparé et entretenu avec difficulté.

Chaque bâtiment doit rester immédiatement identifiable par sa silhouette et sa fonction en jeu. La lisibilité stratégique prime sur le détail décoratif.

## 5. Identité des unités

Les quatre catégories doivent partager une base vestimentaire cohérente et une silhouette de faction reconnaissable.

### Citoyen
Vêtements civils adaptés au froid, couches de tissu, pièces récupérées, outils et éclairage rudimentaire.

### Milicien
Tenue civile renforcée, brassard ou signe d'appartenance, arme légère, sangles et quelques dispositifs mécaniques.

### Soldat
Tenue militaire complète, équipement plus organisé, fusil, protections fonctionnelles et dispositifs lumineux intégrés à la veste et aux vêtements.

### Berserk
Même famille visuelle, mais protections renforcées, armature mécanique et équipement lourd. Il doit rester un fantassin humain, pas devenir un chevalier en armure ou un robot.

La progression entre les classes doit se lire par accumulation d'équipements, de protections et de dispositifs, sans changer arbitrairement de civilisation ou de style.

## 6. Interface utilisateur

Faire évoluer l'interface vers un style industriel militaire :

- cadres en métal sombre ;
- bordures en cuivre vieilli ;
- fonds sombres texturés ;
- icônes gravées ou mécaniques ;
- typographie lisible ;
- boutons à aspect mécanique ;
- indicateurs lumineux ambre.

Conserver les informations, commandes, ressources, compteurs, interactions et proportions fonctionnelles de l'interface actuelle. Ne pas sacrifier la lisibilité à la décoration.

## 7. Intégration des illustrations de référence

Les fichiers du dossier `references/` sont des **références artistiques**, pas des sprites prêts à intégrer tels quels.

Les utiliser pour guider :
- la palette ;
- les matières ;
- les silhouettes ;
- les vêtements et équipements ;
- l'intégration de la lumière ;
- l'ambiance générale de l'interface et de l'environnement.

Ne pas afficher les planches de concept complètes comme unités en jeu. Produire des ressources adaptées au moteur :
- sprites individuels ;
- icônes ;
- illustrations de recrutement ;
- variantes de personnages ;
- textures de bâtiments ;
- éléments d'interface.

Respecter les proportions, l'échelle et la perspective isométrique déjà utilisées par le jeu. Vérifier les dimensions, le point d'ancrage, la transparence et les états d'animation nécessaires avant intégration.

## 8. Méthode de développement

Travailler par étapes courtes et vérifiables :

1. Analyse de l'architecture existante et inventaire des assets.
2. Mise en place de la palette et des variables graphiques centralisées.
3. Refonte d'un premier écran d'interface.
4. Refonte d'un petit échantillon de terrain.
5. Refonte d'un bâtiment représentatif.
6. Intégration d'un citoyen, d'un soldat et d'un berserk.
7. Ajout des éclairages et effets atmosphériques.
8. Tests de fonctionnement, de lisibilité et de performances.

Après chaque étape :
- lancer le jeu et vérifier le résultat ;
- vérifier que les mécaniques fonctionnent toujours ;
- vérifier la lisibilité à l'échelle réelle ;
- documenter les fichiers modifiés ;
- effectuer un commit Git distinct avec un message explicite.

Ne pas modifier plusieurs systèmes importants simultanément sans validation.

## 9. Premier prototype demandé

Avant de produire des dizaines de sprites, réaliser un prototype cohérent sur la grille actuelle comprenant :

- un petit secteur de terrain enneigé ;
- un bâtiment représentatif ;
- un citoyen ;
- un soldat ;
- un berserk ;
- quelques sources lumineuses ambre intégrées ;
- un extrait d'interface retravaillé.

Le prototype doit être intégré au jeu réel, pas seulement présenté sous forme d'une illustration.

## 10. Règle fondamentale

STRVAL doit rester un jeu de stratégie isométrique fonctionnel.

L'objectif n'est pas de transformer le jeu en illustration interactive, mais de donner l'impression que chaque bâtiment, chaque soldat et chaque objet appartient réellement à un monde industriel froid, épuisé et en guerre permanente.

**Préserver d'abord le jeu. Faire évoluer ensuite son apparence avec cohérence.**

## 11. Première réponse attendue de Mistral Code

Commencer par analyser le dépôt et fournir :

1. le moteur et la structure technique identifiés ;
2. les fichiers et dossiers qui contrôlent le rendu ;
3. la manière dont les sprites et images sont chargés ;
4. les contraintes de perspective, d'échelle et d'animation ;
5. un plan de travail par étapes ;
6. les éventuels risques pour les mécaniques existantes.

Ne commencer les modifications qu'après cette analyse.
