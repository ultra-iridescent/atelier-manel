"""
Récupère le texte écrit à l'écran dans les reels (OCR intégré à Windows, hors ligne).

python outils/textes_reels.py
- prend 1 image par seconde de chaque reel du catalogue qui n'a pas encore de texte extrait
- lit le texte avec outils/ocr.ps1
- enlève le bruit (filigrane, « abonne-toi », liste des membres, étiquettes isolées)
- écrit ressources-generees/textes-reels/<id>.en.json : [{"debut": s, "fin": s, "texte": "..."}]

C'est un relevé de ce qui est vraiment écrit dans la vidéo : la traduction française se fait ensuite, à part.
"""
import difflib
import json
import os
import re
import shutil
import subprocess
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "ressources-generees", "textes-reels")
NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0)
BRUIT = re.compile(r"@|more tips|subscribe|thanks to (all )?my members|tool link|check out the full|full video|full illustration in"
                   r"|let me know|comment if|what do you think|did this help|which (one|style|hairstyle|expression)", re.I)


def propre(texte):
    lignes = []
    for l in texte.splitlines():
        l = l.strip()
        if not l or BRUIT.search(l):
            continue
        mots = re.findall(r"[A-Za-z']+", l)
        if len(mots) < 2:  # étiquettes isolées sur le dessin : « EYEBROW », « 1 », « Lats »…
            continue
        lignes.append(l)
    t = " ".join(lignes)
    return re.sub(r"\s+", " ", t).strip()


def main():
    os.makedirs(OUT, exist_ok=True)
    data = json.load(open(os.path.join(ROOT, "catalogue.json"), encoding="utf-8"))["tutoriels"]
    todo = [t for t in data if t.get("format") == "reel" and not os.path.exists(os.path.join(OUT, t["id"] + ".en.json"))]
    if not todo:
        print("Rien à faire : tous les reels ont déjà leur texte.")
        return
    tmp = tempfile.mkdtemp(prefix="ocr-")
    try:
        for t in todo:
            subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", os.path.join(ROOT, t["fichier"]), "-vf", "fps=1,scale=720:-2",
                            "-q:v", "3", os.path.join(tmp, t["id"] + "__%04d.jpg")], creationflags=NO_WINDOW)
        print(f"{len(todo)} reels découpés, lecture du texte…")
        res_path = os.path.join(tmp, "ocr.json")
        subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", os.path.join(ROOT, "outils", "ocr.ps1"),
                        "-Dossier", tmp, "-Sortie", res_path], creationflags=NO_WINDOW, check=True)
        ocr = json.load(open(res_path, encoding="utf-8-sig"))
        par_video = {}
        for nom, texte in ocr.items():
            vid, sec = nom[:-4].rsplit("__", 1)
            par_video.setdefault(vid, []).append((int(sec) - 1, propre(texte)))
        for vid, frames in par_video.items():
            frames.sort()
            segs = []
            for sec, txt in frames:
                if not txt:
                    continue
                if segs and difflib.SequenceMatcher(None, segs[-1]["texte"].lower(), txt.lower()).ratio() > 0.75:
                    segs[-1]["fin"] = sec + 1
                    if len(txt) > len(segs[-1]["texte"]):  # le texte s'écrit parfois progressivement : on garde la version complète
                        segs[-1]["texte"] = txt
                elif segs and segs[-1]["fin"] >= sec and txt.lower() in segs[-1]["texte"].lower():
                    segs[-1]["fin"] = sec + 1
                else:
                    segs.append({"debut": sec, "fin": sec + 1, "texte": txt})
            segs = [s for s in segs if s["fin"] - s["debut"] >= 1]
            with open(os.path.join(OUT, vid + ".en.json"), "w", encoding="utf-8") as f:
                json.dump(segs, f, ensure_ascii=False, indent=1)
        print(f"Textes écrits dans {OUT}")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    main()
