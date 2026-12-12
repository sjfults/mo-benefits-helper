/* Live sync for caseworker updates.
 *
 * The server only ever sees locked (end-to-end encrypted) update codes. It
 * cannot read names, statuses or anything else inside them.
 *
 *   Mailbox id = SHA-256 of the caseworker's public key (hex). Clients work it
 *   out from the caseworker code; the caseworker registers it with a secret
 *   read token (only the token's hash is stored).
 *   Each client writes to one slot = SHA-256(clientId:mailbox), which only that
 *   client can compute, so a new update replaces the old one.
 *
 * KV keys:  m:<mailbox>         -> {tokenHash, created}
 *           u:<mailbox>:<slot>  -> "MOBH1...."   (metadata {t}, expires after 180 days)
 *
 * Everything else is served from ./public as static assets.
 */
const HEX64 = /^[0-9a-f]{64}$/;
const MAX_PKG = 16 * 1024;
const TTL = 180 * 24 * 3600;
const MAX_SLOTS = 500;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff'},
  });

async function sha256hex(text) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
  return [...d].map(b => b.toString(16).padStart(2, '0')).join('');
}

async function readJson(req, max) {
  const len = +req.headers.get('content-length') || 0;
  if (len > max) return null;
  const text = await req.text();
  if (text.length > max) return null;
  try { return JSON.parse(text); } catch { return null; }
}

async function owner(env, mbox, req) {
  const m = await env.SYNC.get('m:' + mbox, 'json');
  if (!m) return {m: null, ok: false};
  const tok = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  return {m, ok: !!tok && (await sha256hex(tok)) === m.tokenHash};
}

async function api(req, env, path) {
  if (path === '/api/health') return json({ok: true, sync: !!env.SYNC});
  if (!env.SYNC) return json({error: 'sync not configured'}, 503);

  const parts = path.split('/').filter(Boolean); // api, mailbox, <id>, updates, <slot>
  if (parts[1] !== 'mailbox' || !HEX64.test(parts[2] || '')) return json({error: 'not found'}, 404);
  const mbox = parts[2];

  // Register a mailbox (caseworker turns on live sync).
  if (parts.length === 3 && req.method === 'PUT') {
    const body = await readJson(req, 1024);
    if (!body || !HEX64.test(body.tokenHash || '')) return json({error: 'bad request'}, 400);
    const m = await env.SYNC.get('m:' + mbox, 'json');
    if (m) return m.tokenHash === body.tokenHash ? json({ok: true}) : json({error: 'taken'}, 409);
    await env.SYNC.put('m:' + mbox, JSON.stringify({tokenHash: body.tokenHash, created: Date.now()}));
    return json({ok: true}, 201);
  }

  if (parts[3] !== 'updates') return json({error: 'not found'}, 404);

  // A client sends a locked update.
  if (parts.length === 4 && req.method === 'POST') {
    const body = await readJson(req, MAX_PKG + 512);
    if (!body || !HEX64.test(body.slot || '') || typeof body.pkg !== 'string' || !/^MOBH1\.[\w-]+$/.test(body.pkg) || body.pkg.length > MAX_PKG)
      return json({error: 'bad request'}, 400);
    if (!(await env.SYNC.get('m:' + mbox))) return json({error: 'no such caseworker'}, 404);
    await env.SYNC.put(`u:${mbox}:${body.slot}`, body.pkg, {expirationTtl: TTL, metadata: {t: Date.now()}});
    return json({ok: true}, 201);
  }

  // The caseworker collects updates (needs the read token).
  if (parts.length === 4 && req.method === 'GET') {
    const {m, ok} = await owner(env, mbox, req);
    if (!m) return json({error: 'not found'}, 404);
    if (!ok) return json({error: 'forbidden'}, 403);
    const since = +new URL(req.url).searchParams.get('since') || 0;
    const list = await env.SYNC.list({prefix: `u:${mbox}:`, limit: MAX_SLOTS});
    const fresh = list.keys.filter(k => ((k.metadata && k.metadata.t) || 0) > since);
    const items = await Promise.all(fresh.map(async k => ({slot: k.name.slice(-64), t: k.metadata.t, pkg: await env.SYNC.get(k.name)})));
    return json({items: items.filter(i => i.pkg), now: Date.now()});
  }

  // The caseworker removes a client's slot.
  if (parts.length === 5 && req.method === 'DELETE' && HEX64.test(parts[4])) {
    const {m, ok} = await owner(env, mbox, req);
    if (!m || !ok) return json({error: 'forbidden'}, 403);
    await env.SYNC.delete(`u:${mbox}:${parts[4]}`);
    return json({ok: true});
  }

  return json({error: 'not found'}, 404);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) {
      try { return await api(req, env, url.pathname); }
      catch { return json({error: 'server error'}, 500); }
    }
    return env.ASSETS.fetch(req);
  },
};
