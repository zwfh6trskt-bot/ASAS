// Serveur ASAS : API JSON (/api/*) + site statique, sur une seule origine. Aucune dépendance hors `pg`.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, normalize, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { routes, HttpError } from './routes.mjs';
import { sessionUser, createSession, cookieHeader, readCookie } from './auth.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = +process.env.PORT || 8080;
const PROD = process.env.NODE_ENV === 'production';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8' };
const PUBLIC = /^\/(index\.html|assets\/[\w./-]+|robots\.txt|favicon\.ico)?$/;

const SECURITY = {
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  ...(PROD ? { 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains' } : {}),
};

// Limitation de débit en mémoire (par IP et par route) — suffisant pour une instance ; Redis si plusieurs instances.
const hits = new Map();
function limited(key, max, windowSec) {
  const now = Date.now(); const arr = (hits.get(key) || []).filter((t) => now - t < windowSec * 1000);
  arr.push(now); hits.set(key, arr); return arr.length > max;
}
setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (!v.some((t) => now - t < 3600e3)) hits.delete(k); }, 600e3).unref();

function send(res, status, body, headers = {}) {
  const data = typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body);
  res.writeHead(status, { ...SECURITY, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(data);
}
function readBody(req, max) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > max) { reject(new HttpError(413, 'too_large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { if (!chunks.length) return resolve({}); try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch { reject(new HttpError(400, 'bad_json')); } });
    req.on('error', reject);
  });
}

async function api(req, res, url) {
  const route = routes.find((r) => r.method === req.method && r.re.test(url.pathname));
  if (!route) return send(res, 404, { error: 'notfound' });
  // Protection CSRF : toute écriture doit porter l'en-tête X-ASAS (impossible depuis un formulaire tiers sans pré-vol CORS refusé).
  if (req.method !== 'GET' && req.headers['x-asas'] !== '1') return send(res, 403, { error: 'csrf' });
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  if (limited(ip + ':all', 600, 60) || (route.rate && limited(ip + ':' + route.re.source, ...route.rate))) return send(res, 429, { error: 'rate' });
  const token = readCookie(req);
  const uid = await sessionUser(token);
  const cookies = [];
  const ctx = {
    uid, token, ip, params: url.pathname.match(route.re).groups || {},
    body: req.method === 'GET' ? {} : await readBody(req, route.maxBody || 1e6),
    setSession: async (userId) => cookies.push(cookieHeader(await createSession(userId), PROD)),
    clearSession: () => cookies.push(cookieHeader(null, PROD)),
  };
  const out = await route.handler(ctx);
  if (out && out.__file) {
    const { name, mime, buf } = out.__file;
    const inline = /^image\/(webp|png|jpeg|gif)$|^application\/pdf$/.test(mime);
    return send(res, 200, buf, { 'Content-Type': mime, 'Cache-Control': 'private, max-age=3600', 'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(name)}` });
  }
  send(res, 200, out ?? { ok: true }, cookies.length ? { 'Set-Cookie': cookies } : {});
}

async function statics(req, res, url) {
  let p = decodeURIComponent(url.pathname);
  if (!PUBLIC.test(p)) p = '/';
  if (p === '/') p = '/index.html';
  const file = normalize(join(ROOT, p));
  if (!file.startsWith(ROOT)) return send(res, 403, 'forbidden', { 'Content-Type': 'text/plain' });
  try {
    await stat(file);
    const body = await readFile(file);
    const ext = extname(file);
    send(res, 200, body, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=86400' });
  } catch { send(res, 404, 'not found', { 'Content-Type': 'text/plain' }); }
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname.startsWith('/api/')) await api(req, res, url);
    else if (req.method === 'GET' || req.method === 'HEAD') await statics(req, res, url);
    else send(res, 405, { error: 'method' });
  } catch (e) {
    if (e instanceof HttpError) return send(res, e.status, { error: e.message, fields: e.fields });
    const m = String(e.message || '');
    // Erreurs remontées par les fonctions SQL et les règles RLS
    if (/forbidden|row-level security|permission denied/i.test(m)) return send(res, 403, { error: 'forbidden' });
    if (/message required/.test(m)) return send(res, 422, { error: 'validation', fields: { message: 'message' } });
    if (/violates check constraint "inventory_ok"/.test(m)) return send(res, 422, { error: 'validation', fields: { form: 'inventory' } });
    console.error(new Date().toISOString(), req.method, url.pathname, m);
    send(res, 500, { error: 'server' });
  }
}).listen(PORT, () => console.log(`ASAS en écoute sur :${PORT}`));
