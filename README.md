# Aldermere International School: website prototype

An interactive static prototype for **Aldermere International School**, a fictional bilingual and international school
in Ho Chi Minh City (age 2 to 18, three pathways, four campuses). The interface is in English.

The project began as a redesign concept for a real school's website. In December 2026 it was rebuilt as a fictional
school, so it no longer uses a real organisation's name, people, photos or claims. The repository name and URL are
unchanged so existing links keep working.

## Everything here is fictional

- The school, campuses, addresses, fees, statistics, news and jobs are made up. Email uses the reserved `.example` domain.
- No testimonials and no named people. Photos are illustrative and are never attributed a quote.
- Nothing is sent anywhere. Forms save to `sessionStorage` in the current tab.

## Images and fonts

- Photos: [Unsplash](https://unsplash.com/license), free for commercial use, loaded from `images.unsplash.com`. The IDs are listed in `PH` in `build/pages.cjs` and in `assets/js/data.js`.
- Crest, colonnade and city map: drawn in code in `build/art.cjs`.
- Noto Serif Display and Be Vietnam Pro: SIL Open Font License, self-hosted in `assets/fonts/`.

## Structure

```text
build/            page generator: layout.cjs (shell), pages.cjs (content), art.cjs (drawn SVG), site.cjs (runner)
assets/css/       site.css (tokens, layout, components), flows.css (interactive flows)
assets/js/        data.js (all data), core.js (store, dialogs, validation), flows.js (flows), campus/path/enquiry.js (pages)
qa/e2e.cjs        browser tests for every flow
*/index.html      generated, do not edit by hand
```

```bash
node build/site.cjs            # rebuild every page
node build/site.cjs --check    # verify generated pages are current
python3 -m http.server 8927 --bind 127.0.0.1
NODE_PATH=<folder with playwright> node qa/e2e.cjs
```

Dates (events, deadlines, tour slots, school year) are calculated from today's date, so the demo does not expire.
