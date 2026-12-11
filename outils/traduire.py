"""
Traduit en français, hors ligne (Argos Translate), les sous-titres anglais des tutos longs.

python outils/traduire.py
Lit ressources-generees/sous-titres/<id>.en.vtt (créés par construire.py) et écrit <id>.fr.vtt.
Une traduction déjà faite n'est pas refaite. C'est une traduction automatique : le site l'indique.
"""
import glob
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sous_titres as st  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SUBS = os.path.join(ROOT, "ressources-generees", "sous-titres")

# le traducteur connaît mal le vocabulaire du dessin : on corrige après coup
GLOSSAIRE = [
    (r"\b([Tt])ir(er|ez|ons|ent|es|e|ées|ée|és|é|aient|ait|ais|ant)\b", lambda m: ("D" if m.group(1) == "T" else "d") + "essin" + m.group(2)),
    (r"\btirages?\b", "dessins"),
    (r"\bart de ligne\b|\bligne d'art\b|\bart en ligne\b", "encrage"),
    (r"\bs'assoi(en)?t\b", "se trouve"),
]


def corrige(t):
    for pat, rep in GLOSSAIRE:
        t = re.sub(pat, rep, t)
    return t


def main():
    import argostranslate.translate as tr
    fichiers = sorted(glob.glob(os.path.join(SUBS, "*.en.vtt")))
    todo = [f for f in fichiers if not os.path.exists(f.replace(".en.vtt", ".fr.vtt")) and not os.path.basename(f).startswith("mom-")]
    print(f"{len(todo)} fichiers à traduire")
    for i, f in enumerate(todo, 1):
        cues = st.lire(f)
        fr = [(d, e, corrige(tr.translate(t, "en", "fr"))) for d, e, t in cues]
        tmp = f.replace(".en.vtt", ".fr.vtt.part")
        st.ecrire(tmp, fr)
        os.replace(tmp, f.replace(".en.vtt", ".fr.vtt"))
        print(f"[{i}/{len(todo)}] {os.path.basename(f)} : {len(fr)} phrases", flush=True)


if __name__ == "__main__":
    main()
