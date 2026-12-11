"""Lecture, nettoyage et écriture de sous-titres (.srt / .vtt), utilisé par construire.py et traduire.py."""
import re

TAG = re.compile(r"<[^>]+>")
TIME = r"(\d+):(\d\d):(\d\d)[.,](\d\d\d)"
CUE = re.compile(TIME + r"\s*-->\s*" + TIME)


def _sec(h, m, s, ms):
    return int(h) * 3600 + int(m) * 60 + int(s) + int(ms) / 1000


def lire(path):
    """Renvoie [(début, fin, texte)]. Gère les sous-titres automatiques de YouTube,
    où chaque ligne est répétée en cascade : on ne garde que les mots nouveaux de chaque bloc."""
    raw = open(path, encoding="utf-8", errors="replace").read().replace("\r", "").replace("\\h", " ")
    auto = "<c>" in raw
    cues = []
    for bloc in re.split(r"\n\s*\n", raw):
        lignes = bloc.strip().split("\n")
        idx = next((i for i, l in enumerate(lignes) if CUE.search(l)), None)
        if idx is None:
            continue
        m = CUE.search(lignes[idx])
        deb, fin = _sec(*m.groups()[:4]), _sec(*m.groups()[4:])
        texte = lignes[idx + 1:]
        if auto:
            nouvelles = [l for l in texte if "<c>" in l or re.search(r"<\d\d:", l)]
            if not nouvelles:
                continue
            texte = nouvelles[-1:]
        t = " ".join(TAG.sub("", l).strip() for l in texte).strip()
        t = re.sub(r"\s+", " ", t)
        if t and fin - deb > 0.05 and not (cues and cues[-1][2] == t):
            cues.append((deb, fin, t))
    return cues


def phrases(cues, max_mots=16, pause=1.2):
    """Regroupe des morceaux en phrases lisibles (et plus faciles à traduire)."""
    out, cur = [], None
    for deb, fin, t in cues:
        if cur and (len(cur[2].split()) >= max_mots or deb - cur[1] > pause or re.search(r"[.?!]$", cur[2])):
            out.append(cur); cur = None
        cur = (cur[0], fin, cur[2] + " " + t) if cur else (deb, fin, t)
    if cur:
        out.append(cur)
    return out


def _ts(s):
    h, r = divmod(s, 3600); m, s = divmod(r, 60)
    return f"{int(h):02d}:{int(m):02d}:{s:06.3f}"


def ecrire(path, cues):
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write("WEBVTT\n\n")
        for i, (deb, fin, t) in enumerate(cues):
            fin = max(fin, deb + 0.5)
            if i + 1 < len(cues):  # jamais deux sous-titres à l'écran en même temps
                fin = min(fin, max(cues[i + 1][0], deb + 0.3))
            f.write(f"{_ts(deb)} --> {_ts(fin)}\n{t}\n\n")
