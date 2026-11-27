// Routeur par hash simple (#nom ou #prefixe-identifiant), compatible hébergement statique et future app mobile.
import { bus } from './dom.js';

const exact = new Map();
const prefixed = [];
let current = null;
let depth = 0;

export function route(name, loader, { prefix = false, tab = null } = {}) {
  (prefix ? prefixed : null)?.push({ name, loader, tab });
  if (!prefix) exact.set(name, { name, loader, tab });
}

export function parse(hash = location.hash) {
  const h = decodeURIComponent(hash.replace(/^#/, '')) || 'accueil';
  if (exact.has(h)) return { ...exact.get(h), param: null, raw: h };
  for (const r of prefixed) if (h.startsWith(r.name + '-')) return { ...r, param: h.slice(r.name.length + 1), raw: h };
  return { ...exact.get('accueil'), param: null, raw: 'accueil', notFound: h !== 'accueil' };
}

export function go(name, { replace = false } = {}) {
  const target = '#' + name;
  if (location.hash === target) { bus.emit('route:refresh'); return; }
  depth++;
  if (replace) { history.replaceState(null, '', target); window.dispatchEvent(new HashChangeEvent('hashchange')); }
  else location.hash = name;
}
export function back(fallback = 'accueil') {
  if (depth > 0) { depth--; history.back(); } else go(fallback, { replace: true });
}
export const currentRoute = () => current;
export function setCurrent(r) { current = r; }
