# L'Atelier de Manel

## Ouvrir le site
Double-clic sur **Ouvrir l'atelier.bat**. Le navigateur s'ouvre sur http://localhost:8790/.
Garde la fenêtre noire ouverte pendant l'utilisation.

La progression, les favoris et la galerie sont enregistrés **dans le navigateur, pour cette adresse**.
Il faut donc toujours ouvrir l'atelier de la même façon, avec le même navigateur.
Pense à télécharger une sauvegarde de temps en temps (page Progrès › Sauvegarde).

## Ajouter des vidéos
1. Range le fichier dans `sources/videos/<catégorie>/`.
2. Ajoute une entrée dans `catalogue.json` : id, titre_fr, categorie, difficulte (1 à 3), fichier.
   Pour forcer l'image de la miniature : `"miniature_seconde": 42`.
3. Lance `python outils/construire.py` : il crée la miniature et met à jour le site.

## Ajouter des vidéos YouTube
1. Télécharge-les dans `sources/_import/tuto/` avec yt-dlp (vidéo + sous-titres anglais + `--write-info-json`).
2. Ajoute leur titre français, catégorie et difficulté dans `outils/importer_youtube.py` (liste VIDEOS), puis lance-le.
3. `python outils/construire.py`, puis `python outils/traduire.py` (sous-titres français automatiques, hors ligne),
   puis de nouveau `python outils/construire.py` pour relier les traductions.

## Reels : texte de l'écran et fiches
- `python outils/textes_reels.py` relève le texte écrit à l'écran (OCR de Windows, hors ligne).
- Les traductions et fiches sont dans `ressources-generees/textes-reels/fr-*.json`
  (`o` = objectif, `s` = [n° du texte, traduction, "e" étape / "c" conseil / "" simple sous-titre]).

## Ajouter une fiche mémo
Dans `catalogue.json`, ajoute à la vidéo :
```json
"fiche": { "objectif": "…", "etapes": ["…", "…"], "conseils": ["…"] }
```
puis relance `python outils/construire.py`.

## Organisation
- `sources/` : fichiers d'origine, jamais modifiés
- `ressources-generees/` : miniatures et sous-titres produits par le script
- `assets/` : le site (style, scripts, données)
- `assets/data/programmes.js` : programme de 30 jours, parcours et catégories (modifiable à la main)
