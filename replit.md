# Running on Replit

Static Barraquer UAE hospital website and admin prototype, served by `server.py` (Python standard library only, no packages).

## Secrets (required)

Set these under **Tools > Secrets**:

- `STAGING_USER`: the staging username
- `STAGING_PASSWORD`: the staging password
- `SITE_ENV`: leave unset (staging). Set to `production` only on launch day.

Without `STAGING_USER` and `STAGING_PASSWORD` the site answers 401 and stays closed.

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

- Admin publishing and sign-in are prototypes stored in browser localStorage. Real accounts and roles belong in Payload CMS.
- Appointment requests, newsletter and chat are front-end prototypes and do not send data anywhere.
- Google Fonts require internet access.
