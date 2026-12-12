# Live sync for caseworkers

Live sync delivers client updates to a caseworker's Caseload page without copy and
paste. It uses Cloudflare's free tier and keeps the same privacy promise: the
server only stores locked updates it cannot read.

## How it works

1. When a caseworker turns on caseworker tools (or presses "Turn on live updates"),
   the app registers a **mailbox** on the server. The mailbox id is a hash of the
   caseworker's public key. A random read token stays in the caseworker's encrypted
   vault, and the server stores only the token's hash.
2. A client connects with the caseworker code and leaves "Keep this caseworker
   updated automatically" checked. Each time they save a change on an application,
   the app encrypts a status-only update to the caseworker's key and posts it to the
   mailbox. Each client has one slot, so a new update replaces the old one.
3. The Caseload page checks the mailbox when it opens and every minute while it's
   open. It decrypts updates on the device. An older update never replaces a newer one.

What the server can see: that a mailbox exists, how many client slots it has, when
each was last written, and the senders' IP addresses (as any website can). It can't
see names, programs, statuses or anything else in an update. Updates expire after 180
days without a change. Removing a client deletes their slot.

Clients can turn automatic updates off for any caseworker on the Share progress page.
Copy-and-paste codes keep working everywhere, including where the server isn't
available (the prototype page, local files).

## Deploying

`wrangler.jsonc` defines the Worker (`src/worker.js`), the static site
(`public/`), and a KV namespace bound as `SYNC`.

- **Workers Builds (connected to GitHub):** the build runs `npx wrangler deploy`,
  and Wrangler creates the KV namespace automatically on the first deploy
  (automatic provisioning, Wrangler 4.45 or later). Check the first build log for
  a "Provisioning SYNC" line.
- If the build log says the namespace couldn't be created, create one yourself:
  Cloudflare dashboard > **Storage & databases > Workers KV > Create**, name it
  `mo-benefits-sync`. Then add its id to `wrangler.jsonc`:
  `"kv_namespaces": [{ "binding": "SYNC", "id": "<namespace id>" }]`.
- Check that it's working by opening `/api/health`. It should show `{"ok":true,"sync":true}`.

## Free tier limits

Workers KV on the free plan allows 1,000 writes and 100,000 reads a day across the
account. Each automatic client update is one write. Each Caseload check is one list
plus one read per new update. That covers a small team, roughly a few hundred client
updates a day. If you outgrow it, the Workers Paid plan costs $5 a month.

## Local development

`npm install`, then `npm run dev`, which runs the Worker with a local KV at
http://localhost:8787.
