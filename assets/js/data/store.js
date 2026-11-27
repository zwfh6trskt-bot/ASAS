// Adaptateur « local » : persistance navigateur, même contrat que l'adaptateur Supabase (adapters/supabase.js).
import { ls } from '../core/dom.js';
import * as S from './seed.js';

const KEY = 'asas.db.v3';
let db = null;

export async function hashPassword(password, salt) {
  salt = salt || [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
  try {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 120000, hash: 'SHA-256' }, key, 256);
    return { salt, hash: [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('') };
  } catch {
    // Contexte sans WebCrypto : empreinte de secours (prototype uniquement).
    let h = 0; for (const c of salt + password) h = (h * 31 + c.charCodeAt(0)) | 0;
    return { salt, hash: 'x' + (h >>> 0).toString(16) };
  }
}

async function seed() {
  const creds = {};
  for (const u of S.USERS) creds[u.id] = await hashPassword(S.DEMO_PASSWORD, 'demo-salt-' + u.id);
  return {
    v: 3,
    users: S.USERS.map((u) => ({ ...u, avatar: null, createdAt: Date.now(), demo: true })),
    creds,
    businesses: structuredClone(S.BUSINESSES),
    products: structuredClone(S.PRODUCTS),
    posts: structuredClone(S.POSTS),
    promotions: structuredClone(S.PROMOTIONS),
    projects: structuredClone(S.PROJECTS),
    conversations: structuredClone(S.CONVERSATIONS),
    notifications: structuredClone(S.NOTIFICATIONS),
    favorites: {},
    leads: [],
    outbox: [],
    settings: {
      // Adresses prévues (futures, non actives) — modifiables dans l'administration sans toucher au code.
      emails: { contact: 'contact@asas.dz', admin: 'admin@asas.dz', support: 'support@asas.dz' },
      emailsActive: false,
    },
    audit: [],
  };
}

// Mode serveur : l'instantané renvoyé par /api/snapshot (déjà filtré par les règles RLS) devient le cache local.
let remote = false;
export const isRemote = () => remote;
export function loadRemote(snap) {
  remote = true;
  const users = new Map((snap.users || []).map((u) => [u.id, { ...u }]));
  if (snap.me) users.set(snap.me.id, { ...users.get(snap.me.id), ...snap.me });
  for (const c of snap.conversations || []) if (c.clientName && !users.has(c.clientId)) users.set(c.clientId, { id: c.clientId, name: c.clientName });
  for (const p of snap.projects || []) if (p.ownerName && !users.has(p.ownerId)) users.set(p.ownerId, { id: p.ownerId, name: p.ownerName });
  db = {
    v: 3, remote: true, users: [...users.values()], creds: {},
    businesses: snap.businesses || [], products: snap.products || [], posts: snap.posts || [], promotions: snap.promotions || [],
    projects: snap.projects || [], conversations: snap.conversations || [], notifications: snap.notifications || [],
    favorites: snap.me ? { [snap.me.id]: snap.favorites || [] } : {}, leads: [], outbox: snap.outbox || [],
    settings: snap.settings || { emails: { contact: 'contact@asas.dz', admin: 'admin@asas.dz', support: 'support@asas.dz' }, emailsActive: false }, audit: [],
  };
  return db;
}

export async function load() {
  db = ls.get(KEY);
  if (!db || db.v !== 3) { db = await seed(); save(); }
  return db;
}
export const data = () => db;
export function save() { if (remote) return; if (!ls.set(KEY, db)) console.warn('Stockage local indisponible : les données ne seront pas conservées.'); }
export async function reset() { db = await seed(); save(); return db; }
