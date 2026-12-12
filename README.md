# Missouri benefits paperwork helper

One profile, one set of documents, many applications. A person types or speaks their information once, uploads documents once, and gets pre-filled answers, document checklists and printable packets for:

Missouri nondriver ID · Child care subsidy · SSI/SSDI · MO HealthNet (Medicaid) · SNAP · WIC · LIHEAP · Section 8 Housing Choice Voucher

It also tracks each application's status and shares status-only updates with a caseworker, family member or friend.

## How it works (prototype)

- Static site in `public/` (no build step), served by a Cloudflare Worker (`src/worker.js`) that also hosts the optional encrypted live-sync mailbox.
- All data is encrypted in the browser (AES-256-GCM, key derived from the user's passcode with PBKDF2-SHA256, 600k iterations) and stored in IndexedDB. Nothing leaves the device unless the person makes a backup.
- Voice input uses the browser's speech recognition (Chrome, Edge, Safari) and reads questions aloud with speech synthesis.
- The app does **not** submit to agencies. It prepares answers and packets and links to each agency's official application.

Program requirements were checked against official DOR, DSS, DESE, DHSS, SSA and SLHA pages on 2026-12-12. They change: re-check before relying on them (see `P` in `public/js/app.js`).

## Caseworker mode

Turn on from Share progress → "Turn on caseworker tools". There is still no server:

- The caseworker gets a **caseworker code** (an ECDH P-256 public key) to give clients.
- A client pastes it once and taps "Make secure update code". The update (programs, statuses, next steps, optional phone and case numbers; never SSN, income or documents) is encrypted to that key (ECDH + HKDF + AES-GCM). They send it by text or email.
- The caseworker pastes it into **Caseload**. Only their device, unlocked with their passcode, can open it. The caseload shows who needs attention (more info requested, due or overdue steps, no update in 14+ days), plus private notes.
- The caseload lives in the caseworker's encrypted vault and is included in their backups.

**Live sync:** on the hosted site, updates can also arrive automatically through a small Cloudflare Worker mailbox that stores only the locked updates. See [docs/live-sync.md](docs/live-sync.md).

## Backups

- **Backup file:** the Privacy and backup page saves an encrypted `.json` file. Restore it from the passcode screen on any device.
- **Google Drive (optional):** the same encrypted file is saved to the person's own Drive app folder. See [docs/google-drive-setup.md](docs/google-drive-setup.md).

## Languages

English and Spanish are included (`public/locales/es.js`). The app picks the browser language, and the header menu switches it. All text goes through `t()`, so adding another language means adding one file. See [public/locales/README.md](public/locales/README.md).

## Hosting

Live at https://mo-benefits-helper.s-j-fults.workers.dev, deployed from `main` by Cloudflare Workers Builds using `wrangler.jsonc`. `public/_headers` sets a strict Content Security Policy. The app also works on any static host (everything except live sync). GitHub Pages is free for public repos. Set the build command to none and the output directory to `/`.

## Run locally

`npm install && npm run dev` (Worker plus local KV, at http://localhost:8787), or serve `public/` with any static server.

## Roadmap

- Review the Spanish translation with a fluent speaker who knows Missouri benefits.
- Shared team view across caseworkers.
- Fill official PDF forms where agencies publish fillable PDFs.
