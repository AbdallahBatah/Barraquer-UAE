"""Barraquer UAE website server.

Staging (default): every request needs a username and password (HTTP Basic Auth)
and every response carries "X-Robots-Tag: noindex, nofollow", so search engines
never index the development site.

Set these in Replit > Secrets (never in the code):
  STAGING_USER       e.g. barraquer
  STAGING_PASSWORD   a long password shared only with the team and Barraquer Spain
  SITE_ENV           "staging" (default) or "production" (removes the password and the noindex header)
"""
import base64, hmac, http.server, os, socketserver

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = int(os.environ.get("PORT", "5000"))
ENV = os.environ.get("SITE_ENV", "staging").strip().lower()
USER = os.environ.get("STAGING_USER", "")
PASSWORD = os.environ.get("STAGING_PASSWORD", "")
LOCKED = ENV != "production"


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def _authorised(self):
        if not LOCKED:
            return True
        if not PASSWORD:
            return False  # staging with no password set: stay closed
        head = self.headers.get("Authorization", "")
        if not head.startswith("Basic "):
            return False
        try:
            user, _, pwd = base64.b64decode(head[6:]).decode("utf-8").partition(":")
        except Exception:
            return False
        return hmac.compare_digest(user, USER) and hmac.compare_digest(pwd, PASSWORD)

    def end_headers(self):
        if LOCKED:
            self.send_header("X-Robots-Tag", "noindex, nofollow")
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _guard(self):
        path = self.path.split("?", 1)[0]
        if path.startswith("/.") or path.endswith((".py", ".md")) or path.startswith("/tools/"):
            self.send_error(404)
            return False
        if self._authorised():
            return True
        self.send_response(401)
        self.send_header("WWW-Authenticate", 'Basic realm="Barraquer UAE staging", charset="UTF-8"')
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.end_headers()
        msg = "Staging site. Sign in with the staging username and password." if PASSWORD else "Staging site is closed: set STAGING_USER and STAGING_PASSWORD in Replit Secrets."
        self.wfile.write(msg.encode("utf-8"))
        return False

    def do_GET(self):
        if self._guard():
            super().do_GET()

    def do_HEAD(self):
        if self._guard():
            super().do_HEAD()


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


if __name__ == "__main__":
    print(f"Barraquer UAE site on port {PORT} ({'staging, password protected' if LOCKED else 'production'})")
    Server(("0.0.0.0", PORT), Handler).serve_forever()
