# HACCP Hub · Bella & Bona

Cleaning and disinfection checklists, issues, shift records and 256 training shorts (EN/DE).

- `index.html`, `app.js`: the app. `store.js`: email/password sign-in and Firebase. `data.json`: zones, tasks, lessons.
- `forms.js`: the online V16 HACCP forms, their limits and checks. F-12 and F-14 stay on paper until the database is locked.
- `pdf.js`: fills the official V16 form PDFs (uploaded on the Setup page, stored in the locked database, never in this repo). `pdfmap.json`: position of every cell in exactly those files. A new form version needs a new map.
- `setup.js`: Setup lists, QR codes, fridge round, number pad. `i18n.js`: German. `sw.js`: opens the app without internet. Entries wait on the device (IndexedDB `haccp-queue`, see `store.js`) until they are sent.
- Records: Firebase Realtime Database `quality-control-24`, under `/haccp`.
- Videos: same database, `/haccp-videos/data/{id}`. Lesson n is clip n + 70; the other clips are the shift walkthrough.
- Access: `/haccp/users`. Managers add people, roles, branches and tasks on the Team & tasks page (`team.js`). Passwords are never stored in the database or this repo.
- `database.rules.json`: the lock. Publish it in Firebase > Realtime Database > Rules after every change.
- `redesign-prototype.html` (dish checks), `daily.html`, `scripts/` and `.github/workflows/` belong to the dish quality app and its reports.

Deploys from `main` with GitHub Pages. No build step.
