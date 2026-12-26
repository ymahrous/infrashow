/* Serves out/ the way a static host would, for the browser tests. */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';

const base = (process.env.SITE_BASE_PATH ?? '').replace(/\/+$/, ''), port = Number(process.env.PORT ?? 4173), root = join(process.cwd(), 'out');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain', '.ico': 'image/x-icon', '.png': 'image/png', '.jpg': 'image/jpeg', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
createServer(async (q, r) => {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname), send = (code, body, type) => { r.writeHead(code, { 'Content-Type': type }); r.end(body); };
  if (path === base || path.startsWith(base + '/')) { const rel = normalize(path.slice(base.length) || '/').replace(/[/\\]+$/, '');
    for (const f of rel ? [rel, `${rel}.html`] : ['/index.html']) { const full = join(root, f); if (!full.startsWith(root + sep)) break; try { return send(200, await readFile(full), TYPES[extname(full)] ?? 'application/octet-stream'); } catch {} } }
  send(404, await readFile(join(root, '404.html')), TYPES['.html']);
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}${base}/`));
