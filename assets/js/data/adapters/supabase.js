// Adaptateur Supabase (production) — même contrat que store.js, sans dépendance (REST PostgREST + GoTrue).
// Activation : CONFIG.backend = 'supabase' + url/anonKey. La clé anon est publique ; la sécurité repose sur RLS (backend/supabase/migrations/002_security.sql).
// NON TESTÉ contre une instance réelle à ce stade : à valider lors du branchement (voir backend/README.md).
import { CONFIG } from '../../config.js';
import { ls } from '../../core/dom.js';

const base = () => CONFIG.supabase.url.replace(/\/$/, '');
const session = () => ls.get('asas.sb.session');
const headers = (json = true) => ({ apikey: CONFIG.supabase.anonKey, Authorization: `Bearer ${session()?.access_token || CONFIG.supabase.anonKey}`, ...(json ? { 'Content-Type': 'application/json' } : {}) });

async function req(path, opts = {}) {
  const r = await fetch(base() + path, { ...opts, headers: { ...headers(), ...(opts.headers || {}) } });
  if (r.status === 401 && session()?.refresh_token && !opts._retry) { await refresh(); return req(path, { ...opts, _retry: true }); }
  if (!r.ok) throw Object.assign(new Error((await r.json().catch(() => ({}))).message || r.statusText), { status: r.status });
  return r.status === 204 ? null : r.json();
}
async function refresh() {
  const s = await req('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: session().refresh_token }), _retry: true });
  ls.set('asas.sb.session', s);
}

export const auth = {
  async signUp(email, password, meta) { const s = await req('/auth/v1/signup', { method: 'POST', body: JSON.stringify({ email, password, data: meta }) }); if (s.access_token) ls.set('asas.sb.session', s); return s; },
  async signIn(email, password) { const s = await req('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) }); ls.set('asas.sb.session', s); return s; },
  async signOut() { try { await req('/auth/v1/logout', { method: 'POST' }); } finally { ls.del('asas.sb.session'); } },
  user: () => session()?.user || null,
};

// Accès table : select('businesses', 'status=eq.approved&select=*')
export const select = (table, query = 'select=*') => req(`/rest/v1/${table}?${query}`);
export const insert = (table, row) => req(`/rest/v1/${table}`, { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(row) });
export const update = (table, query, patch) => req(`/rest/v1/${table}?${query}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(patch) });
export const remove = (table, query) => req(`/rest/v1/${table}?${query}`, { method: 'DELETE' });
export const rpc = (fn, args) => req(`/rest/v1/rpc/${fn}`, { method: 'POST', body: JSON.stringify(args) });
export async function upload(bucket, path, file) {
  const r = await fetch(`${base()}/storage/v1/object/${bucket}/${path}`, { method: 'POST', headers: { ...headers(false), 'Content-Type': file.type }, body: file });
  if (!r.ok) throw new Error('upload failed'); return `${bucket}/${path}`;
}
