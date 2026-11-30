import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';

// Loopback-only test fixture for Netlify's document contract. The deployed host
// must still be checked independently; this server is never shipped in dist.
const root = resolve(import.meta.dirname, '../dist');
const missing = await readFile(resolve(root, '404.html'));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
};

createServer(async (request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD' });
    response.end();
    return;
  }
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); }
  catch { response.writeHead(400); response.end(); return; }
  const file = resolve(root, `.${pathname === '/' ? '/index.html' : pathname}`);
  if (!file.startsWith(`${root}/`) && !file.startsWith(`${root}\\`)) {
    response.writeHead(400);
    response.end();
    return;
  }
  let body = missing;
  let status = 404;
  let type = types['.html'];
  try {
    body = await readFile(file);
    status = 200;
    type = types[extname(file)] ?? 'application/octet-stream';
  } catch {
    // Missing assets and documents both retain their real 404 status.
  }
  response.writeHead(status, {
    'Content-Type': type,
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
  });
  response.end(request.method === 'HEAD' ? undefined : body);
}).listen(4175, '127.0.0.1');
