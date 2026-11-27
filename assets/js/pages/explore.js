// Explorer — recherche universelle, onglets et filtres contextuels (§6).
import { $, esc, on, debounce, isDesktop } from '../core/dom.js';
import { L, tx } from '../core/i18n.js';
import { state } from '../core/state.js';
import { go } from '../core/router.js';
import * as api from '../data/api.js';
import { WILAYAS, wilayaName } from '../data/geo.js';
import { ACTIVITIES, PRODUCT_CATS, SERVICES } from '../data/content.js';
import { icon } from '../ui/icons.js';
import { productCard, proCard, postTile, promoCard, empty } from '../ui/components.js';
import { sheet } from '../ui/shell.js';

export const meta = { title: L('Explorer', 'Explore', 'استكشف') };

const TABS = () => [['tout', L('Tout', 'All', 'الكل')], ['products', L('Produits', 'Products', 'المنتجات')], ['stores', L('Magasins', 'Stores', 'المتاجر')], ['posts', L('Publications', 'Posts', 'المنشورات')], ['pros', L('Professionnels', 'Professionals', 'المهنيون')]];
const S = state.explore;

const wSelect = (name, val) => `<select class="select" name="${name}" id="f-${name}"><option value="">${L('Toutes les wilayas', 'All wilayas', 'كل الولايات')}</option>${WILAYAS.map((w) => `<option value="${w.code}" ${val === w.code ? 'selected' : ''}>${w.code} · ${esc(wilayaName(w.code))}</option>`).join('')}</select>`;

function filterCount() { return Object.values(S.filters).filter((v) => v && (!Array.isArray(v) || v.length)).length; }

function filterMarkup() {
  const f = S.filters; const t = S.tab;
  let body = '';
  if (t === 'products' || t === 'tout') body += `<div class="field"><span class="label">${L('Catégorie', 'Category', 'الفئة')}</span><div class="row wrap">${Object.entries(PRODUCT_CATS).map(([k, c]) => `<button type="button" class="chip" data-cat="${k}" aria-pressed="${f.cat === k}">${esc(tx(c.t))}</button>`).join('')}</div></div>
    <label class="row-switch"><span>${L('Prix confirmés par le vendeur uniquement', 'Seller-confirmed prices only', 'أسعار مؤكدة من البائع فقط')}</span><span class="switch"><input type="checkbox" name="confirmedOnly" ${f.confirmedOnly ? 'checked' : ''}></span></label>
    <label class="row-switch"><span>${L('Livraison incluse', 'Delivery included', 'التوصيل مشمول')}</span><span class="switch"><input type="checkbox" name="delivery" ${f.delivery ? 'checked' : ''}></span></label>`;
  if (t === 'pros' || t === 'tout') body += `<div class="field"><label for="f-activity">${L("Type d'activité", 'Activity type', 'نوع النشاط')}</label><select class="select" name="activity" id="f-activity"><option value="">${L('Toutes', 'All', 'الكل')}</option>${Object.entries(ACTIVITIES).filter(([k]) => k !== 'magasin').map(([k, v]) => `<option value="${k}" ${f.activity === k ? 'selected' : ''}>${esc(tx(v))}</option>`).join('')}</select></div>
    <div class="field"><label for="f-domain">${L('Service', 'Service', 'الخدمة')}</label><select class="select" name="domain" id="f-domain"><option value="">${L('Tous', 'All', 'الكل')}</option>${SERVICES.map((s) => `<option value="${s.id}" ${f.domain === s.id ? 'selected' : ''}>${esc(tx(s.title).replace('\n', ' '))}</option>`).join('')}</select></div>`;
  if (t === 'posts') body += `<div class="field"><span class="label">${L('Type', 'Type', 'النوع')}</span><div class="row wrap"><button type="button" class="chip" data-kind="realisation" aria-pressed="${f.kind === 'realisation'}">${L('Réalisations', 'Projects', 'إنجازات')}</button><button type="button" class="chip" data-kind="inspiration" aria-pressed="${f.kind === 'inspiration'}">${L('Inspirations', 'Inspirations', 'إلهام')}</button></div></div>`;
  body += `<div class="field"><label for="f-wilaya">${L('Wilaya', 'Wilaya', 'الولاية')}</label>${wSelect('wilaya', f.wilaya)}</div>`;
  return body;
}
// Formulaire de filtres : en feuille sur mobile, en colonne permanente (application immédiate) sur ordinateur.
function wireFilters(el, { live, done }) {
  const form = $('#ff', el); const tmp = { cat: S.filters.cat || '', kind: S.filters.kind || '' };
  const apply = () => { const d = new FormData(form);
    S.filters = { cat: tmp.cat, kind: tmp.kind, wilaya: d.get('wilaya') || '', activity: d.get('activity') || '', domain: d.get('domain') || '', confirmedOnly: d.get('confirmedOnly') === 'on', delivery: d.get('delivery') === 'on' }; };
  on(el, 'click', '[data-cat]', (e, b) => { tmp.cat = tmp.cat === b.dataset.cat ? '' : b.dataset.cat; el.querySelectorAll('[data-cat]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.cat === tmp.cat)); if (live) { apply(); done(); } });
  on(el, 'click', '[data-kind]', (e, b) => { tmp.kind = tmp.kind === b.dataset.kind ? '' : b.dataset.kind; el.querySelectorAll('[data-kind]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.kind === tmp.kind)); if (live) { apply(); done(); } });
  if (live) on(el, 'change', '#ff', () => { apply(); done(); });
  $('[data-reset]', el).onclick = () => { S.filters = {}; done(true); };
  form.onsubmit = (e) => { e.preventDefault(); apply(); done(true); };
}
function openFilters(refresh) {
  sheet({ title: L('Filtres', 'Filters', 'الفلاتر'), body: `<form id="ff">${filterMarkup()}<div class="row mt24"><button type="button" class="btn btn-line" data-reset>${L('Effacer', 'Clear', 'مسح')}</button><button class="btn btn-ink" style="flex:1">${L('Afficher les résultats', 'Show results', 'عرض النتائج')}</button></div></form>`,
    onMount: (el, close) => wireFilters(el, { live: false, done: () => { close(); refresh(); } }) });
}

/* ------------- Contenus ------------- */
function applyBiz(list) { const f = S.filters; return list.filter((b) => (!f.wilaya || b.wilaya === f.wilaya) && (!f.activity || b.activity === f.activity) && (!f.domain || b.domains?.includes(f.domain))); }
function applyProducts(list) { const f = S.filters; const st = (p) => api.getBusiness(p.storeId); return list.filter((p) => (!f.cat || p.cat === f.cat) && (!f.wilaya || st(p)?.wilaya === f.wilaya) && (!f.confirmedOnly || p.priceStatus === 'confirmed') && (!f.delivery || p.delivery === true)); }
function applyPosts(list) { const f = S.filters; return list.filter((p) => (!f.kind || p.kind === f.kind) && (!f.wilaya || api.getBusiness(p.bizId)?.wilaya === f.wilaya)); }

const head = (t, n, tab) => `<div class="sec-head"><h2>${t}${n != null ? ` <span class="muted t-small">${n}</span>` : ''}</h2>${tab ? `<button class="link" data-tab="${tab}">${L('Voir tout', 'See all', 'عرض الكل')} ${icon('chevR', 'flip')}</button>` : ''}</div>`;
const mosaic = (posts) => `<div class="mosaic">${posts.map((p, i) => postTile(p, { big: i % 7 === 0 })).join('')}</div>`;
const none = () => empty('search', L('Aucun résultat', 'No results', 'لا نتائج'), L('Essayez un autre mot : « plombier », « carrelage », « F3 Kouba »…', 'Try another word: “plumber”, “tiles”, “F3 Kouba”…', 'جرّب كلمة أخرى: «سبّاك»، «بلاط»، «F3 القبة»…'));

function results() {
  const q = S.q.trim(); const t = S.tab; const x = S.extra;
  const r = q ? api.search(q) : null;
  const products = applyProducts(r ? r.products : api.listProducts());
  const stores = applyBiz(r ? r.stores : api.listBusinesses({ activity: 'magasin' }));
  const pros = applyBiz(r ? r.pros.filter((b) => b.activity !== 'promoteur') : api.listBusinesses({ excludeShops: true }));
  const posts = applyPosts(r ? r.posts : api.listPosts());
  const promos = r ? r.promotions : api.listPromotions();
  const projects = posts.filter((p) => p.kind === 'realisation');

  if (t === 'products') return products.length ? `<div class="pgrid">${products.map(productCard).join('')}</div>` : none();
  if (t === 'stores') return stores.length ? `<div class="progrid">${stores.map(proCard).join('')}</div>` : none();
  if (t === 'pros') return pros.length ? `<div class="progrid">${pros.map(proCard).join('')}</div>` : none();
  if (t === 'posts') return posts.length ? mosaic(posts) : none();

  // Onglet « Tout »
  if (x === 'projects') return projects.length ? `${head(L('Projets & réalisations', 'Projects & completed work', 'مشاريع وإنجازات'), projects.length)}${mosaic(projects)}` : none();
  if (x === 'promotions') return promos.length ? `${head(L('Promotions immobilières', 'Property developments', 'ترقيات عقارية'), promos.length)}<div class="promo-grid">${promos.map((p) => promoCard(p)).join('')}</div>` : none();
  const shortcuts = r && (r.services.length || r.styles.length) ? `<div class="shortcuts">${r.services.map((s) => `<a class="shortcut" href="#${s.id}"><span class="ic">${icon(s.icon)}</span><span><b>${esc(tx(s.title).replace('\n', ' '))}</b><span>${esc(tx(s.sub))}</span></span>${icon('chevR', 'chev flip')}</a>`).join('')}${r.styles.slice(0, 3).map((s) => `<a class="shortcut" href="#style-${s.id}"><span class="ic">${icon('palette')}</span><span><b>${L('Style', 'Style', 'نمط')} ${esc(tx(s.name))}</b><span>${L('Galerie d\'inspiration', 'Inspiration gallery', 'معرض الإلهام')}</span></span>${icon('chevR', 'chev flip')}</a>`).join('')}</div>` : '';
  const blocks = [];
  if (!q) blocks.push(`<section class="sec">${head(L('Inspirations & réalisations', 'Inspiration & projects', 'إلهام وإنجازات'), null, 'posts')}${mosaic(posts.slice(0, 7))}</section>`);
  if (products.length) blocks.push(`<section class="sec">${head(L('Produits', 'Products', 'المنتجات'), q ? products.length : null, 'products')}<div class="pgrid">${products.slice(0, q ? 9 : 6).map(productCard).join('')}</div></section>`);
  if (pros.length) blocks.push(`<section class="sec">${head(L('Professionnels', 'Professionals', 'المهنيون'), q ? pros.length : null, 'pros')}<div class="progrid">${pros.slice(0, q ? 9 : 6).map(proCard).join('')}</div></section>`);
  if (stores.length) blocks.push(`<section class="sec">${head(L('Magasins', 'Stores', 'المتاجر'), q ? stores.length : null, 'stores')}<div class="progrid">${stores.slice(0, 3).map(proCard).join('')}</div></section>`);
  if (q && posts.length) blocks.push(`<section class="sec">${head(L('Publications', 'Posts', 'المنشورات'), posts.length, 'posts')}${mosaic(posts.slice(0, 7))}</section>`);
  if (promos.length) blocks.push(`<section class="sec">${head(L('Promotions immobilières', 'Property developments', 'ترقيات عقارية'), q ? promos.length : null)}<div class="hscroll">${promos.map((p) => promoCard(p)).join('')}</div><a class="link mt8" href="#promotion">${L('Toutes les promotions', 'All developments', 'كل الترقيات')} ${icon('chevR', 'flip')}</a></section>`);
  return shortcuts + (blocks.length ? blocks.join('') : none());
}

export async function render(view) {
  view.innerHTML = `<div class="page explore">
    <h1 class="t-title explore-title">${L('Explorer', 'Explore', 'استكشف')}</h1>
    <div class="explore-bar"><form class="searchbar glass" role="search" id="xs">${icon('search')}<label class="sr" for="xq">${L('Rechercher', 'Search', 'بحث')}</label>
      <input id="xq" name="q" type="search" enterkeyhint="search" autocomplete="off" value="${esc(S.q)}" placeholder="${L('Plombier, carrelage, applique murale, F3…', 'Plumber, tiles, wall light, F3…', 'سبّاك، بلاط، مصباح جداري، F3…')}">
      ${S.q ? `<button type="button" class="iconbtn" data-clear aria-label="${L('Effacer', 'Clear', 'مسح')}">${icon('close')}</button>` : ''}
      <button type="button" class="iconbtn glass" data-filter aria-label="${L('Filtres', 'Filters', 'الفلاتر')}">${icon('sliders')}${filterCount() ? `<span class="dot" style="background:var(--ink)"></span>` : ''}</button></form>
    <div class="tabs" role="tablist">${TABS().map(([k, t]) => `<button role="tab" data-tab="${k}" aria-selected="${S.tab === k}">${t}</button>`).join('')}</div></div>
    ${S.tab === 'tout' ? `<div class="chips mt12"><button class="chip" data-x="projects" aria-pressed="${S.extra === 'projects'}">${icon('crane')}${L('Projets', 'Projects', 'مشاريع')}</button><button class="chip" data-x="promotions" aria-pressed="${S.extra === 'promotions'}">${icon('building')}${L('Promotions', 'Developments', 'ترقيات')}</button></div>` : ''}
    ${isDesktop() ? `<div class="x-cols"><aside class="x-side card card-pad"><div class="row between mb16"><h2 class="t-h">${L('Filtres', 'Filters', 'الفلاتر')}</h2><button type="button" class="btn btn-ghost btn-sm" data-reset>${L('Effacer', 'Clear', 'مسح')}</button></div><form id="ff">${filterMarkup()}</form></aside><div id="xr" class="xr">${results()}</div></div>` : `<div id="xr" class="xr">${results()}</div>`}</div>`;
  const refresh = () => render(view);
  const input = $('#xq', view);
  const live = debounce(() => { S.q = input.value; $('#xr', view).innerHTML = results(); }, 220);
  input.addEventListener('input', live);
  $('#xs', view).onsubmit = (e) => { e.preventDefault(); S.q = input.value; input.blur(); refresh(); };
  on(view, 'click', '[data-tab]', (e, b) => { S.tab = b.dataset.tab; S.extra = null; refresh(); });
  on(view, 'click', '[data-x]', (e, b) => { S.extra = S.extra === b.dataset.x ? null : b.dataset.x; refresh(); });
  on(view, 'click', '[data-filter]', () => openFilters(refresh));
  if (isDesktop()) wireFilters(view, { live: true, done: (full) => (full ? refresh() : ($('#xr', view).innerHTML = results())) });
  on(view, 'click', '[data-clear]', () => { S.q = ''; refresh(); });
}
