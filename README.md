# Missouri benefits paperwork helper

One profile, one set of documents, many applications. A person types or speaks their information once, uploads documents once, and gets pre-filled answers, document checklists and printable packets for:

Missouri nondriver ID · Child care subsidy · SSI/SSDI · MO HealthNet (Medicaid) · SNAP · WIC · LIHEAP · Section 8 Housing Choice Voucher

It also tracks each application's status and makes a status-only summary to share with a caseworker, family member or friend.

## How it works (prototype)

- Single static page (`index.html`), no build step, no server.
- All data is encrypted in the browser (AES-256-GCM, key derived from the user's passcode with PBKDF2, 310k iterations) and stored in IndexedDB. Nothing leaves the device.
- Voice input uses the browser's speech recognition (Chrome, Edge, Safari) and reads questions aloud with speech synthesis.
- The app does **not** submit to agencies. It prepares answers and packets and links to each agency's official application.

Program requirements were checked against official DOR, DSS, DESE, DHSS, SSA and SLHA pages on 2026-12-12. They change: re-check before relying on them (see `P` in `index.html`).

## Run locally

Open `index.html` through any static server, for example `python3 -m http.server`, then visit http://localhost:8000.

## Roadmap

- Move UI text into a translation file so Spanish and other languages can be added.
- Caseworker mode for nonprofit teams (client list, consented access).
- Optional encrypted sync/backup to the user's own Google Drive.
- Fill official PDF forms where agencies publish fillable PDFs.
