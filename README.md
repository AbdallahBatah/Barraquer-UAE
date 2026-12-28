# Barraquer UAE Eye Hospital: website design

Bilingual (English / Arabic) website design for Barraquer Eye Hospital UAE, Dubai Healthcare City, Phase II.
Designed by Relevancy Agency.

## What is in this repository

| Path | Contents |
|---|---|
| `index.html`, `about-barraquer/`, `doctors/`, … | English pages, the default language, with no prefix. Every address reads like the page title: `/about-barraquer/`, `/what-we-do/`, `/our-history/`, `/eye-specialties/`, `/doctors/`, `/management-team/`, `/plan-your-visit/`, `/international-patients/`, `/book-appointment/`, `/news/`. `/home/` opens the homepage. |
| `ar/…` | The same pages in Arabic under `/ar`, with the same words: `/ar/about-barraquer/`, `/ar/doctors/`. |
| `eye-conditions/`, `eye-treatments/` | 110 condition and treatment pages: `/eye-conditions/cataracts/`, `/eye-treatments/cataract-surgery/`, and `/ar/…` in Arabic. |
| `admin/`, `admin.html` | The admin panel (CMS) prototype: 23 screens. Not indexed by search engines. |
| `assets/` | Logos, photography and doctor portraits. |
| `support.js` | The page runtime that renders the pages. Required by every page. |
| `bq-i18n.js` | Language handling (Arabic text, right to left, Arabic typography), clean links between pages, and the live link to the admin panel. |
| `bq-ar.js` | The Arabic dictionary and the map that links condition names to their pages. |
| `bq-routes.js` | The list of page addresses used to build links. |
| `bq-assets.js` | Maps image IDs used by the admin panel to the files in `assets/`. |
| `sitemap.xml`, `robots.txt` | Sitemap with every English and Arabic URL and its hreflang pair; robots rules that keep `/admin/` out of search. |

## URLs and languages

- English is the default language and has no prefix. Arabic pages live under `/ar`.
- Addresses are lowercase words joined by hyphens, with no file extensions and no `.html`.
- Every page has `<html lang>` and `dir` set, a canonical URL, and `hreflang` links for English, Arabic and `x-default` (English). The language switch in the header moves between the two URLs of the same page.
- Absolute URLs in canonical, hreflang and the sitemap use `https://abdallahbatah.github.io/Barraquer-UAE`. Replace it with the hospital's domain at launch.

## How to view it

The pages are static HTML. `server.py` serves them and protects the staging site.

- **Locally:** `STAGING_USER=barraquer STAGING_PASSWORD=yourpass python3 server.py`, then open `http://localhost:5000/`.
- **Replit:** set `STAGING_USER`, `STAGING_PASSWORD` and `ADMIN_ACCOUNTS` in **Secrets**, then Run or Publish. Without them the site and the admin stay closed.

The language toggle (العربية / English) is in the top bar of every page. The visitor's choice is remembered in the browser.

## Staging, SEO and launch (Barraquer Spain requirements)

- **Staging is closed to search engines:** password (HTTP Basic Auth from `server.py`), `X-Robots-Tag: noindex, nofollow` on every response, `<meta name="robots" content="noindex, nofollow" data-staging>` on every page, and `robots.txt` with `Disallow: /`.
- **Geotargeting:** `hreflang` en-AE, ar-AE and x-default on every page and in `sitemap.xml`, pointing only to this site (never to barraquer.com). `content-language`, `geo.region` (AE-DU), `og:locale` en_AE / ar_AE.
- **Schema (JSON-LD):** Hospital / MedicalOrganization with the Dubai address, phone, `areaServed` (UAE, Saudi Arabia, Kuwait, Qatar, Bahrain, Oman) and languages; WebPage or MedicalWebPage with `inLanguage`; MedicalCondition or MedicalProcedure on the 110 condition and treatment pages.
- **No duplicates:** every page has its own title and description. The interactive timeline uses the History page as its canonical.
- **No barraquer.com links or tracking codes.** Google Analytics, Tag Manager and pixels must be the UAE site's own accounts.
- **301 map:** `seo/301-redirect-map.csv` lists the current barraquer.com/en-uae and /ar-uae URLs and their new addresses, for the Barraquer Spain team to set up.
- **Launch day:** run `python3 tools/go_live.py` (add `--domain https://...` if the domain is not https://barraquer.ae), set `SITE_ENV=production` in Replit Secrets, commit and republish.

## Security

- Only page files are served (HTML, CSS, JS, images, fonts, sitemap, robots). Code, notes, the 301 map, hidden files and folder listings return 404.
- Headers on every response: HSTS, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy` and a Content Security Policy (`frame-ancestors`, `object-src`, `base-uri`, `form-action`).
- The admin is always `noindex` and `no-store`. Sign-in refuses cross-site requests and non-JSON posts.
- Keep this repository private: it holds the site code, but never put passwords or keys in it.

## Admin panel and live link

Open `admin.html` (or `/admin/`). Publishing in the admin updates the website pages straight away, in English and Arabic:

- Site settings: phone number, WhatsApp number, top bar message, footer text, logos.
- Page editor (Home): section headings and text, hiding or removing sections.
- Doctors: show or hide on the homepage, add, edit or delete a doctor (with photo upload).
- Conditions and treatments: names in English and Arabic.
- Media library: image alt text in English and Arabic.

**Sign in and roles.** No usernames or passwords are stored in the pages or in this repository. `server.py` checks sign-in against the `ADMIN_ACCOUNTS` secret (password hashes only, made with `python3 tools/hash_password.py`), keeps the session in a signed, HttpOnly cookie that page scripts cannot read, signs people out after 8 hours (7 days with "keep me signed in"), and locks sign-in for 15 minutes after 5 wrong attempts. Signed out, `/admin/` returns only the small sign-in page, never the admin code. Roles: Administrator, Content editor, SEO specialist, Medical reviewer, Patient services and Viewer (view only, no appointment requests). Custom roles can be designed under Users and roles. In production, accounts and roles move to Payload CMS.

In this prototype the published content is stored in the browser (`localStorage`, keys `bq-cms` and `bq-cms-state`), so changes appear in the same browser, including in other open tabs. **Reset website content** in Site settings, General, restores the original content. In the production build, the same screens map to Payload CMS collections and globals (see the Developer handoff screen) and changes are saved to the database for every visitor.

## Notes for development

- Fonts load from Google Fonts: Plus Jakarta Sans, Hanken Grotesk and IBM Plex Sans Arabic.
- The appointment form, newsletter and chat assistant are front-end prototypes. They do not send data anywhere yet and need to be connected to the hospital's booking system, CRM or WhatsApp Business API.
- The confirmation message after an appointment request contains the placeholder `[response time]`, to be replaced once the hospital confirms its response time.
