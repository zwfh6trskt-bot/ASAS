// Composants de rendu réutilisés par toutes les pages.
import { esc } from '../core/dom.js';
import { L, tx } from '../core/i18n.js';
import { da, centimes, NA, ON_REQUEST, num } from '../core/format.js';
import { wilayaName, zoneName } from '../data/geo.js';
import { UNITS } from '../data/content.js';
import { icon } from './icons.js';
import { building, product as productArt, avatarSvg, userGlyph } from './art.js';
import * as api from '../data/api.js';

export const imgSrc = (key) => `assets/img/${key}.webp`;
export const pic = (key, alt = '', eager = false) => `<img src="${imgSrc(esc(key))}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
export function postMedia(p) { return p.upload?.data ? `<img src="${esc(p.upload.data)}" alt="${esc(tx(p.title))}" loading="lazy">` : pic(p.img || 'svc-construction', tx(p.title)); }

export function avatar(name, src, size = 48) {
  return `<span class="av" style="width:${size}px;height:${size}px">${src ? `<img src="${esc(src)}" alt="">` : name ? avatarSvg(name) : userGlyph()}</span>`;
}
export const demoTag = (o, overlay = false) => (o?.demo ? `<span class="tag tag-demo${overlay ? ' overlay-tag' : ''}">${L('Démo', 'Demo', 'تجريبي')}</span>` : '');
export const place = (o) => [zoneName(o.zone), wilayaName(o.wilaya)].filter(Boolean).join(', ');

export function pageHead(title, { sub = '', back = null, actions = '' } = {}) {
  return `<header class="phead">${back ? `<a class="iconbtn glass back" href="#${esc(back)}" data-back aria-label="${L('Retour', 'Back', 'رجوع')}">${icon('arrowL', 'flip')}</a>` : ''}
    <div class="phead-tx"><h1 class="t-title">${title}</h1>${sub ? `<p class="t-body">${sub}</p>` : ''}</div>${actions}</header>`;
}
export function empty(ic, title, text, action = '') {
  return `<div class="empty"><div class="em-ic">${icon(ic)}</div><h3>${title}</h3>${text ? `<p>${text}</p>` : ''}${action}</div>`;
}

/* Prix : réel communiqué, indicatif, ou « Prix sur demande » — jamais inventé (§6.3, §18) */
export function priceLine(p) {
  if (p.price == null) return { main: ON_REQUEST(), req: true };
  return { main: da(p.price), unit: tx(UNITS[p.unit]), cts: centimes(p.price), status: p.priceStatus };
}
export const priceStatusTag = (p) => (p.price == null ? '' : p.priceStatus === 'confirmed'
  ? `<span class="tag tag-ok">${icon('check')}${L('Prix confirmé par le vendeur', 'Price confirmed by seller', 'سعر مؤكد من البائع')}</span>`
  : `<span class="tag tag-warn">${L('Prix indicatif', 'Indicative price', 'سعر تقديري')}</span>`);

export function productCard(p) {
  const st = api.getBusiness(p.storeId); const pr = priceLine(p);
  return `<a class="prod" href="#produit-${esc(p.id)}">
    <span class="price ${pr.req ? 'req' : ''}">${esc(pr.main)}${pr.unit ? ` <small>/ ${esc(pr.unit)}</small>` : ''}</span>
    <span class="ratio">${p.upload?.data ? `<img src="${esc(p.upload.data)}" alt="">` : productArt(p.art, p.cat === 'gros' ? 'stone' : 'warm')}</span>
    <span class="name">${esc(tx(p.name))}</span><span class="store">${esc(st?.name || '')}</span></a>`;
}

export function proCard(b) {
  return `<a class="pro" href="#pro-${esc(b.id)}">${avatar(b.name, b.logo, 64)}<b>${esc(b.name)}</b><span>${esc(api.activityLabel(b))}</span><span class="muted">${esc(wilayaName(b.wilaya))}</span></a>`;
}

export function postTile(p, { big = false } = {}) {
  const b = api.getBusiness(p.bizId);
  return `<a class="post-tile${big ? ' big' : ''}" href="#publication-${esc(p.id)}">${postMedia(p)}
    <span class="pt-cap"><b>${esc(tx(p.title))}</b><span>${esc(b?.name || '')}</span></span>${p.kind === 'inspiration' ? `<span class="pt-kind">${icon('sparkle')}</span>` : ''}</a>`;
}

export const PROMO_STATUS = { plan: () => L('Sur plan', 'Off-plan', 'على التصاميم'), construction: () => L('En construction', 'Under construction', 'قيد الإنجاز'), delivered: () => L('Livré', 'Delivered', 'مسلّم') };
export function promoStats(p) {
  const prices = p.units.map((u) => u.price).filter((x) => x != null);
  const ppm = p.units.filter((u) => u.price != null && u.surface).map((u) => u.price / u.surface);
  const avail = p.units.reduce((s, u) => s + Math.max(0, u.total - u.sold - u.reserved), 0);
  return { min: prices.length ? Math.min(...prices) : null, max: prices.length ? Math.max(...prices) : null, ppmMin: ppm.length ? Math.min(...ppm) : null, ppmMax: ppm.length ? Math.max(...ppm) : null, avail, total: p.units.reduce((s, u) => s + u.total, 0), types: [...new Set(p.units.map((u) => u.type))] };
}
export function promoCard(p, { compare = false, checked = false, distance = null } = {}) {
  const s = promoStats(p); const b = api.getBusiness(p.bizId);
  return `<article class="promo-card">
    <a href="#promo-${esc(p.id)}" class="ratio promo-img">${building(p.seed)}<span class="illus-note">${L('Illustration', 'Illustration', 'رسم توضيحي')}</span>${demoTag(p, true)}
      ${p.status ? `<span class="pstatus">${PROMO_STATUS[p.status]()}${p.status === 'construction' && p.progress != null ? ` · ${p.progress}%` : ''}</span>` : ''}</a>
    <div class="promo-body"><a href="#promo-${esc(p.id)}"><h3>${esc(p.name)}</h3></a>
      <p class="t-small">${esc(b?.name || '')} · ${icon('pin', 'icon-sm')} ${esc(place(p))}${distance != null ? ` · ${num(distance, 1)} km` : ''}</p>
      <div class="row wrap mt8">${s.types.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>
      <div class="promo-price">${s.min != null ? `<b>${L('À partir de', 'From', 'ابتداءً من')} ${esc(da(s.min))}</b><span>${esc(centimes(s.min))}</span>` : `<b class="muted">${ON_REQUEST()}</b>`}</div>
      <div class="row between mt8"><span class="t-small">${s.avail} ${L('disponibles', 'available', 'متاح')} / ${s.total}</span>
      ${compare ? `<label class="cmp"><input type="checkbox" data-cmp="${esc(p.id)}" ${checked ? 'checked' : ''}><span>${L('Comparer', 'Compare', 'قارن')}</span></label>` : ''}</div></div></article>`;
}

export function favBtn(type, id, { cls = 'iconbtn glass', label = true } = {}) {
  const on = api.isFav(type, id);
  return `<button class="${cls} fav-btn ${on ? 'on' : ''}" data-fav="${esc(type)}:${esc(id)}" aria-pressed="${on}" aria-label="${on ? L('Retirer des favoris', 'Remove from saved', 'إزالة من المفضلة') : L('Enregistrer', 'Save', 'حفظ')}">${icon(on ? 'heartFill' : 'heart')}${label && cls.split(/\s+/).includes('btn') ? `<span>${on ? L('Enregistré', 'Saved', 'محفوظ') : L('Enregistrer', 'Save', 'حفظ')}</span>` : ''}</button>`;
}

export const naValue = (v) => (v == null || v === '' ? `<dd class="na">${NA()}</dd>` : `<dd>${v}</dd>`);
export const kv = (rows) => `<dl class="kv">${rows.map(([k, v, raw]) => `<dt>${k}</dt>${raw ? v : naValue(v == null ? null : esc(v))}`).join('')}</dl>`;
