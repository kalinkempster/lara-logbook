// The server only ever holds ciphertext plus a hash of the login token.
import { createHash, timingSafeEqual } from 'node:crypto';
const sha = s => createHash('sha256').update(String(s)).digest('hex');
const same = (a, b) => timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)));
const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
// Blob reads of files over about 1 KB are compressed and come back with a weak ETag (W/"..."), which a conditional write never matches.
const strong = e => typeof e === 'string' ? e.replace(/^W\//, '') : e;
const hex64 = s => typeof s === 'string' && /^[0-9a-f]{64}$/.test(s);
const okBody = b => b && hex64(b.token) && /^[0-9a-f]{32}$/.test(b.salt) && typeof b.data === 'string' && b.data.length < 4e6;

export function makeVault({ read, write }, setupCode) {
  const fails = new Map();
  const ip = r => (r.headers.get('x-forwarded-for') || '').split(',')[0].trim();
  const blocked = r => { const f = fails.get(ip(r)); return f && f.n >= 10 && Date.now() - f.t < 6e5; };
  const fail = r => {
    const f = fails.get(ip(r)), fresh = f && Date.now() - f.t < 6e5;
    if (fails.size > 5000) fails.clear();
    fails.set(ip(r), { n: fresh ? f.n + 1 : 1, t: Date.now() });
    return json({ error: 'denied' }, 401);
  };
  const authed = (r, rec) => same(sha((r.headers.get('authorization') || '').replace(/^Bearer /, '')), rec.authHash);
  const safe = fn => async r => { try { const res = await fn(r); console.log(r.method, res.status); return res; } catch (e) { console.error(e?.name, e?.message); return json({ error: 'server' }, 500); } };

  return {
    GET: safe(async r => {
      const cur = await read();
      if (!cur) return json({ exists: false });
      if (!r.headers.get('authorization')) return json({ exists: true, salt: cur.rec.salt });
      if (blocked(r)) return json({ error: 'wait' }, 429);
      if (!authed(r, cur.rec)) return fail(r);
      return json({ exists: true, salt: cur.rec.salt, data: cur.rec.data, etag: strong(cur.etag) });
    }),
    PUT: safe(async r => {
      if (blocked(r)) return json({ error: 'wait' }, 429);
      const b = await r.json().catch(() => null);
      if (!okBody(b)) return json({ error: 'bad request' }, 400);
      const cur = await read();
      if (cur ? !authed(r, cur.rec) : !setupCode || !same(r.headers.get('x-setup-code') || '', setupCode)) return fail(r);
      if (cur && strong(b.etag) !== strong(cur.etag)) return json({ error: 'changed' }, 409);
      const etag = await write({ v: 1, salt: b.salt, authHash: sha(b.token), data: b.data }, strong(cur?.etag));
      return etag ? json({ etag }) : json({ error: 'changed' }, 409);
    }),
  };
}
