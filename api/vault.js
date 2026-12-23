import { get, put, BlobPreconditionFailedError } from '@vercel/blob';
import { makeVault } from '../lib/vault.js';
const PATH = 'vault.json';
const store = {
  async read() {
    const f = await get(PATH, { access: 'private', useCache: false });
    return f && f.statusCode === 200 ? { rec: await new Response(f.stream).json(), etag: f.blob.etag } : null;
  },
  async write(rec, etag) {
    try {
      const o = { access: 'private', contentType: 'application/json', cacheControlMaxAge: 60 };
      return (await put(PATH, JSON.stringify(rec), etag ? { ...o, allowOverwrite: true, ifMatch: etag } : o)).etag;
    } catch (e) {
      if (e instanceof BlobPreconditionFailedError) return null;
      throw e;
    }
  },
};
export const { GET, PUT } = makeVault(store, process.env.SETUP_CODE);
