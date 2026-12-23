// Copies the font and draws the home screen icon (plain PNG, no image library).
import { copyFileSync, writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
copyFileSync('node_modules/@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2', 'public/figtree.woff2');
const N = 512, px = Buffer.alloc((N * 4 + 1) * N);
const box = (x, y, l, t, r, b, q) => {
  const dx = Math.max(l + q - x, 0, x - r + q), dy = Math.max(t + q - y, 0, y - b + q);
  return Math.hypot(dx, dy) <= q && x >= l && x <= r && y >= t && y <= b;
};
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  let c = [142, 58, 148];
  if (box(x, y, 136, 104, 376, 408, 30)) c = [255, 247, 252];
  if (box(x, y, 136, 104, 184, 408, 24)) c = [240, 160, 205];
  if (box(x, y, 220, 176, 336, 196, 10) || box(x, y, 220, 232, 336, 252, 10) || box(x, y, 220, 288, 296, 308, 10)) c = [142, 58, 148];
  px.set([...c, 255], y * (N * 4 + 1) + 1 + x * 4);
}
const chunk = (t, d) => {
  const o = Buffer.alloc(d.length + 12); o.writeUInt32BE(d.length); o.write(t, 4); d.copy(o, 8);
  o.writeUInt32BE(crc32(o.subarray(4, d.length + 8)), d.length + 8); return o;
};
const head = Buffer.alloc(13); head.writeUInt32BE(N); head.writeUInt32BE(N, 4); head.set([8, 6, 0, 0, 0], 8);
writeFileSync('public/icon.png', Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', head), chunk('IDAT', deflateSync(px)), chunk('IEND', Buffer.alloc(0))]));
