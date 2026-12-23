# Aldermere website prototype

Static HTML, CSS and JavaScript. No framework and no build dependencies beyond Node.

- Pages are generated. Edit `build/pages.cjs` (content) or `build/layout.cjs` (shell), then run `node build/site.cjs`. Never edit `*/index.html` by hand.
- All data lives in `assets/js/data.js`. Keep dates relative to today.
- Use the tokens in `assets/css/site.css`. Gold is an accent: hairlines, figures and one main button on navy. Gold text on a light background uses `--gold-ink`.
- The school is fictional. Do not add real organisations, named people, testimonials or outcome claims.
- Photos: free licence only, no identifiable children's faces.
- After a change, run `node build/site.cjs --check` and `qa/e2e.cjs`.
