import { crc32, deflateSync } from 'node:zlib';

/** A generated PNG: blue sky over textured grass. */
export function photo(name: string, w = 480, h = 320, seed = 1) {
  let s = seed; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648, raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = rnd() * 50 - 25, sky = y < h * .45, o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = sky ? 95 : 78 + k; raw[o + 1] = sky ? 150 : 112 + k; raw[o + 2] = sky ? 222 : 44 + k * .6; }
  const part = (type: string, d: Buffer) => { const b = Buffer.concat([Buffer.from(type), d]), out = Buffer.alloc(d.length + 12); out.writeUInt32BE(d.length); b.copy(out, 4); out.writeUInt32BE(crc32(b), d.length + 8); return out; };
  const head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head.set([8, 2], 8);
  return { name, mimeType: 'image/png', buffer: Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', deflateSync(raw)), part('IEND', Buffer.alloc(0))]) };
}
