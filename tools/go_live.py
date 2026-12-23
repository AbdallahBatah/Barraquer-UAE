"""Run once on launch day, after the 301 redirects are live on barraquer.com.

  python3 tools/go_live.py                      # keeps https://barraquer.ae
  python3 tools/go_live.py --domain https://www.barraquer.ae

What it does:
  1. Removes the staging noindex tag from every page (<meta ... data-staging>).
  2. Rewrites robots.txt to allow crawling (admin stays blocked) and point to the sitemap.
  3. Swaps the domain in canonical, hreflang, sitemap and schema if --domain differs.
Then set SITE_ENV=production in Replit Secrets and republish. Commit the result.
"""
import argparse, glob, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CURRENT = "https://barraquer.ae"

ap = argparse.ArgumentParser()
ap.add_argument("--domain", default=CURRENT)
a = ap.parse_args()
new = a.domain.rstrip("/")

pages = 0
for f in glob.glob(os.path.join(ROOT, "**", "*.html"), recursive=True):
    if os.sep + "admin" + os.sep in f or f.endswith("admin.html"):
        continue  # the CMS stays noindex
    s = open(f, encoding="utf-8").read()
    o = s
    s = re.sub(r'<meta name="robots" content="noindex, nofollow" data-staging>\n?', "", s)
    if new != CURRENT:
        s = s.replace(CURRENT + "/", new + "/").replace('"' + CURRENT + '"', '"' + new + '"')
    if s != o:
        open(f, "w", encoding="utf-8").write(s)
        pages += 1
sm = os.path.join(ROOT, "sitemap.xml")
if new != CURRENT:
    x = open(sm, encoding="utf-8").read().replace(CURRENT + "/", new + "/")
    open(sm, "w", encoding="utf-8").write(x)
open(os.path.join(ROOT, "robots.txt"), "w").write(
    "User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /admin.html\n\nSitemap: " + new + "/sitemap.xml\n")
print(f"Live mode: {pages} pages updated, robots.txt opened, domain {new}.")
print("Next: Replit Secrets -> SITE_ENV=production, then Republish.")
