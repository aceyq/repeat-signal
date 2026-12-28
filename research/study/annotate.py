"""Private annotation tool. Runs only on this computer: python3 annotate.py"""
import json, os, sys, threading, webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

import codebook as cb
from store import PRIVATE, Refused, Store

PAGE = Path(__file__).with_name("annotate.html")
LOCK = threading.Lock()


def make_handler(store, port):
    hosts = {f"127.0.0.1:{port}", f"localhost:{port}"}

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def reply(self, body, kind="application/json", status=200, extra=None):
            if not isinstance(body, bytes):
                body = (body if isinstance(body, str) else json.dumps(body)).encode()
            self.send_response(status)
            for k, v in {"Content-Type": kind, "Content-Length": str(len(body)), "Cache-Control": "no-store",
                         "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", **(extra or {})}.items():
                self.send_header(k, v)
            self.end_headers()
            self.wfile.write(body)

        def handle_one(self, fn):
            if self.headers.get("Host") not in hosts:
                return self.reply({"error": "This tool only answers this computer."}, status=403)
            try:
                with LOCK:
                    fn()
            except Refused as e:
                self.reply({"error": str(e)}, status=409)
            except (KeyError, ValueError, TypeError):
                self.reply({"error": "The request was not understood."}, status=400)

        def do_GET(self):
            self.handle_one(self.get)

        def do_POST(self):
            # A custom header means another website cannot post here from the browser.
            if self.headers.get("X-Repeat-Signal") != "1":
                return self.reply({"error": "Refused."}, status=403)
            self.handle_one(self.post)

        def get(self):
            u = urlparse(self.path)
            q = {k: v[0] for k, v in parse_qs(u.query).items()}
            if u.path == "/":
                return self.reply(PAGE.read_bytes(), "text/html; charset=utf-8")
            if u.path == "/api/codebook":
                return self.reply(dict(version=cb.VERSION, values=cb.VALUES, knew=cb.KNEW, count=cb.COUNT, who=cb.WHO, last=cb.LAST,
                                       groups=[dict(name=n, questions=q) for n, q in cb.ASKED], fields=cb.FIELDS,
                                       contacted=cb.CONTACTED, errors=cb.ERROR_TYPES, contacts=cb.CONTACT_COLUMNS, terms=cb.SEARCH_TERMS))
            if u.path in ("/vendor/pdf.min.mjs", "/vendor/pdf.worker.min.mjs"):
                return self.reply(PAGE.with_name("vendor").joinpath(u.path[8:]).read_bytes(), "text/javascript")
            if u.path == "/api/cases":
                return self.reply(store.cases())
            if u.path == "/api/case":
                return self.reply(store.get(q["code"], int(q.get("pass", 1))))
            if u.path == "/api/reveal":
                return self.reply(store.reveal(q["code"]))
            if u.path.startswith("/pdf/"):
                f = store.pdf(u.path[5:])
                if not f.exists():
                    return self.reply("This PDF is not downloaded yet. Run: python3 download.py", "text/plain", 404)
                return self.reply(f.read_bytes(), "application/pdf")
            if u.path in ("/export/answers.csv", "/export/contacts.csv"):
                name = u.path.split("/")[-1]
                return self.reply(store.csv(name[:-4]), "text/csv", extra={"Content-Disposition": f"attachment; filename={name}"})
            self.reply({"error": "Not found."}, status=404)

        def post(self):
            size = int(self.headers.get("Content-Length", 0))
            if self.path.startswith("/api/pdf/"):
                if size > 80_000_000:
                    raise Refused("That file is too large.")
                store.add_pdf(self.path[9:], self.rfile.read(size))
                return self.reply({"ok": True})
            if size > 2_000_000:
                raise ValueError
            b = json.loads(self.rfile.read(size))
            act = self.path.rsplit("/", 1)[-1]
            if act == "screen":
                store.set_screen(b["code"], b["decision"], b.get("reason", ""))
            elif act == "save":
                store.save(b["code"], b["pass"], b["data"], b.get("seconds", 0))
                return self.reply({"left": store.problems(b["data"])})
            elif act == "meta":
                store.set_meta(b["code"], b["pages"], b["words"], b["blank"])
            elif act == "lock":
                return self.reply({"digest": store.lock(b["code"], b["pass"])})
            elif act == "verdict":
                store.verdict(b["code"], b["run"], b["field"], b["error"], b.get("note", ""))
            elif act == "amend":
                store.amend(b["code"], b["pass"], b["field"], b["value"], b["why"])
            else:
                return self.reply({"error": "Not found."}, status=404)
            self.reply({"ok": True})

    return Handler


def serve(port=8765, private=PRIVATE, sample=None):
    srv = ThreadingHTTPServer(("127.0.0.1", port), None)
    srv.RequestHandlerClass = make_handler(Store(private, sample), srv.server_address[1])
    return srv


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    os.umask(0o077)
    try:
        srv = serve(port)
    except OSError:
        sys.exit(f"Port {port} is busy. The tool may already be open at http://127.0.0.1:{port}. "
                 f"Otherwise try: python3 annotate.py {port + 1}")
    url = f"http://127.0.0.1:{srv.server_address[1]}"
    print(f"Open {url}\nLeave this window open while you work. Press Control-C to stop. Your work saves as you go.")
    threading.Timer(0.6, webbrowser.open, [url]).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped. Everything is saved.")
