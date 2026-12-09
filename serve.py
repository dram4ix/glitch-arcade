#!/usr/bin/env python3
"""Serve the bundled production build on one stable local origin."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import webbrowser

ROOT = Path(__file__).resolve().parent / "dist"

class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        target = Path(self.translate_path(self.path))
        if not target.exists() and "." not in Path(urlsplit(self.path).path).name:
            self.path = "/index.html"
        super().do_GET()

    def do_HEAD(self):
        target = Path(self.translate_path(self.path))
        if not target.exists() and "." not in Path(urlsplit(self.path).path).name:
            self.path = "/index.html"
        super().do_HEAD()

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--open", action="store_true")
    args = parser.parse_args()
    if not (ROOT / "index.html").exists():
        raise SystemExit("Не найдена готовая сборка dist. Выполните pnpm install и pnpm build.")
    try:
        server = ThreadingHTTPServer(("127.0.0.1", 5184), partial(Handler, directory=str(ROOT)))
    except OSError:
        raise SystemExit("Порт 5184 занят. Если проект уже работает, откройте http://127.0.0.1:5184/. Иначе остановите прежний запуск.")
    print("GLITCH ARCADE: http://127.0.0.1:5184/\nОставьте это окно открытым. Для остановки — Ctrl+C.", flush=True)
    if args.open:
        webbrowser.open("http://127.0.0.1:5184/")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nАркада остановлена. Прогресс остался в браузере.")
    finally:
        server.server_close()
