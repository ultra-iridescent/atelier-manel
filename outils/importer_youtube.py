"""
Range les vidéos téléchargées dans sources/_import/ et les ajoute au catalogue.

python outils/importer_youtube.py
Les titres français, catégories et difficultés sont choisis ici, à la main (liste VIDEOS).
Une vidéo déjà présente dans catalogue.json n'est pas ajoutée deux fois.
"""
import glob
import json
import os
import re
import shutil
import sys
import unicodedata

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMP = os.path.join(ROOT, "sources", "_import")

# id YouTube : (préfixe, catégorie, difficulté, titre français)
VIDEOS = {
    "S3N6t6i1Uxw": ("dls", "poses", 2, "Mieux dessiner les poses en 7 minutes"),
    "Q-GywBjLg-4": ("dls", "motivation", 1, "Bloquée dans ton dessin ? Regarde ça"),
    "dZabW9rotEQ": ("dls", "fondamentaux", 1, "Dessiner n'importe quel objet en 5 étapes"),
    "6TJL57aEsog": ("dls", "motivation", 1, "Les méthodes pour apprendre à dessiner, classées"),
    "bv0RzXK5ZIk": ("dls", "anatomie-bas-du-corps", 2, "Pourquoi tes jambes ont l'air fausses ? La solution"),
    "B4vfHKKjGy8": ("dls", "couleurs", 2, "La couleur à mettre dans chaque dessin"),
    "XeIR7P82aPU": ("pik", "fondamentaux", 1, "Commencer à dessiner quand on débute"),
    "7ntOvwLzRtg": ("pik", "fondamentaux", 1, "La première chose que tout artiste devrait apprendre"),
    "cFKY2t5EvoU": ("pik", "visage", 1, "Dessiner une tête simple quand on débute"),
    "INRquokRNt8": ("pik", "visage", 2, "L'erreur à éviter en construisant une tête"),
    "9gv-VGVjir4": ("pik", "visage", 2, "Dessiner un visage étape par étape"),
    "u7xcWi_6yIQ": ("pik", "visage", 2, "Mieux dessiner les visages en une semaine"),
    "oD6XnnSJxAc": ("pik", "yeux", 1, "Dessiner les yeux"),
    "Qzv1WW45TTo": ("pik", "cheveux", 2, "Dessiner les cheveux"),
    "2OdCGrQGlHs": ("pik", "expressions", 2, "Mieux dessiner les expressions"),
    "KJplQ6jDQC0": ("pik", "mains", 2, "Apprendre les mains en une semaine"),
    "hUA2V6E1a0w": ("pik", "anatomie-haut-du-corps", 2, "Dessiner les bras"),
    "zZPL3AdIUpo": ("pik", "poses", 2, "Dessiner le corps"),
    "ip_EI4pvx1k": ("pik", "poses", 2, "Des boîtes au corps humain"),
    "PK--v1cqI_0": ("pik", "poses", 2, "Mieux dessiner le corps avec la construction"),
    "t-8FuHla3H0": ("pik", "poses", 3, "N'importe quelle pose, sous n'importe quel angle"),
    "iNbrwNspDFE": ("pik", "poses", 3, "Dessiner des poses dynamiques"),
    "xOK6rjx3ikA": ("pik", "vetements-plis", 2, "Dessiner les plis des vêtements"),
    "csvX1JMAl6g": ("pik", "ombres-lumiere", 2, "Le guide complet de l'ombrage"),
    "akVAWghc_KE": ("pik", "couleurs", 2, "La théorie des couleurs expliquée"),
    "JWTcTUNXcOg": ("pik", "couleurs", 2, "Les valeurs : à étudier avant la couleur"),
    "-wK7gADHjJ0": ("pik", "trait-encrage", 2, "Pourquoi ton encrage est moins beau que ton croquis"),
    "wEhw3chk2d0": ("pik", "animaux", 2, "Mieux dessiner les chats"),
    "CqUFjcRlwmQ": ("pik", "motivation", 1, "Aimer dessiner, même sans se trouver douée"),
    "8F30ezcGZDg": ("pik", "motivation", 1, "Le perfectionnisme et comment s'en libérer"),
    "32UT2yuKpf0": ("pik", "motivation", 1, "Reprendre le dessin après une pause"),
    "i3l0crOwtMw": ("pik", "motivation", 1, "Peut-on vraiment apprendre à dessiner en 30 jours ?"),
    "PkHNpI9rv9I": ("tl", "timelapse", 3, "Une illustration spectaculaire, sans se fatiguer"),
    "XtYAscNx9js": ("tl", "timelapse", 2, "Redessiner un vieux dessin après 7 ans de pratique"),
    "c8S13Pp4xlI": ("tl", "timelapse", 3, "Une illustration toute douce"),
    "dkBNSuqHMf4": ("tl", "timelapse", 3, "Peindre une illustration très colorée"),
    "zAp-bkGaAhs": ("tl", "timelapse", 3, "Peindre dans un style pastel"),
}


def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")[:50]


def main():
    cat_path = os.path.join(ROOT, "catalogue.json")
    cat = json.load(open(cat_path, encoding="utf-8"))
    deja = {t.get("youtube") for t in cat["tutoriels"]}
    compte = {}
    for t in cat["tutoriels"]:
        p = t["id"].split("-")[0]
        compte[p] = max(compte.get(p, 0), int(t["id"].rsplit("-", 1)[1]) if t["id"].rsplit("-", 1)[1].isdigit() else 0)
    ajout = 0
    for yt, (pre, categorie, diff, titre) in VIDEOS.items():
        if yt in deja:
            continue
        src = next(iter(glob.glob(os.path.join(IMP, "*", yt + ".mp4"))), None)
        info = next(iter(glob.glob(os.path.join(IMP, "*", yt + ".info.json"))), None)
        if not src or not info:
            print("absente, ignorée :", yt)
            continue
        meta = json.load(open(info, encoding="utf-8"))
        compte[pre] = compte.get(pre, 0) + 1
        tid = f"{pre}-{compte[pre]:03d}"
        rel = f"sources/videos/{categorie}/{tid}_{slug(titre)}.mp4"
        os.makedirs(os.path.dirname(os.path.join(ROOT, rel)), exist_ok=True)
        shutil.move(src, os.path.join(ROOT, rel))
        entry = {"id": tid, "titre_fr": titre, "titre_original": meta.get("title"), "createur": meta.get("channel"),
                 "format": "long", "categorie": categorie, "difficulte": diff, "fichier": rel, "youtube": yt,
                 "sous_titres_en": None, "analyse": "a_faire"}
        # sous-titres : les manuels (« en ») de préférence, sinon les automatiques (« en-orig »)
        for lang in ("en", "en-orig"):
            vtt = os.path.join(os.path.dirname(src), f"{yt}.{lang}.vtt")
            if os.path.exists(vtt):
                dst = f"sources/sous-titres-en/{tid}.en.vtt"
                shutil.copyfile(vtt, os.path.join(ROOT, dst))
                entry["sous_titres_en"] = dst
                break
        cat["tutoriels"].append(entry)
        ajout += 1
    # vidéos lues seulement avec le lecteur YouTube : infos, miniature et sous-titres, pas de fichier vidéo
    from videos_en_ligne import VIDEOS_EN_LIGNE
    yt_dir = os.path.join(IMP, "yt")
    for yt, (pre, categorie, diff, titre) in VIDEOS_EN_LIGNE.items():
        info = os.path.join(yt_dir, yt + ".info.json")
        if yt in deja or not os.path.exists(info):
            if yt not in deja:
                print("infos absentes, ignorée :", yt)
            continue
        meta = json.load(open(info, encoding="utf-8"))
        compte[pre] = compte.get(pre, 0) + 1
        tid = f"{pre}-{compte[pre]:03d}"
        entry = {"id": tid, "titre_fr": titre, "titre_original": meta.get("title"), "createur": meta.get("channel"),
                 "format": "long", "categorie": categorie, "difficulte": diff, "youtube": yt,
                 "secondes": int(meta.get("duration") or 0), "sous_titres_en": None, "analyse": "a_faire"}
        mini = os.path.join(yt_dir, yt + ".jpg")
        if os.path.exists(mini):
            dst = f"sources/miniatures-youtube/{tid}.jpg"
            os.makedirs(os.path.join(ROOT, "sources", "miniatures-youtube"), exist_ok=True)
            shutil.copyfile(mini, os.path.join(ROOT, dst))
            entry["miniature_source"] = dst
        for lang in ("en", "en-orig"):
            vtt = os.path.join(yt_dir, f"{yt}.{lang}.vtt")
            if os.path.exists(vtt):
                dst = f"sources/sous-titres-en/{tid}.en.vtt"
                shutil.copyfile(vtt, os.path.join(ROOT, dst))
                entry["sous_titres_en"] = dst
                break
        cat["tutoriels"].append(entry)
        deja.add(yt)
        ajout += 1
    json.dump(cat, open(cat_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print(f"{ajout} vidéos ajoutées au catalogue")


if __name__ == "__main__":
    main()
