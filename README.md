# HACCP Hub · Bella & Bona

Cleaning and disinfection checklists, issues, shift records and 256 training shorts (EN/DE).

- `index.html`, `app.js`: the app. `store.js`: Google sign-in and Firebase. `data.json`: zones, tasks, lessons.
- Records: Firebase Realtime Database `quality-control-24`, under `/haccp`.
- Videos: same database, `/haccp-videos/data/{id}`. Lesson n is clip n + 70; the other clips are the shift walkthrough.
- Starting access is the `START` list in `store.js`; managers change it on the Team page. Any verified `@bellabona.com` Google sign-in enters as Operator.
- `redesign-prototype.html` (dish checks), `daily.html`, `scripts/` and `.github/workflows/` belong to the dish quality app and its reports.

Deploys from `main` with GitHub Pages. No build step.
