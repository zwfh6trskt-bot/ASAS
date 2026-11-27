// Langues : arabe (RTL réel), français, anglais.
import { ls, bus } from './dom.js';

export const LANGS = [
  { code: 'ar', label: 'العربية', dir: 'rtl' },
  { code: 'fr', label: 'Français', dir: 'ltr' },
  { code: 'en', label: 'English', dir: 'ltr' },
];
let lang = ls.get('asas.lang') || 'fr';

export const getLang = () => lang;
export const hasChosenLang = () => !!ls.get('asas.lang');
export const isRTL = () => lang === 'ar';

export function setLang(code, persist = true) {
  if (!LANGS.find((l) => l.code === code)) return;
  lang = code;
  if (persist) ls.set('asas.lang', code);
  const d = document.documentElement;
  d.lang = code; d.dir = code === 'ar' ? 'rtl' : 'ltr';
  bus.emit('lang', code);
}

// L(fr, en, ar) : chaîne localisée écrite à côté de son usage (aucune clé manquante possible).
export const L = (fr, en, ar) => (lang === 'ar' ? ar ?? fr : lang === 'en' ? en ?? fr : fr);
// tx({fr,en,ar}) : contenu localisé stocké en données.
export const tx = (o) => (o == null ? '' : typeof o === 'string' ? o : o[lang] ?? o.fr ?? o.en ?? '');
