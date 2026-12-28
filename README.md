# HACCP Hub · Bella & Bona

Cleaning and disinfection checklists, issues, shift records and 256 training shorts (EN/DE).

- `index.html`, `app.js`: the app. `store.js`: email/password sign-in and Firebase. `data.json`: zones, tasks, lessons.
- `forms.js`: the online V16 HACCP forms, their limits and checks. F-12 and F-14 stay on paper until the database is locked.
- Records: Firebase Realtime Database `quality-control-24`, under `/haccp`.
- Videos: same database, `/haccp-videos/data/{id}`. Lesson n is clip n + 70; the other clips are the shift walkthrough.
- Access: the `MANAGERS` list in `store.js`. Passwords are set in Firebase > Authentication > Users, never in this repo.
- `redesign-prototype.html` (dish checks), `daily.html`, `scripts/` and `.github/workflows/` belong to the dish quality app and its reports.

Deploys from `main` with GitHub Pages. No build step.
