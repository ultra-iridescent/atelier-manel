"""
Prépare les données du site à partir de catalogue.json.

Lance-le après chaque ajout de vidéo :  python outils/construire.py
- crée une miniature par vidéo (ressources-generees/miniatures/<id>.jpg), sauf si elle existe déjà
- nettoie les sous-titres anglais (ressources-generees/sous-titres/) et y relie la traduction française si elle existe
- reels : sous-titres et fiche mémo à partir de ressources-generees/textes-reels/ (texte de l'écran + traduction)
- écrit assets/data/catalogue.js, que toutes les pages du site lisent

Les fichiers sources (sources/) ne sont jamais modifiés.
"""
import glob
import json
import os
import re
import shutil
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sous_titres as st  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEXTES = os.path.join(ROOT, "ressources-generees", "textes-reels")
REELS_FR = {}
MINI = os.path.join(ROOT, "ressources-generees", "miniatures")
SUBS = os.path.join(ROOT, "ressources-generees", "sous-titres")
OUT = os.path.join(ROOT, "assets", "data", "catalogue.js")
FFMPEG, FFPROBE = shutil.which("ffmpeg"), shutil.which("ffprobe")
NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0)


def run(args):
    return subprocess.run(args, stdin=subprocess.DEVNULL, capture_output=True, text=True,
                          encoding="utf-8", errors="replace", creationflags=NO_WINDOW)


def probe(path):
    info = json.loads(run([FFPROBE, "-v", "error", "-print_format", "json", "-show_streams", "-show_format", path]).stdout or "{}")
    streams = info.get("streams", [])
    video = next(s for s in streams if s.get("codec_type") == "video" and not s.get("disposition", {}).get("attached_pic"))
    cover = next((s["index"] for s in streams if s.get("disposition", {}).get("attached_pic")), None)
    return float(info["format"]["duration"]), int(video["width"]), int(video["height"]), cover


def make_thumb(src, dst, duration, vertical, cover):
    if cover is not None:  # tutos YouTube : on reprend leur miniature d'origine
        r = run([FFMPEG, "-nostdin", "-y", "-v", "error", "-i", src, "-map", f"0:{cover}", "-frames:v", "1",
                 "-vf", "scale=640:-2", "-q:v", "3", dst])
        if r.returncode == 0 and os.path.exists(dst):
            return
    # reels : image vers 80 % de la vidéo, quand le dessin est presque fini
    at = duration * (0.8 if vertical else 0.1)
    run([FFMPEG, "-nostdin", "-y", "-v", "error", "-ss", f"{at:.2f}", "-i", src, "-frames:v", "1",
         "-vf", "scale=360:-2" if vertical else "scale=640:-2", "-q:v", "3", dst])


def charger_reels_fr():
    fr = {}
    for f in sorted(glob.glob(os.path.join(TEXTES, "fr-*.json"))):
        fr.update({k: v for k, v in json.load(open(f, encoding="utf-8")).items() if not k.startswith("_")})
    return fr


def reel(tid, fr):
    """Sous-titres FR/EN synchronisés sur le texte de l'écran + fiche mémo (étapes 'e', conseils 'c')."""
    en_path = os.path.join(TEXTES, tid + ".en.json")
    segs = json.load(open(en_path, encoding="utf-8")) if os.path.exists(en_path) else []
    lignes = [(segs[i], txt, kind) for i, txt, kind in fr.get("s", []) if i < len(segs)]
    pistes = []
    if lignes:
        st.ecrire(os.path.join(SUBS, tid + ".fr.vtt"), [(s["debut"], s["fin"], txt) for s, txt, _ in lignes])
        st.ecrire(os.path.join(SUBS, tid + ".en.vtt"), [(s["debut"], s["fin"], s["texte"]) for s in segs])
        pistes = [{"langue": "fr", "nom": "Français", "fichier": f"ressources-generees/sous-titres/{tid}.fr.vtt"},
                  {"langue": "en", "nom": "Anglais (texte de l'écran)", "fichier": f"ressources-generees/sous-titres/{tid}.en.vtt"}]
    etapes = fr.get("etapes") or [txt for _, txt, k in lignes if k == "e"]
    conseils = [txt for _, txt, k in lignes if k == "c"]
    fiche = {"objectif": fr.get("o", ""), "etapes": etapes, "conseils": conseils,
             "source": "texte de la vidéo, traduit" if not fr.get("etapes") else
                       ("étapes décrites d'après les images" if not lignes else "texte de la vidéo et images")}
    return pistes, fiche


def main():
    global REELS_FR
    REELS_FR = charger_reels_fr()
    if not (FFMPEG and FFPROBE):
        sys.exit("ffmpeg est introuvable : installe-le puis relance.")
    os.makedirs(MINI, exist_ok=True)
    os.makedirs(SUBS, exist_ok=True)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    cat = json.load(open(os.path.join(ROOT, "catalogue.json"), encoding="utf-8"))
    items, missing = [], []
    for t in cat["tutoriels"]:
        src = os.path.join(ROOT, t["fichier"]) if t.get("fichier") else None
        thumb = os.path.join(MINI, t["id"] + ".jpg")
        if src and os.path.exists(src):
            duration, w, h, cover = probe(src)
            vertical = h > w
            if not os.path.exists(thumb):
                if "miniature_seconde" in t:  # image choisie à la main (ex. miniature d'origine inadaptée)
                    run([FFMPEG, "-nostdin", "-y", "-v", "error", "-ss", str(t["miniature_seconde"]), "-i", src, "-frames:v", "1",
                         "-vf", "scale=360:-2" if vertical else "scale=640:-2", "-q:v", "3", thumb])
                else:
                    make_thumb(src, thumb, duration, vertical, cover)
        elif t.get("youtube") and t.get("secondes"):  # lue seulement avec le lecteur YouTube
            duration, vertical = t["secondes"], False
            if not os.path.exists(thumb) and t.get("miniature_source"):
                run([FFMPEG, "-nostdin", "-y", "-v", "error", "-i", os.path.join(ROOT, t["miniature_source"]),
                     "-vf", "scale=640:360:force_original_aspect_ratio=increase,crop=640:360", "-q:v", "3", thumb])
        else:
            missing.append(t["id"])
            continue
        item = {k: v for k, v in t.items() if k not in ("sous_titres_en", "miniature_seconde", "miniature_source")}
        item.update(secondes=round(duration), vertical=vertical,
                    miniature=f"ressources-generees/miniatures/{t['id']}.jpg")
        pistes = []
        if t.get("sous_titres_en"):  # tutos longs : sous-titres anglais nettoyés, puis traduction automatique si elle existe
            st.ecrire(os.path.join(SUBS, t["id"] + ".en.vtt"), st.phrases(st.lire(os.path.join(ROOT, t["sous_titres_en"]))))
            if os.path.exists(os.path.join(SUBS, t["id"] + ".fr.vtt")):
                pistes.append({"langue": "fr", "nom": "Français (traduction automatique)", "fichier": f"ressources-generees/sous-titres/{t['id']}.fr.vtt"})
            pistes.append({"langue": "en", "nom": "Anglais", "fichier": f"ressources-generees/sous-titres/{t['id']}.en.vtt"})
        elif t["id"] in REELS_FR:  # reels : texte relevé à l'écran (OCR) et traduit à la main
            pistes, item["fiche"] = reel(t["id"], REELS_FR[t["id"]])
        if pistes:
            item["sous_titres"] = pistes
        items.append(item)
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write("// Fichier généré par outils/construire.py — ne pas modifier à la main, modifier catalogue.json\n")
        f.write("window.CATALOGUE = " + json.dumps(items, ensure_ascii=False, indent=1) + ";\n")
    print(f"{len(items)} tutoriels écrits dans assets/data/catalogue.js")
    if missing:
        print("Fichiers vidéo introuvables (ignorés) :", ", ".join(missing))


if __name__ == "__main__":
    main()
