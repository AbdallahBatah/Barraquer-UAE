"""Barraquer UAE website server (Python standard library only).

Secrets (Replit > Tools > Secrets). Nothing secret is ever written in the code or in the pages.

  STAGING_USER / STAGING_PASSWORD
      Only used when SITE_ENV=staging: a password for the whole site (browser pop-up).
  ADMIN_ACCOUNTS
      Who can sign in to /admin/. One account per line (or separated by ";"):
          email | role | full name | password-hash
      Make the hash with:  python3 tools/hash_password.py
      Roles: Administrator, Content editor, SEO specialist, Medical reviewer, Patient services, Viewer
  SESSION_SECRET
      Optional. A long random string that signs admin sessions. Changing it signs everyone out.
  SITE_ENV
      "preview" (default): open to anyone with the link, hidden from search engines (noindex).
      "staging": the same, plus a password for the whole site.
      "production": open to visitors and search engines (run tools/go_live.py first).
      The admin always needs a sign-in and is never indexed.
"""
import base64, hashlib, hmac, http.server, json, os, posixpath, secrets, socketserver, threading, time
from urllib.parse import unquote, urlsplit

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = int(os.environ.get("PORT", "5000"))
ENV = os.environ.get("SITE_ENV", "preview").strip().lower()
LOCKED = ENV == "staging"          # password on the whole site
NOINDEX = ENV != "production"      # hidden from search engines until launch
STAGING_USER = os.environ.get("STAGING_USER", "")
STAGING_PASSWORD = os.environ.get("STAGING_PASSWORD", "")

ROLES = {"Administrator", "Content editor", "SEO specialist", "Medical reviewer", "Patient services", "Viewer"}
SESSION_HOURS, KEEP_DAYS = 8, 7
COOKIE = "bq_admin"
MAX_FAILS, WINDOW = 5, 15 * 60

# Only these file types are ever served. Code, notes, data files and anything hidden stay private.
SERVE_EXT = {".html", ".css", ".js", ".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg", ".ico", ".avif",
             ".woff", ".woff2", ".ttf", ".otf", ".mp4", ".webm", ".pdf", ".xml", ".txt"}
PRIVATE_DIRS = {"tools", "seo", "__pycache__"}

SECURITY_HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "SAMEORIGIN",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Content-Security-Policy": "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
}


# ---------- passwords ----------
def hash_password(password, iterations=310000):
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode(), iterations)
    return f"pbkdf2_sha256${iterations}${salt}${dk.hex()}"


def check_password(password, stored):
    try:
        algo, it, salt, want = stored.split("$")
        if algo != "pbkdf2_sha256":
            return False
        got = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode(), int(it)).hex()
        return hmac.compare_digest(got, want)
    except Exception:
        return False


def load_accounts():
    """Read ADMIN_ACCOUNTS. Accepts one account per line or separated by ';', with or without quotes."""
    out, notes = {}, []
    raw = os.environ.get("ADMIN_ACCOUNTS", "").strip().strip('"').strip("'")
    if not raw:
        notes.append("ADMIN_ACCOUNTS is empty or missing in Secrets")
    for k, line in enumerate([x for x in raw.replace(";", "\n").splitlines() if x.strip()], 1):
        parts = [p.strip().strip('"').strip("'") for p in line.split("|", 3)]
        if len(parts) != 4:
            notes.append(f"account {k}: needs 4 parts separated by |, found {len(parts)}")
            continue
        email, role, name, pw = parts
        role = next((r for r in ROLES if r.lower() == role.lower()), role)
        if role not in ROLES:
            notes.append(f"account {k}: unknown role '{role}'")
            continue
        if not pw.startswith("pbkdf2_sha256$") or pw.count("$") != 3:
            notes.append(f"account {k}: the last part must be a pbkdf2_sha256 hash from tools/hash_password.py")
            continue
        out[email.lower()] = {"email": email.lower(), "role": role, "name": name or email, "pw": pw.split()[0]}
    for n in notes:
        print("ADMIN_ACCOUNTS:", n)  # shown in Replit logs, never the values
    return out


ACCOUNTS = load_accounts()
SECRET = (os.environ.get("SESSION_SECRET") or hashlib.sha256(
    ("bq|" + os.environ.get("ADMIN_ACCOUNTS", "") + "|" + STAGING_PASSWORD).encode()).hexdigest()).encode()
DUMMY_HASH = hash_password(secrets.token_hex(8))  # same work for unknown emails, so timing reveals nothing


# ---------- sessions (signed cookie, no server storage, works across Autoscale instances) ----------
def b64(b):
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


def unb64(s):
    return base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))


def fingerprint(acc):
    return hashlib.sha256((acc["pw"] + acc["role"]).encode()).hexdigest()[:16]


def make_token(acc, seconds):
    body = b64(json.dumps({"e": acc["email"], "f": fingerprint(acc), "x": int(time.time()) + seconds}).encode())
    sig = b64(hmac.new(SECRET, body.encode(), hashlib.sha256).digest())
    return body + "." + sig


def read_token(tok):
    try:
        body, sig = tok.split(".", 1)
        good = b64(hmac.new(SECRET, body.encode(), hashlib.sha256).digest())
        if not hmac.compare_digest(sig, good):
            return None
        d = json.loads(unb64(body))
        acc = ACCOUNTS.get(d["e"])
        # signed out automatically when the session expires, or the password or role changes
        if not acc or d["x"] < time.time() or not hmac.compare_digest(d["f"], fingerprint(acc)):
            return None
        return acc
    except Exception:
        return None


def ini(name):
    return "".join(w[0] for w in name.split()[:2]).upper() or "U"


# ---------- login rate limit ----------
FAILS, LOCK = {}, threading.Lock()


def limited(key):
    now = time.time()
    with LOCK:
        FAILS[key] = [t for t in FAILS.get(key, []) if now - t < WINDOW]
        return len(FAILS[key]) >= MAX_FAILS


def failed(key):
    with LOCK:
        FAILS.setdefault(key, []).append(time.time())


class Handler(http.server.SimpleHTTPRequestHandler):
    server_version = "Barraquer"
    sys_version = ""

    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, fmt, *args):  # never log query strings or headers
        http.server.SimpleHTTPRequestHandler.log_message(self, "%s", self.command + " " + self.path.split("?")[0] + " " + str(args[1] if len(args) > 1 else ""))

    # ----- helpers -----
    def path_only(self):
        return posixpath.normpath(unquote(urlsplit(self.path).path)) or "/"

    def is_admin(self):
        p = self.path_only()
        return p == "/admin.html" or p == "/admin" or p.startswith("/admin/")

    def client_ip(self):
        fwd = self.headers.get("X-Forwarded-For", "")
        return (fwd.split(",")[0].strip() or self.client_address[0])[:64]

    def https(self):
        return self.headers.get("X-Forwarded-Proto", "") == "https" or not self.headers.get("Host", "").startswith(("localhost", "127.0.0.1"))

    def cookie_user(self):
        for part in self.headers.get("Cookie", "").split(";"):
            k, _, v = part.strip().partition("=")
            if k == COOKIE and v:
                return read_token(v)
        return None

    def end_headers(self):
        for k, v in SECURITY_HEADERS.items():
            if k == "Strict-Transport-Security" and not self.https():
                continue
            self.send_header(k, v)
        if NOINDEX or self.is_admin():
            self.send_header("X-Robots-Tag", "noindex, nofollow")
        if self.is_admin() or LOCKED:
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def send_json(self, code, data, cookie=None):
        body = json.dumps(data).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        if cookie is not None:
            self.send_header("Set-Cookie", cookie)
        self.end_headers()
        self.wfile.write(body)

    def staging_ok(self):
        if not LOCKED:
            return True
        if not STAGING_PASSWORD:
            return False
        head = self.headers.get("Authorization", "")
        if not head.startswith("Basic "):
            return False
        try:
            user, _, pwd = base64.b64decode(head[6:]).decode("utf-8").partition(":")
        except Exception:
            return False
        return hmac.compare_digest(user, STAGING_USER) and hmac.compare_digest(pwd, STAGING_PASSWORD)

    def deny_staging(self):
        self.send_response(401)
        self.send_header("WWW-Authenticate", 'Basic realm="Barraquer UAE staging", charset="UTF-8"')
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.end_headers()
        msg = "Staging site. Sign in with the staging username and password." if STAGING_PASSWORD else "Staging site is closed: set STAGING_USER and STAGING_PASSWORD in Replit Secrets."
        self.wfile.write(msg.encode())

    def allowed_file(self):
        p = self.path_only()
        parts = [x for x in p.split("/") if x]
        if any(x.startswith(".") for x in parts) or (parts and parts[0] in PRIVATE_DIRS):
            return False
        if p.endswith("/") or not parts:
            return True  # folder: index.html is served, never a listing
        ext = os.path.splitext(parts[-1])[1].lower()
        return ext == "" or ext in SERVE_EXT

    def list_directory(self, path):  # no folder listings, ever
        self.send_error(404)
        return None

    # ----- routes -----
    def guard_get(self):
        if not self.staging_ok():
            self.deny_staging()
            return False
        if not self.allowed_file():
            self.send_error(404)
            return False
        p = self.path_only()
        if p.startswith("/admin/api/"):
            self.api_get(p)
            return False
        if self.is_admin() and p not in ("/admin.html", "/admin/login.html") and not self.cookie_user():
            if p in ("/admin", "/admin/index.html") and self.path.split("?")[0].endswith("/") or p == "/admin/index.html":
                self.serve_login()  # signed out: only the small sign-in page, never the admin code
            else:
                self.send_response(302)
                self.send_header("Location", "/admin/")
                self.end_headers()
            return False
        return True

    def serve_login(self):
        with open(os.path.join(ROOT, "admin", "login.html"), "rb") as fh:
            body = fh.read()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def do_GET(self):
        if self.guard_get():
            super().do_GET()

    def do_HEAD(self):
        if self.guard_get():
            super().do_HEAD()

    def api_get(self, p):
        if p == "/admin/api/me":
            acc = self.cookie_user()
            if not acc:
                return self.send_json(401, {"error": "signed out"})
            return self.send_json(200, {"email": acc["email"], "name": acc["name"], "ini": ini(acc["name"]), "role": acc["role"]})
        self.send_json(404, {"error": "not found"})

    def do_POST(self):
        if not self.staging_ok():
            return self.deny_staging()
        p = self.path_only()
        if p not in ("/admin/api/login", "/admin/api/logout"):
            return self.send_error(404)
        # cross-site requests are refused (CSRF)
        origin = self.headers.get("Origin", "")
        host = self.headers.get("X-Forwarded-Host") or self.headers.get("Host", "")
        if origin and urlsplit(origin).netloc != host:
            return self.send_json(403, {"error": "forbidden"})
        if not self.headers.get("Content-Type", "").startswith("application/json"):
            return self.send_json(415, {"error": "json only"})
        n = int(self.headers.get("Content-Length") or 0)
        if n > 4096:
            return self.send_json(413, {"error": "too large"})
        try:
            data = json.loads(self.rfile.read(n) or b"{}")
        except Exception:
            data = {}
        flags = "; Path=/admin; HttpOnly; SameSite=Strict" + ("; Secure" if self.https() else "")
        if p == "/admin/api/logout":
            return self.send_json(200, {"ok": True}, COOKIE + "=" + flags + "; Max-Age=0")
        if not ACCOUNTS:
            return self.send_json(503, {"error": "no accounts configured"})
        email = str(data.get("email", "")).strip().lower()[:120]
        pwd = str(data.get("password", ""))[:200]
        ip_key, mail_key = "ip:" + self.client_ip(), "mail:" + email
        if limited(ip_key) or limited(mail_key):
            return self.send_json(429, {"error": "too many attempts"})
        acc = ACCOUNTS.get(email)
        ok = check_password(pwd, acc["pw"] if acc else DUMMY_HASH) and acc is not None
        if not ok:
            failed(ip_key)
            failed(mail_key)
            time.sleep(0.4)
            return self.send_json(401, {"error": "wrong email or password"})
        secs = KEEP_DAYS * 86400 if data.get("keep") else SESSION_HOURS * 3600
        cookie = COOKIE + "=" + make_token(acc, secs) + flags + "; Max-Age=" + str(secs)
        self.send_json(200, {"email": acc["email"], "name": acc["name"], "ini": ini(acc["name"]), "role": acc["role"]}, cookie)

    def send_error(self, code, message=None, explain=None):
        # short error pages, no server details
        self.send_response(code)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write({404: b"Not found", 405: b"Method not allowed"}.get(code, b"Error"))

    def do_PUT(self):
        self.send_error(405)

    do_DELETE = do_PATCH = do_OPTIONS = do_TRACE = do_PUT


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


if __name__ == "__main__":
    print(f"Barraquer UAE on port {PORT}: {ENV}{' (password protected)' if LOCKED else ''}{', noindex' if NOINDEX else ''}; "
          f"{len(ACCOUNTS)} admin account(s) loaded")
    Server(("0.0.0.0", PORT), Handler).serve_forever()
