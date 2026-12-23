# Lara's Logbook

Private logbook for FRANZCOG Year 1: Logbook, Follow Up, Assessments, Tasks.

- `public/` is the app. Logbook fields, starting tiles and the assessment list are at the top of `public/app.js`.
- `api/vault.js` stores one encrypted file in a private Vercel Blob store. Logic is in `lib/vault.js`.
- Entries are encrypted in the browser with Lara's passphrase. No patient data or secrets belong in this repo.

Vercel needs a private Blob store connected to the project and a `SETUP_CODE` environment variable (used once, for first-time setup).

Test locally: `npm i && npm run build && node test/server.mjs`, then `python3 test/run.py` (needs Playwright).
