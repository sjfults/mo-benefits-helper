# Missouri benefits paperwork helper

One profile, one set of documents, many applications. A person types or speaks their information once, uploads documents once, and gets pre-filled answers, document checklists and printable packets for:

Missouri nondriver ID · Child care subsidy · SSI/SSDI · MO HealthNet (Medicaid) · SNAP · WIC · LIHEAP · Section 8 Housing Choice Voucher

It also tracks each application's status and makes a status-only summary to share with a caseworker, family member or friend.

## How it works (prototype)

- Static site (`index.html`, `js/`), no build step, no server.
- All data is encrypted in the browser (AES-256-GCM, key derived from the user's passcode with PBKDF2-SHA256, 600k iterations) and stored in IndexedDB. Nothing leaves the device unless the person makes a backup.
- Voice input uses the browser's speech recognition (Chrome, Edge, Safari) and reads questions aloud with speech synthesis.
- The app does **not** submit to agencies. It prepares answers and packets and links to each agency's official application.

Program requirements were checked against official DOR, DSS, DESE, DHSS, SSA and SLHA pages on 2026-12-12. They change: re-check before relying on them (see `P` in `js/app.js`).

## Backups

- **Backup file:** the Privacy and backup page saves an encrypted `.json` file. Restore it from the passcode screen on any device.
- **Google Drive (optional):** the same encrypted file is saved to the person's own Drive app folder. See [docs/google-drive-setup.md](docs/google-drive-setup.md).

## Languages

English and Spanish are included (`locales/es.js`). The app picks the browser language, and the header menu switches it. All text goes through `t()`, so adding another language means adding one file. See [locales/README.md](locales/README.md).

## Hosting

Live at https://mo-benefits-helper.s-j-fults.workers.dev (Cloudflare Workers static assets, deployed from `main`). Any static host works; on Cloudflare (Workers or Pages) `_headers` sets a strict Content Security Policy. GitHub Pages is free for public repos. Set the build command to none and the output directory to `/`.

## Run locally

Open `index.html` through any static server, for example `python3 -m http.server`, then visit http://localhost:8000.

## Roadmap

- Review the Spanish translation with a fluent speaker who knows Missouri benefits.
- Caseworker mode for nonprofit teams (client list, consented access).
- Fill official PDF forms where agencies publish fillable PDFs.
