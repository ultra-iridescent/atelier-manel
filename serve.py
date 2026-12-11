"""
Ouvre l'Atelier dans le navigateur :  python serve.py  (ou double-clic sur « Ouvrir l'atelier.bat »).

Le site tourne uniquement sur cet ordinateur (127.0.0.1) : personne d'autre ne peut s'y connecter.
Le port est toujours le même (8790) : la progression, les favoris et la galerie sont enregistrés
par le navigateur pour cette adresse précise, il ne faut donc pas en changer.
"""
import http.server
import os
import re
import sys
import webbrowser

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = 8790
RANGE = re.compile(r"bytes=(\d*)-(\d*)$")


class Handler(http.server.SimpleHTTPRequestHandler):
    """Serveur de fichiers qui accepte les requêtes partielles (Range) :
    sans elles, le navigateur ne peut pas sauter à un moment précis d'une vidéo."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def log_message(self, fmt, *args):
        pass

    def end_headers(self):
        self.send_header("Accept-Ranges", "bytes")
        if not self.path.split("?")[0].endswith((".mp4", ".jpg", ".webp", ".vtt")):
            self.send_header("Cache-Control", "no-store")  # pages et scripts : toujours la dernière version
        super().end_headers()

    def send_head(self):
        m = RANGE.match(self.headers.get("Range", "").strip())
        path = self.translate_path(self.path)
        if not m or not os.path.isfile(path):
            return super().send_head()
        size = os.path.getsize(path)
        start, end = m.group(1), m.group(2)
        if start == "":  # « les N derniers octets »
            start, end = max(0, size - int(end or 0)), size - 1
        else:
            start, end = int(start), min(int(end) if end else size - 1, size - 1)
        if start >= size or start > end:
            self.send_response(416)
            self.send_header("Content-Range", f"bytes */{size}")
            self.end_headers()
            return None
        f = open(path, "rb")
        f.seek(start)
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(path))
        self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Content-Length", str(end - start + 1))
        self.end_headers()
        self._remaining = end - start + 1
        return f

    def copyfile(self, source, outputfile):
        remaining = getattr(self, "_remaining", None)
        if remaining is None:
            return super().copyfile(source, outputfile)
        self._remaining = None
        try:
            while remaining > 0:
                chunk = source.read(min(256 * 1024, remaining))
                if not chunk:
                    break
                outputfile.write(chunk)
                remaining -= len(chunk)
        except (ConnectionResetError, BrokenPipeError):
            pass  # le navigateur a arrêté le chargement (vidéo mise en pause, page quittée)


Handler.extensions_map.update({".vtt": "text/vtt", ".js": "text/javascript", ".webp": "image/webp"})


def main():
    try:
        server = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    except OSError:
        print(f"\n  Le port {PORT} est déjà utilisé : l'Atelier de Manel est sûrement déjà ouvert.")
        print(f"  Va sur http://localhost:{PORT}/ dans ton navigateur.\n")
        webbrowser.open(f"http://localhost:{PORT}/")
        return
    url = f"http://localhost:{PORT}/"
    print(f"\n  L'Atelier de Manel est ouvert : {url}")
    print("  Garde cette fenêtre ouverte pendant que tu dessines. Ferme-la pour arrêter.\n")
    if "--no-browser" not in sys.argv:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
