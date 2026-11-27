// Mots de passe (scrypt, natif Node) et sessions par cookie HttpOnly.
import { scrypt, randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { asSystem } from './db.mjs';

const KEYLEN = 64, N = 16384;
const scryptP = (pw, salt) => new Promise((res, rej) => scrypt(pw, salt, KEYLEN, { N, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? rej(e) : res(k))));

export async function hashPassword(pw) {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString('hex')}$${(await scryptP(pw, salt)).toString('hex')}`;
}
export async function verifyPassword(pw, stored) {
  const [alg, salt, hash] = String(stored || '').split('$');
  if (alg !== 'scrypt' || !salt || !hash) return false;
  const k = await scryptP(pw, Buffer.from(salt, 'hex'));
  const h = Buffer.from(hash, 'hex');
  return h.length === k.length && timingSafeEqual(h, k);
}

const sha = (t) => createHash('sha256').update(t).digest('hex');
export const COOKIE = 'asas_sid';
const TTL_DAYS = 30;

export async function createSession(userId) {
  const token = randomBytes(32).toString('base64url');
  await asSystem((q) => q("insert into auth.sessions (token_hash, user_id, expires_at) values ($1, $2, now() + interval '30 days') returning user_id", [sha(token), userId]));
  return token;
}
export async function sessionUser(token) {
  if (!token || token.length > 100) return null;
  const r = await asSystem((q) => q('select user_id from auth.sessions where token_hash = $1 and expires_at > now()', [sha(token)]));
  return r[0]?.user_id || null;
}
export async function destroySession(token) {
  if (token) await asSystem((q) => q('delete from auth.sessions where token_hash = $1 returning user_id', [sha(token)]));
}
export function cookieHeader(token, secure) {
  const base = `${COOKIE}=${token || ''}; Path=/; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`;
  return token ? `${base}; Max-Age=${TTL_DAYS * 86400}` : `${base}; Max-Age=0`;
}
export function readCookie(req, name = COOKIE) {
  const m = (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(name + '='));
  return m ? decodeURIComponent(m.slice(name.length + 1)) : null;
}
