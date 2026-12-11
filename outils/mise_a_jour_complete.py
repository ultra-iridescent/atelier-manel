"""
Mise à jour complète, sans surveillance :
1. récupère infos, miniatures et sous-titres anglais des vidéos de outils/videos_en_ligne.py (pas les vidéos)
2. les ajoute au catalogue, construit le site et le publie sur GitHub
3. traduit les sous-titres en français (hors ligne), reconstruit et publie de nouveau

python outils/mise_a_jour_complete.py     (journal : ressources-generees/mise_a_jour.log)
"""
import os
import subprocess
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "outils"))
from videos_en_ligne import VIDEOS_EN_LIGNE  # noqa: E402

YT = os.path.join(ROOT, "sources", "_import", "yt")
LOG = open(os.path.join(ROOT, "ressources-generees", "mise_a_jour.log"), "a", encoding="utf-8")
ENV = dict(os.environ, PYTHONIOENCODING="utf-8")


def log(msg):
    LOG.write(time.strftime("%H:%M:%S ") + msg + "\n"); LOG.flush()


def run(args, **kw):
    r = subprocess.run(args, cwd=ROOT, env=ENV, capture_output=True, text=True, encoding="utf-8", errors="replace", **kw)
    log(f"$ {' '.join(args[:3])}… -> {r.returncode}\n{(r.stdout + r.stderr)[-1500:]}")
    return r.returncode


def publier(message):
    run(["git", "add", "-A"])
    if run(["git", "diff", "--cached", "--quiet"]) != 0:
        run(["git", "commit", "-q", "-m", message + "\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"])
        run(["git", "push", "-q", "origin", "main"])


def main():
    os.makedirs(YT, exist_ok=True)
    log("=== début ===")
    for i, yt in enumerate(VIDEOS_EN_LIGNE, 1):
        if os.path.exists(os.path.join(YT, yt + ".info.json")):
            continue
        for essai in range(3):  # YouTube refuse parfois temporairement : on réessaie plus tard
            code = run(["yt-dlp", "--skip-download", "--write-info-json", "--write-thumbnail", "--convert-thumbnails", "jpg",
                        "--write-subs", "--write-auto-subs", "--sub-langs", "en,en-orig", "--sub-format", "vtt",
                        "--sleep-subtitles", "2", "-o", os.path.join(YT, "%(id)s.%(ext)s"), "https://youtu.be/" + yt])
            if os.path.exists(os.path.join(YT, yt + ".info.json")):
                break
            time.sleep(30 * (essai + 1))
        log(f"[{i}/{len(VIDEOS_EN_LIGNE)}] {yt}")
        time.sleep(2)
    run([sys.executable, "outils/importer_youtube.py"])
    run([sys.executable, "outils/construire.py"])
    publier("Ajout des autres vidéos des chaînes Drawlikeasir et pikat (lecteur YouTube)")
    run([sys.executable, "outils/traduire.py"])
    run([sys.executable, "outils/construire.py"])
    publier("Sous-titres français pour les nouvelles vidéos (traduction automatique hors ligne)")
    log("=== FINI ===")


if __name__ == "__main__":
    main()
