// Utilitaires DOM — aucune dépendance.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// Échappe toute valeur venant des données ou des utilisateurs avant insertion HTML.
const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (v) => (v === null || v === undefined ? '' : String(v)).replace(/[&<>"']/g, (c) => MAP[c]);

// Délégation d'événements : on(root,'click','[data-act]',fn)
// Un seul gestionnaire par (racine, type, sélecteur) : un nouveau rendu remplace l'ancien au lieu de l'empiler.
export function on(root, type, sel, fn, opts) {
  const h = (e) => { const t = e.target.closest(sel); if (t && root.contains(t)) fn(e, t); };
  const key = type + '|' + sel; root.__asasH ||= {};
  if (root.__asasH[key]) root.removeEventListener(type, root.__asasH[key], opts);
  root.__asasH[key] = h;
  root.addEventListener(type, h, opts);
  return () => root.removeEventListener(type, h, opts);
}

// Identifiants UUID v4 : compatibles avec la base PostgreSQL (le préfixe n'est utilisé qu'en secours).
export const uid = (p = '') => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : p + Math.random().toString(36).slice(2, 10) + Date.now().toString(36));
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function debounce(fn, ms = 180) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

// Stockage local tolérant (navigation privée, iframe sandbox…)
export const ls = {
  get(k, d = null) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};

// Petit bus d'événements applicatif
const subs = new Map();
export const bus = {
  on(ev, fn) { (subs.get(ev) || subs.set(ev, new Set()).get(ev)).add(fn); return () => subs.get(ev)?.delete(fn); },
  emit(ev, data) { subs.get(ev)?.forEach((fn) => { try { fn(data); } catch (e) { console.error(e); } }); },
};

// Lecture d'un fichier choisi par l'utilisateur (images compressées côté client)
export function readFile(file, { maxW = 1400, quality = 0.82 } = {}) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(fr.error);
    if (!file.type.startsWith('image/')) {
      fr.onload = () => resolve({ name: file.name, size: file.size, type: file.type, data: file.size < 1.5e6 ? fr.result : null });
      fr.readAsDataURL(file); return;
    }
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, maxW / img.width);
        const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve({ name: file.name, size: file.size, type: 'image/webp', data: c.toDataURL('image/webp', quality) });
      };
      img.onerror = () => resolve({ name: file.name, size: file.size, type: file.type, data: null });
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

// Mise en page ordinateur (≥ 1024 px) : certaines pages passent en deux colonnes.
export const isDesktop = () => window.matchMedia('(min-width:1024px)').matches;
