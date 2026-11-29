# Barraquer UAE Eye Hospital: website design

Bilingual (English / Arabic) website design for Barraquer Eye Hospital UAE, Dubai Healthcare City, Phase II.
Designed by Relevancy Agency.

## What is in this repository

| Path | Contents |
|---|---|
| `index.html` | Entry point. Opens the home page. |
| `New-*.dc.html` | The 15 main site pages (home, about, what we do, history, specialties, conditions A to Z, doctors, management, news, article, visit, international patients, appointment request). |
| `C-*.dc.html` | 110 condition and treatment pages, one per topic, each in English and Arabic. |
| `assets/` | Logos, photography and doctor portraits used by the pages. |
| `support.js` | The page runtime that renders the `.dc.html` page format. Required by every page. |
| `bq-i18n.js` | The English / Arabic language switch: translation, right-to-left layout and Arabic typography. |
| `bq-ar.js` | The Arabic dictionary used by the language switch, plus the map that links condition names to their pages. |
| `admin.html`, `A-*.dc.html` | The admin panel (CMS) prototype: 23 screens for pages, doctors, specialties and conditions, news, media, SEO, appointment requests, site settings, users and roles, plus a developer handoff screen. |
| `bq-assets.js` | Maps image IDs used by the admin panel to the files in `assets/`. |

## How to view it

The site is static: no build step and no server code.

- **Locally:** serve the folder with any static server, for example `python3 -m http.server 8000`, then open `http://localhost:8000/`. Opening the files directly from disk may block some scripts in some browsers.
- **GitHub Pages:** in the repository settings, open **Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`, and save.

The language toggle (العربية / English) is in the top bar of every page. The visitor's choice is remembered in the browser.

## Admin panel and live link

Open `admin.html` (or any `A-*.dc.html` screen). Publishing in the admin updates the website pages straight away, in English and Arabic:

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
