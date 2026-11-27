// Montants en dinars algériens et en centimes (1 DA = 100 centimes).
// 3 500 000 DA = 350 millions de centimes ; 350 000 DA/m² = 35 millions de centimes/m².
import { getLang, L } from './i18n.js';

const loc = () => (getLang() === 'ar' ? 'ar-DZ-u-nu-latn' : getLang() === 'en' ? 'en-GB' : 'fr-FR');
export const num = (n, d = 0) => (n == null || isNaN(n) ? '' : new Intl.NumberFormat(loc(), { maximumFractionDigits: d }).format(n));

export function da(n) { return n == null ? null : `${num(n)} ${L('DA', 'DZD', 'دج')}`; }

// Lecture en centimes, telle qu'on la dit en Algérie.
export function centimes(n) {
  if (n == null) return null;
  const c = n * 100;
  if (c >= 1e9) { const v = c / 1e9; return L(`${num(v, 2)} milliard${v >= 2 ? 's' : ''} de centimes`, `${num(v, 2)} billion centimes`, `${num(v, 2)} مليار سنتيم`); }
  if (c >= 1e6) { const v = c / 1e6; return L(`${num(v, 1)} million${v >= 2 ? 's' : ''} de centimes`, `${num(v, 1)} million centimes`, `${num(v, 1)} مليون سنتيم`); }
  return L(`${num(c)} centimes`, `${num(c)} centimes`, `${num(c)} سنتيم`);
}
export const daPerM2 = (n) => (n == null ? null : `${num(n)} ${L('DA/m²', 'DZD/m²', 'دج/م²')}`);
export const m2 = (n) => (n == null ? null : `${num(n, 1)} ${L('m²', 'm²', 'م²')}`);

export const NA = () => L('Information non communiquée', 'Information not provided', 'معلومة غير مُبلَّغ عنها');
export const ON_REQUEST = () => L('Prix sur demande', 'Price on request', 'السعر عند الطلب');

export function date(ts, opts = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!ts) return '';
  return new Intl.DateTimeFormat(loc(), opts).format(new Date(ts));
}
export function ago(ts) {
  const s = Math.round((Date.now() - ts) / 1000);
  const rtf = new Intl.RelativeTimeFormat(loc(), { numeric: 'auto', style: 'short' });
  if (s < 60) return L("à l'instant", 'just now', 'الآن');
  if (s < 3600) return rtf.format(-Math.round(s / 60), 'minute');
  if (s < 86400) return rtf.format(-Math.round(s / 3600), 'hour');
  if (s < 86400 * 7) return rtf.format(-Math.round(s / 86400), 'day');
  return date(ts);
}
export const time = (ts) => new Intl.DateTimeFormat(loc(), { hour: '2-digit', minute: '2-digit' }).format(new Date(ts));
