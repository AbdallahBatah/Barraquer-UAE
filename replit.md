# Running on Replit

Static Barraquer UAE hospital website and admin prototype, served by `server.py` (Python standard library only, no packages).

## Secrets (required)

Set these under **Tools > Secrets**:

- `STAGING_USER` / `STAGING_PASSWORD`: only needed if `SITE_ENV=staging` (a password on the whole site)
- `ADMIN_ACCOUNTS`: who can sign in to `/admin/`, one line per person: `email | role | full name | password-hash`. Make each line with `python3 tools/hash_password.py` in the Shell (the password is never stored in plain text).
- `SESSION_SECRET`: optional, a long random string. Changing it signs everyone out of the admin.
- `SITE_ENV`: leave unset for preview (open with the link, hidden from Google). `staging` adds a site password. `production` only on launch day.

Without `ADMIN_ACCOUNTS` nobody can sign in to the admin.

## Start

Run starts the **Start application** workflow:

```sh
python3 server.py
```

Publishing uses an Autoscale deployment with the same command, so the password and the `X-Robots-Tag: noindex` header also protect the published staging site.

The website opens at `/` in English. Arabic pages are under `/ar/` (for example `/ar/about-barraquer/`). The admin prototype opens at `/admin/`.

## Launch day

1. `python3 tools/go_live.py` (removes staging noindex, opens robots.txt).
2. Set `SITE_ENV=production` in Secrets.
3. Commit and Republish.

## Current limitations

- Sign-in is checked by the server. Admin publishing is still a prototype stored in the browser (localStorage); in production it moves to Payload CMS with a database.
- Appointment requests, newsletter and chat are front-end prototypes and do not send data anywhere.
- Google Fonts require internet access.
