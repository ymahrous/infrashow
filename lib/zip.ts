/* Minimal ZIP writer. Photos are already compressed, so files are stored as they are. */
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
function crc32(b: Uint8Array) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = TABLE[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

export class ZipWriter {
  private parts: BlobPart[] = []; private index: ArrayBuffer[] = []; private offset = 0; private names = new Set<string>();

  /** Two photos may share a file name; later ones get a number. */
  private unique(name: string) {
    const dot = name.lastIndexOf('.'), stem = dot > 0 ? name.slice(0, dot) : name, ext = dot > 0 ? name.slice(dot) : '';
    let out = name; for (let i = 2; this.names.has(out.toLowerCase()); i++) out = `${stem} (${i})${ext}`;
    this.names.add(out.toLowerCase()); return out;
  }
  async add(name: string, file: Blob, when = new Date()) {
    const label = new TextEncoder().encode(this.unique(name)), crc = crc32(new Uint8Array(await file.arrayBuffer()));
    const time = when.getHours() << 11 | when.getMinutes() << 5 | when.getSeconds() >> 1, date = when.getFullYear() - 1980 << 9 | when.getMonth() + 1 << 5 | when.getDate();
    const shared = (v: DataView, o: number) => { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 6, time, true); v.setUint16(o + 8, date, true);
      v.setUint32(o + 10, crc, true); v.setUint32(o + 14, file.size, true); v.setUint32(o + 18, file.size, true); v.setUint16(o + 22, label.length, true); };
    const local = new ArrayBuffer(30 + label.length), a = new DataView(local); a.setUint32(0, 0x04034b50, true); shared(a, 4); new Uint8Array(local).set(label, 30);
    const entry = new ArrayBuffer(46 + label.length), c = new DataView(entry); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); shared(c, 6); c.setUint32(42, this.offset, true); new Uint8Array(entry).set(label, 46);
    this.parts.push(local, file); this.index.push(entry); this.offset += local.byteLength + file.size;
  }
  finish() {
    const size = this.index.reduce((s, e) => s + e.byteLength, 0), end = new ArrayBuffer(22), v = new DataView(end);
    v.setUint32(0, 0x06054b50, true); v.setUint16(8, this.index.length, true); v.setUint16(10, this.index.length, true); v.setUint32(12, size, true); v.setUint32(16, this.offset, true);
    return new Blob([...this.parts, ...this.index, end], { type: 'application/zip' });
  }
}
