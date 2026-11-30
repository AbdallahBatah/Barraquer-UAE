# Running on Replit

This is the existing static Barraquer UAE hospital website and admin prototype. Keep its HTML/JavaScript structure; no package installation or build step is needed.

## Start

Use Run to start the **Start application** workflow:

```sh
python3 -m http.server 5000 --bind 0.0.0.0
```

The website opens at `/` in English (the default language). Arabic pages are under `/ar/` (for example `/ar/about-barraquer/`). The admin prototype opens at `/admin/` (or `/admin.html`).

## Current limitations

- Admin publishing saves content in browser localStorage, not a shared database. Changes apply only in that browser.
- Appointment requests, newsletter, and chat are front-end prototypes and do not send data to external services.
- No secrets or external services are required to preview the existing site.
- Google Fonts require internet access.
- The Python server is for development Preview, not a production server.
