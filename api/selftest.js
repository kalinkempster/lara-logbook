import { del, get, head, put } from '@vercel/blob';
export async function GET() {
  const p = `selftest-${Date.now()}.json`, o = { access: 'private', contentType: 'application/json', cacheControlMaxAge: 60 }, out = [];
  for (const size of [100, 6000, 60000]) {
    const big = JSON.stringify({ d: Array.from({ length: size }, () => 'abcdefghijklmnop0123456789'[Math.floor(Math.random() * 26)]).join('') }), r = { size };
    const a = await put(p, big, { ...o, allowOverwrite: true }); r.put = a.etag;
    const g = await get(p, { access: 'private', useCache: false }); r.get = g.blob.etag; await new Response(g.stream).text();
    r.head = (await head(p)).etag;
    const t = async e => { try { return !!(await put(p, big + ' ', { ...o, allowOverwrite: true, ifMatch: e })).etag; } catch (x) { return x.name + ': ' + x.message; } };
    r.writeWithGet = await t(g.blob.etag);
    r.writeWithStripped = await t(((await get(p, { access: 'private', useCache: false })).blob.etag).replace(/^W\//, ''));
    r.writeWithHead = await t((await head(p)).etag);
    out.push(r);
  }
  await del(p);
  return Response.json(out);
}
