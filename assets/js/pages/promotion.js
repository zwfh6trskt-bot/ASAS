// Service 4 — Promotion immobilière (§11) : découverte multi-promoteurs, filtres géographiques, comparaison, fiches.
import { $, esc, on, isDesktop } from '../core/dom.js';
import { L, tx } from '../core/i18n.js';
import { go } from '../core/router.js';
import { state } from '../core/state.js';
import { da, centimes, daPerM2, m2, num, date, NA, ON_REQUEST } from '../core/format.js';
import * as api from '../data/api.js';
import { WILAYAS, ZONES, wilayaName, zoneName, zone, nearby, km } from '../data/geo.js';
import { icon } from '../ui/icons.js';
import { building, plan } from '../ui/art.js';
import { pageHead, promoCard, promoStats, PROMO_STATUS, demoTag, favBtn, avatar, kv, empty, pic, place } from '../ui/components.js';
import { sheet, toast, requireAuth, showErrors } from '../ui/shell.js';

export const meta = (r) => ({ title: r.name === 'promo' ? api.getPromotion(r.param)?.name : L('Promotion immobilière', 'Property developments', 'الترقية العقارية') });
const P = state.promo;
const TYPES = ['F2', 'F3', 'F4', 'F5'];

export async function render(view, r) {
  if (r.name === 'promo') return detail(view, r.param);
  list(view);
}

function matches(p) {
  const f = P.filters; const s = promoStats(p);
  const q = P.q.trim().toLowerCase();
  if (q) { const hay = [p.name, api.nameOf(p.bizId), zoneName(p.zone), wilayaName(p.wilaya), zone(p.zone)?.fr, ...p.units.map((u) => u.type)].join(' ').toLowerCase(); if (!q.split(/\s+/).every((t) => hay.includes(t))) return false; }
  if (f.wilaya && p.wilaya !== f.wilaya && !(f.zone && f.nearby)) return false;
  if (f.zone) { if (p.zone !== f.zone) { if (!f.nearby) return false; const a = zone(f.zone), b = zone(p.zone); if (!a || !b || km(a, b) > f.radius) return false; } }
  if (f.types.length && !p.units.some((u) => f.types.includes(u.type))) return false;
  if (f.budgetMax && !p.units.some((u) => u.price != null && u.price <= +f.budgetMax)) return false;
  if (f.surfaceMin && !p.units.some((u) => u.surface >= +f.surfaceMin)) return false;
  if (f.status.length && !f.status.includes(p.status)) return false;
  if (f.availableOnly && s.avail <= 0) return false;
  return true;
}
const activeChips = () => { const f = P.filters; const c = [];
  if (f.wilaya) c.push(['wilaya', wilayaName(f.wilaya)]);
  if (f.zone) c.push(['zone', `${zoneName(f.zone)}${f.nearby ? ` + ${f.radius} km` : ` · ${L('exact', 'exact', 'بالضبط')}`}`]);
  f.types.forEach((t) => c.push(['type:' + t, t]));
  if (f.budgetMax) c.push(['budgetMax', `≤ ${da(+f.budgetMax)}`]);
  if (f.surfaceMin) c.push(['surfaceMin', `≥ ${f.surfaceMin} m²`]);
  f.status.forEach((s) => c.push(['status:' + s, PROMO_STATUS[s]()]));
  if (f.availableOnly) c.push(['availableOnly', L('Disponibles', 'Available', 'متاح')]);
  return c; };

function list(view) {
  const all = api.listPromotions(); const res = all.filter(matches);
  const sort = P.sort || 'recent';
  const ref = P.filters.zone ? zone(P.filters.zone) : null;
  res.sort((a, b) => sort === 'price' ? (promoStats(a).min ?? 1e12) - (promoStats(b).min ?? 1e12) : sort === 'near' && ref ? km(ref, zone(a.zone)) - km(ref, zone(b.zone)) : b.updatedAt - a.updatedAt);
  const near = ref && P.filters.nearby ? nearby(ref.id, P.filters.radius) : [];
  const chips = activeChips();
  view.innerHTML = `<div class="page promo">
    ${pageHead(L('Promotion immobilière', 'Property developments', 'الترقية العقارية'), { back: 'accueil', sub: L('Découvrez et comparez les projets de plusieurs promoteurs, avec des informations vérifiées.', 'Discover and compare projects from several developers, with verified information.', 'اكتشف وقارن مشاريع عدة مرقّين بمعلومات موثقة.') })}
    <form class="searchbar glass" role="search" id="ps">${icon('search')}<label class="sr" for="pq">${L('Rechercher une promotion', 'Search a development', 'ابحث عن ترقية')}</label><input id="pq" type="search" value="${esc(P.q)}" placeholder="${L('Promotion, promoteur, lieu…', 'Development, developer, place…', 'ترقية، مرقّي، مكان…')}" autocomplete="off"></form>
    <div class="promo-tools"><button class="btn btn-soft btn-sm filt glass" data-filter>${icon('sliders')}${L('Filtrer', 'Filter', 'تصفية')}${chips.length ? ` · ${chips.length}` : ''}</button>
      <label class="sr" for="psort">${L('Trier', 'Sort', 'ترتيب')}</label><select class="select select-sm" id="psort"><option value="recent">${L('Plus récentes', 'Most recent', 'الأحدث')}</option><option value="price" ${sort === 'price' ? 'selected' : ''}>${L('Prix croissant', 'Lowest price', 'الأقل سعرًا')}</option>${ref ? `<option value="near" ${sort === 'near' ? 'selected' : ''}>${L('Les plus proches', 'Nearest', 'الأقرب')}</option>` : ''}</select>
      <button class="btn btn-ghost btn-sm" data-cmpmode aria-pressed="${!!P.cmpMode}">${icon('compare')}${L('Comparer', 'Compare', 'قارن')}</button></div>
    ${chips.length ? `<div class="chips mt8">${chips.map(([k, t]) => `<button class="chip on" data-rmf="${k}">${esc(t)} ${icon('close')}</button>`).join('')}<button class="chip" data-clearf>${L('Tout effacer', 'Clear all', 'مسح الكل')}</button></div>` : ''}
    ${near.length ? `<p class="t-small mt12">${icon('pin', 'icon-sm')} ${L('Zones proches incluses :', 'Nearby areas included:', 'المناطق القريبة المشمولة:')} ${near.map((z) => `${esc(getName(z))} (${num(z.d, 1)} km)`).join(' · ')}</p>` : ''}
    <div class="${isDesktop() ? 'x-cols' : ''}">${isDesktop() ? '<aside class="x-side card card-pad" id="pside"></aside>' : ''}<div>
    <p class="t-small mt12">${res.length} ${L('promotion(s)', 'development(s)', 'ترقية')} ${L('sur', 'of', 'من')} ${all.length}</p>
    ${res.length ? `<div class="promo-grid mt12">${res.map((p) => promoCard(p, { compare: P.cmpMode, checked: P.compare.includes(p.id), distance: ref && p.zone !== ref.id ? km(ref, zone(p.zone)) : null })).join('')}</div>`
      : empty('building', L('Aucune promotion ne correspond', 'No development matches', 'لا ترقية مطابقة'), L('Élargissez la zone ou retirez un filtre.', 'Widen the area or remove a filter.', 'وسّع المنطقة أو أزل فلترًا.'), `<button class="btn btn-ink mt8" data-clearf>${L('Effacer les filtres', 'Clear filters', 'مسح الفلاتر')}</button>`)}</div></div>
    <p class="t-small mt24">${L("ASAS complète les sites des promoteurs : sa valeur est la découverte multi-promoteurs, la recherche par zone et la comparaison structurée. Les données affichées sont celles communiquées par les promoteurs.", "ASAS complements developers' own sites: its value is multi-developer discovery, area search and structured comparison. Data shown is as provided by developers.", 'أساس يكمّل مواقع المرقّين: قيمته في الاكتشاف المتعدد والبحث حسب المنطقة والمقارنة المنظمة. البيانات المعروضة كما قدمها المرقّون.')}</p>
    ${P.cmpMode && P.compare.length ? `<div class="cmp-bar glass"><span>${P.compare.length} / 3 ${L('sélectionnée(s)', 'selected', 'مختارة')}</span><button class="btn btn-ink btn-sm" data-cmpgo ${P.compare.length < 2 ? 'disabled' : ''}>${L('Comparer', 'Compare', 'قارن')}</button></div>` : ''}</div>`;
  const re = () => list(view);
  $('#ps', view).onsubmit = (e) => { e.preventDefault(); P.q = $('#pq', view).value; re(); };
  $('#pq', view).addEventListener('search', () => { P.q = $('#pq', view).value; re(); });
  $('#psort', view).onchange = (e) => { P.sort = e.target.value; re(); };
  on(view, 'click', '[data-filter]', () => filters(re));
  if (isDesktop()) filters(re, $('#pside', view));
  on(view, 'click', '[data-cmpmode]', () => { P.cmpMode = !P.cmpMode; if (!P.cmpMode) P.compare = []; re(); });
  on(view, 'click', '[data-clearf]', () => { P.filters = { wilaya: '', zone: '', nearby: true, radius: 6, types: [], budgetMax: '', surfaceMin: '', status: [], availableOnly: false }; re(); });
  on(view, 'click', '[data-rmf]', (e, b) => { const [k, v] = b.dataset.rmf.split(':'); const f = P.filters; if (v) f[k === 'type' ? 'types' : k] = f[k === 'type' ? 'types' : k].filter((x) => x !== v); else if (k === 'availableOnly') f[k] = false; else { f[k] = ''; if (k === 'wilaya') f.zone = ''; } re(); });
  on(view, 'change', '[data-cmp]', (e, i) => { const id = i.dataset.cmp; if (i.checked) { if (P.compare.length >= 3) { i.checked = false; toast(L('3 promotions maximum', '3 developments maximum', '3 ترقيات كحد أقصى')); return; } P.compare.push(id); } else P.compare = P.compare.filter((x) => x !== id); re(); });
  on(view, 'click', '[data-cmpgo]', () => compare());
}
const getName = (z) => (document.documentElement.lang === 'ar' ? z.ar : z.fr);

function filters(done, hostEl = null) {
  const f = structuredClone(P.filters);
  const draw = () => `<form id="pf">
    <div class="field"><label for="f-w">${L('Wilaya', 'Wilaya', 'الولاية')}</label><select class="select" id="f-w" name="wilaya"><option value="">${L('Toutes', 'All', 'الكل')}</option>${WILAYAS.map((w) => `<option value="${w.code}" ${f.wilaya === w.code ? 'selected' : ''}>${w.code} · ${esc(wilayaName(w.code))}</option>`).join('')}</select></div>
    <div class="field"><label for="f-z">${L('Commune / quartier / zone', 'Municipality / district / area', 'البلدية / الحي / المنطقة')}</label><select class="select" id="f-z" name="zone"><option value="">${L('Toutes', 'All', 'الكل')}</option>${ZONES.filter((z) => !f.wilaya || z.wilaya === f.wilaya).map((z) => `<option value="${z.id}" ${f.zone === z.id ? 'selected' : ''}>${esc(getName(z))}${f.wilaya ? '' : ` · ${esc(wilayaName(z.wilaya))}`}</option>`).join('')}</select></div>
    <div class="seg glass mb16" role="radiogroup"><button type="button" role="radio" data-near="1" aria-selected="${f.nearby}">${L('Inclure les zones proches', 'Include nearby areas', 'تضمين المناطق القريبة')}</button><button type="button" role="radio" data-near="0" aria-selected="${!f.nearby}">${L('Commune exacte', 'Exact municipality', 'البلدية بالضبط')}</button></div>
    ${f.nearby ? `<div class="field"><span class="label">${L('Rayon', 'Radius', 'نصف القطر')}</span><div class="row wrap">${[3, 6, 10].map((r) => `<button type="button" class="chip" data-rad="${r}" aria-pressed="${f.radius === r}">${r} km</button>`).join('')}</div>${f.zone ? `<p class="t-small mt8">${nearby(f.zone, f.radius).map((z) => `${esc(getName(z))} · ${num(z.d, 1)} km`).join(' — ') || L('Aucune zone référencée dans ce rayon.', 'No listed area within this radius.', 'لا منطقة مسجلة في هذا النطاق.')}</p><p class="t-small">${L('Distances à vol d\'oiseau, approximatives.', 'Straight-line distances, approximate.', 'مسافات تقريبية في خط مستقيم.')}</p>` : ''}</div>` : ''}
    <div class="field"><span class="label">${L('Type de logement', 'Home type', 'نوع المسكن')}</span><div class="row wrap">${TYPES.map((t) => `<button type="button" class="chip" data-type="${t}" aria-pressed="${f.types.includes(t)}">${t}</button>`).join('')}</div></div>
    <div class="grid g2"><div class="field"><label for="f-b">${L('Budget max. (DA)', 'Max budget (DZD)', 'الميزانية القصوى (دج)')}</label><input class="input" id="f-b" name="budgetMax" inputmode="numeric" value="${esc(f.budgetMax)}"><span class="hint" id="f-bc">${f.budgetMax ? esc(centimes(+f.budgetMax)) : ''}</span></div>
      <div class="field"><label for="f-s">${L('Surface min. (m²)', 'Min surface (m²)', 'المساحة الدنيا (م²)')}</label><input class="input" id="f-s" name="surfaceMin" inputmode="numeric" value="${esc(f.surfaceMin)}"></div></div>
    <div class="field"><span class="label">${L('État du projet', 'Project status', 'حالة المشروع')}</span><div class="row wrap">${Object.keys(PROMO_STATUS).map((s) => `<button type="button" class="chip" data-st="${s}" aria-pressed="${f.status.includes(s)}">${PROMO_STATUS[s]()}</button>`).join('')}</div></div>
    <label class="row-switch"><span>${L('Uniquement avec logements disponibles', 'Only with available homes', 'فقط مع مساكن متاحة')}</span><span class="switch"><input type="checkbox" name="availableOnly" ${f.availableOnly ? 'checked' : ''}></span></label>
    <button class="btn btn-ink btn-block mt16">${L('Afficher les résultats', 'Show results', 'عرض النتائج')}</button></form>`;
  const mount = (el, close) => {
    const host = $('#pfh', el); const redraw = () => { host.innerHTML = draw(); };
    const sync = () => { const fm = $('#pf', el); f.budgetMax = fm.budgetMax.value.replace(/\D/g, ''); f.surfaceMin = fm.surfaceMin.value.replace(/\D/g, ''); f.availableOnly = fm.availableOnly.checked; };
    on(el, 'change', '#f-w', (e, s) => { sync(); f.wilaya = s.value; f.zone = ''; redraw(); });
    on(el, 'change', '#f-z', (e, s) => { sync(); f.zone = s.value; if (s.value) f.wilaya = zone(s.value).wilaya; redraw(); });
    on(el, 'click', '[data-near]', (e, b) => { sync(); f.nearby = b.dataset.near === '1'; redraw(); });
    on(el, 'click', '[data-rad]', (e, b) => { sync(); f.radius = +b.dataset.rad; redraw(); });
    on(el, 'click', '[data-type]', (e, b) => { const t = b.dataset.type; f.types = f.types.includes(t) ? f.types.filter((x) => x !== t) : [...f.types, t]; b.setAttribute('aria-pressed', f.types.includes(t)); });
    on(el, 'click', '[data-st]', (e, b) => { const t = b.dataset.st; f.status = f.status.includes(t) ? f.status.filter((x) => x !== t) : [...f.status, t]; b.setAttribute('aria-pressed', f.status.includes(t)); });
    on(el, 'input', '#f-b', (e, i) => { const v = +i.value.replace(/\D/g, ''); $('#f-bc', el).textContent = v ? centimes(v) : ''; });
    on(el, 'submit', '#pf', (e) => { e.preventDefault(); sync(); P.filters = f; if (f.zone && f.nearby) P.sort = 'near'; close(); done(); });
  };
  if (hostEl) { hostEl.innerHTML = `<h2 class="t-h mb16">${L('Filtrer', 'Filter', 'تصفية')}</h2><div id="pfh">${draw()}</div>`; mount(hostEl, () => {}); return; }
  sheet({ title: L('Filtrer', 'Filter', 'تصفية'), body: `<div id="pfh">${draw()}</div>`, onMount: mount });
}

function compare() {
  const items = P.compare.map((id) => api.getPromotion(id)).filter(Boolean);
  const v = (x) => (x == null || x === '' ? `<span class="muted">${NA()}</span>` : esc(x));
  const rows = [
    [L('Promoteur', 'Developer', 'المرقّي'), (p) => v(api.nameOf(p.bizId))],
    [L('Localisation', 'Location', 'الموقع'), (p) => v(place(p))],
    [L('État', 'Status', 'الحالة'), (p) => v(p.status ? PROMO_STATUS[p.status]() : null)],
    [L('Avancement', 'Progress', 'التقدم'), (p) => v(p.progress != null ? p.progress + ' %' : null)],
    [L('Livraison', 'Delivery', 'التسليم'), (p) => v(tx(p.delivery) || null)],
    [L('Types', 'Types', 'الأنواع'), (p) => v(promoStats(p).types.join(', '))],
    [L('Surfaces', 'Surfaces', 'المساحات'), (p) => v(`${Math.min(...p.units.map((u) => u.surface))} – ${Math.max(...p.units.map((u) => u.surface))} m²`)],
    [L('Prix', 'Price', 'السعر'), (p) => { const s = promoStats(p); return s.min != null ? `${esc(da(s.min))}${s.max !== s.min ? ` – ${esc(da(s.max))}` : ''}` : `<span class="muted">${ON_REQUEST()}</span>`; }],
    [L('Prix au m²', 'Price per m²', 'السعر للمتر²'), (p) => { const s = promoStats(p); return s.ppmMin != null ? esc(daPerM2(Math.round(s.ppmMin))) + (s.ppmMax !== s.ppmMin ? ` – ${esc(daPerM2(Math.round(s.ppmMax)))}` : '') : `<span class="muted">${NA()}</span>`; }],
    [L('Disponibles', 'Available', 'المتاح'), (p) => { const s = promoStats(p); return `${s.avail} / ${s.total}`; }],
    [L('Paiement', 'Payment', 'الدفع'), (p) => v(tx(p.payment) || null)],
  ];
  sheet({ title: L('Comparaison', 'Comparison', 'المقارنة'), wide: true, body: `<div class="tbl-wrap"><table class="tbl cmp-tbl"><thead><tr><th></th>${items.map((p) => `<th><a href="#promo-${esc(p.id)}">${esc(p.name)}</a></th>`).join('')}</tr></thead><tbody>${rows.map(([t, f]) => `<tr><th scope="row">${t}</th>${items.map((p) => `<td>${f(p)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
    onMount: (el, close) => el.querySelectorAll('a').forEach((a) => a.addEventListener('click', close)) });
}

function detail(view, id) {
  const p = api.getPromotion(id);
  if (!p) { view.innerHTML = `<div class="page">${pageHead('', { back: 'promotion' })}${empty('building', L('Promotion indisponible', 'Development unavailable', 'الترقية غير متاحة'), '')}</div>`; return; }
  const b = api.getBusiness(p.bizId); const s = promoStats(p); const near = nearby(p.zone, 6);
  const priceRange = s.min != null ? `${da(s.min)}${s.max !== s.min ? ` – ${da(s.max)}` : ''}` : null;
  const ppm = s.ppmMin != null ? `${daPerM2(Math.round(s.ppmMin))}${Math.round(s.ppmMax) !== Math.round(s.ppmMin) ? ` – ${daPerM2(Math.round(s.ppmMax))}` : ''}` : null;
  view.innerHTML = `<div class="page promo-detail">
    ${pageHead('', { back: 'promotion', actions: favBtn('promotion', p.id) })}
    <div class="gal" id="gal">
      <figure class="gal-i">${building(p.seed)}<figcaption>${L('Extérieur · Illustration, ne représente pas fidèlement le bâtiment', 'Exterior · Illustration, not an exact depiction', 'الخارج · رسم توضيحي لا يمثل المبنى بدقة')}</figcaption></figure>
      <figure class="gal-i">${pic('style-modern')}<figcaption>${L('Intérieur · Visualisation d\'ambiance', 'Interior · Mood visualisation', 'الداخل · تصور للأجواء')}</figcaption></figure>
      <figure class="gal-i">${building(p.seed + 101)}<figcaption>${L('Parties communes · Illustration', 'Common areas · Illustration', 'الأجزاء المشتركة · رسم توضيحي')}</figcaption></figure></div>
    <div class="gal-nav"><button class="iconbtn glass" data-g="-1" aria-label="${L('Précédent', 'Previous', 'السابق')}">${icon('chevL', 'flip')}</button><button class="iconbtn glass" data-g="1" aria-label="${L('Suivant', 'Next', 'التالي')}">${icon('chevR', 'flip')}</button></div>
    <div class="pd-layout">
      <div class="pd-main">
        <header><div class="row wrap">${demoTag(p)}${p.status ? `<span class="tag">${PROMO_STATUS[p.status]()}</span>` : ''}</div><h1 class="t-display mt8">${esc(p.name)}</h1>
          <p class="t-body mt8">${icon('pin', 'icon-sm')} ${esc(zoneName(p.zone))}, ${esc(wilayaName(p.wilaya))}</p>
          ${b ? `<a class="store-chip mt16" href="#pro-${esc(b.id)}">${avatar(b.name, null, 40)}<span><b>${esc(b.name)}</b><span>${L('Promoteur', 'Developer', 'المرقّي')}</span></span>${icon('chevR', 'chev flip')}</a>` : ''}</header>
        ${p.status === 'construction' && p.progress != null ? `<section class="pro-sec"><h2>${L('Avancement communiqué', 'Reported progress', 'التقدم المعلن')}</h2><div class="row"><div class="bar" style="flex:1;height:8px"><i style="width:${p.progress}%"></i></div><b class="t-num">${p.progress} %</b></div></section>` : ''}
        <section class="pro-sec"><h2>${L('Logements', 'Homes', 'المساكن')}</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>${L('Type', 'Type', 'النوع')}</th><th class="num">${L('Surface', 'Surface', 'المساحة')}</th><th class="num">${L('Prix', 'Price', 'السعر')}</th><th class="num">${L('Prix/m²', 'Price/m²', 'السعر/م²')}</th><th class="num">${L('Disponibles', 'Available', 'المتاح')}</th></tr></thead>
          <tbody>${p.units.map((u) => `<tr><td><b>${esc(u.type)}</b></td><td class="num">${esc(m2(u.surface))}</td><td class="num">${u.price != null ? `${esc(da(u.price))}<br><span class="t-small">${esc(centimes(u.price))}</span>` : `<span class="muted">${ON_REQUEST()}</span>`}</td><td class="num">${u.price != null ? esc(daPerM2(Math.round(u.price / u.surface))) : '—'}</td><td class="num">${Math.max(0, u.total - u.sold - u.reserved)}</td></tr>`).join('')}</tbody></table></div></section>
        <section class="pro-sec"><h2>${L('Inventaire', 'Inventory', 'المخزون')}</h2>
          ${p.units.map((u) => { const av = Math.max(0, u.total - u.sold - u.reserved); return `<div class="inv"><div class="row between"><b>${esc(u.type)}</b><span class="t-small">${u.total} ${L('au total', 'total', 'المجموع')}</span></div><div class="stack-bar mt8"><i style="width:${u.sold / u.total * 100}%;background:var(--ink)"></i><i style="width:${u.reserved / u.total * 100}%;background:var(--gold)"></i><i style="width:${av / u.total * 100}%;background:var(--stone)"></i></div><div class="row wrap t-small mt8 inv-leg"><span><i style="background:var(--ink)"></i>${u.sold} ${L('vendus', 'sold', 'مباع')}</span><span><i style="background:var(--gold)"></i>${u.reserved} ${L('réservés', 'reserved', 'محجوز')}</span><span><i style="background:var(--stone)"></i>${av} ${L('disponibles', 'available', 'متاح')}</span></div></div>`; }).join('')}</section>
        <section class="pro-sec"><h2>${L('Plans des appartements', 'Apartment plans', 'مخططات الشقق')}</h2><div class="hscroll plans">${[...new Set(p.units.map((u) => u.type))].map((t) => `<figure class="plan-card">${plan(t)}<figcaption><b>${t}</b> · ${L('Plan indicatif — illustration', 'Indicative plan — illustration', 'مخطط إرشادي — رسم توضيحي')}</figcaption></figure>`).join('')}</div>
          ${p.documents.length ? `<div class="list mt12">${p.documents.map((d) => `<div class="li"><span class="ic">${icon('download')}</span><span class="tx"><b>${esc(tx(d.name))}</b><span>${L('Document fourni par le promoteur', 'Document provided by the developer', 'وثيقة مقدمة من المرقّي')}</span></span></div>`).join('')}</div>` : `<p class="t-small mt12">${L('Aucun document téléchargeable fourni.', 'No downloadable document provided.', 'لم تُقدّم وثائق للتحميل.')}</p>`}</section>
        ${near.length ? `<section class="pro-sec"><h2>${L('Zones proches', 'Nearby areas', 'مناطق قريبة')}</h2><div class="row wrap">${near.slice(0, 8).map((z) => `<span class="chip">${esc(getName(z))} · ${num(z.d, 1)} km</span>`).join('')}</div><p class="t-small mt8">${L('Distances approximatives à vol d\'oiseau.', 'Approximate straight-line distances.', 'مسافات تقريبية في خط مستقيم.')}</p></section>` : ''}
      </div>
      <aside class="pd-side"><div class="card card-pad sticky">
        <div class="pd-price"><b>${priceRange ? esc(priceRange) : ON_REQUEST()}</b></div>${s.min != null ? `<p class="t-small">${L('À partir de', 'From', 'ابتداءً من')} ${esc(centimes(s.min))}</p>` : ''}
        ${kv([[L('Prix au m²', 'Price per m²', 'السعر للمتر²'), ppm], [L('Étages', 'Floors', 'الطوابق'), p.floors], [L('Livraison', 'Delivery', 'التسليم'), tx(p.delivery) || null], [L('Paiement', 'Payment', 'الدفع'), tx(p.payment) || null], [L('Disponibles', 'Available', 'المتاح'), `${s.avail} / ${s.total}`]])}
        <h3 class="t-small mt16" style="font-weight:600">${L('Équipements annoncés', 'Announced amenities', 'التجهيزات المعلنة')}</h3><div class="row wrap mt8">${p.amenities.length ? p.amenities.map((a) => `<span class="tag">${esc(tx(a))}</span>`).join('') : `<span class="muted t-small">${NA()}</span>`}</div>
        <button class="btn btn-ink btn-block mt16" data-lead>${icon('mail')}${L('Demander des informations', 'Request information', 'طلب معلومات')}</button>
        <p class="t-small mt12">${L('Données communiquées par le promoteur · mises à jour le', 'Data provided by the developer · updated', 'بيانات مقدمة من المرقّي · حُدّثت في')} ${date(p.updatedAt)}.</p></div></aside></div></div>`;
  const gal = $('#gal', view);
  on(view, 'click', '[data-g]', (e, btn) => { const dir = document.documentElement.dir === 'rtl' ? -1 : 1; gal.scrollBy({ left: +btn.dataset.g * gal.clientWidth * dir, behavior: 'smooth' }); });
  gal.tabIndex = 0; gal.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') gal.scrollBy({ left: gal.clientWidth, behavior: 'smooth' }); if (e.key === 'ArrowLeft') gal.scrollBy({ left: -gal.clientWidth, behavior: 'smooth' }); });
  $('[data-lead]', view).onclick = () => lead(p);
}

function lead(p) {
  if (!requireAuth(L('Connectez-vous pour contacter le promoteur.', 'Sign in to contact the developer.', 'سجّل الدخول للتواصل مع المرقّي.'))) return;
  const me = api.currentUser();
  sheet({ title: p.name, body: `<form id="lf" novalidate>
    <div class="field"><label for="l-type">${L('Type recherché', 'Type wanted', 'النوع المطلوب')}</label><select class="select" id="l-type" name="type"><option value="">${L('Indifférent', 'Any', 'لا يهم')}</option>${[...new Set(p.units.map((u) => u.type))].map((t) => `<option>${t}</option>`).join('')}</select></div>
    <div class="field"><label for="l-phone">${L('Téléphone', 'Phone', 'الهاتف')}</label><input class="input" id="l-phone" name="phone" type="tel" value="${esc(me.phone || '')}"></div>
    <div class="field"><label for="l-msg">${L('Message', 'Message', 'الرسالة')}</label><textarea class="textarea" id="l-msg" name="message">${L('Bonjour, je souhaite recevoir plus d\'informations sur cette promotion.', 'Hello, I would like more information about this development.', 'مرحبًا، أرغب في معلومات أكثر عن هذه الترقية.')}</textarea></div>
    <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    <button class="btn btn-ink btn-block">${L('Envoyer au promoteur', 'Send to developer', 'إرسال إلى المرقّي')}</button></form>`,
    onMount: (el, close) => { const f = $('#lf', el); f.onsubmit = async (e) => { e.preventDefault(); try { const c = await api.contactPromoter(p.id, { message: f.message.value, phone: f.phone.value, type: f.type.value, honeypot: f.website.value }); close(); toast(L('Demande envoyée au promoteur', 'Request sent to the developer', 'تم إرسال الطلب إلى المرقّي')); go('conv-' + c.id); } catch (er) { showErrors(f, er.fields || { message: er.message }); } }; } });
}
