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

The site is static: no build step and no server code.

- **Locally:** serve the folder with any static server, for example `python3 -m http.server 8000`, then open `http://localhost:8000/`. Opening the files directly from disk may block some scripts in some browsers.
- **GitHub Pages:** in the repository settings, open **Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`, and save.

The language toggle (العربية / English) is in the top bar of every page. The visitor's choice is remembered in the browser.

## Admin panel and live link

Open `admin.html` (or `/admin/`). Publishing in the admin updates the website pages straight away, in English and Arabic:

- Site settings: phone number, WhatsApp number, top bar message, footer text, logos.
- Page editor (Home): section headings and text, hiding or removing sections.
- Doctors: show or hide on the homepage, add, edit or delete a doctor (with photo upload).
- Conditions and treatments: names in English and Arabic.
- Media library: image alt text in English and Arabic.

In this prototype the published content is stored in the browser (`localStorage`, keys `bq-cms` and `bq-cms-state`), so changes appear in the same browser, including in other open tabs. **Reset website content** in Site settings, General, restores the original content. In the production build, the same screens map to Payload CMS collections and globals (see the Developer handoff screen) and changes are saved to the database for every visitor.

## Notes for development

- Fonts load from Google Fonts: Plus Jakarta Sans, Hanken Grotesk and IBM Plex Sans Arabic.
- The appointment form, newsletter and chat assistant are front-end prototypes. They do not send data anywhere yet and need to be connected to the hospital's booking system, CRM or WhatsApp Business API.
- The confirmation message after an appointment request contains the placeholder `[response time]`, to be replaced once the hospital confirms its response time.
