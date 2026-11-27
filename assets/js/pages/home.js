// Page d'accueil — structure exacte de la maquette approuvée (§4).
import { esc, on } from '../core/dom.js';
import { L, tx } from '../core/i18n.js';
import { go } from '../core/router.js';
import { state } from '../core/state.js';
import { SERVICES } from '../data/content.js';
import { icon } from '../ui/icons.js';
import { pic, pageHead } from '../ui/components.js';
import { sheet } from '../ui/shell.js';

export const meta = (r) => ({ title: r.raw === 'services' ? L('Services', 'Services', 'الخدمات') : '' });

const wave = `<svg class="svc-wave" viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 22C70 6 120 4 190 16s150 22 210 4V40H0z"/></svg>`;
export const serviceCard = (s) => `<a class="svc-card" href="#${s.id}">
  <span class="svc-img">${pic(s.img, '', true)}${wave}<span class="svc-badge">${icon(s.icon)}</span></span>
  <span class="svc-tx"><b>${esc(tx(s.title)).replace('\n', '<br>')}</b><span>${esc(tx(s.sub))}</span></span>
  <span class="arrow svc-go">${icon('arrowR')}</span></a>`;

export function searchBar(id = 'q', value = '') {
  return `<form class="searchbar glass" role="search" data-search>
    ${icon('search')}<label class="sr" for="${id}">${L('Rechercher', 'Search', 'بحث')}</label>
    <input id="${id}" name="q" type="search" enterkeyhint="search" autocomplete="off" value="${esc(value)}" placeholder="${L('Rechercher un service, un bien...', 'Search a service, a property...', 'ابحث عن خدمة، عقار...')}">
    <button type="button" class="iconbtn glass" data-filters aria-label="${L('Filtres', 'Filters', 'الفلاتر')}">${icon('sliders')}</button></form>`;
}

function quickFilters() {
  const opts = [
    ['products', 'grid', L('Produits & matériaux', 'Products & materials', 'منتجات ومواد')],
    ['pros', 'users', L('Professionnels & artisans', 'Professionals & craftsmen', 'مهنيون وحرفيون')],
    ['stores', 'store', L('Magasins', 'Stores', 'متاجر')],
    ['posts', 'image', L('Publications & réalisations', 'Posts & projects', 'منشورات وإنجازات')],
    ['promotion', 'building', L('Promotions immobilières', 'Property developments', 'ترقيات عقارية')],
  ];
  sheet({ title: L('Que cherchez-vous ?', 'What are you looking for?', 'عمّ تبحث؟'), body: `<div class="list">${opts.map(([k, ic, t]) => `<button class="li" data-qf="${k}"><span class="ic">${icon(ic)}</span><span class="tx"><b>${t}</b></span>${icon('chevR', 'chev flip')}</button>`).join('')}</div>`,
    onMount: (el, close) => on(el, 'click', '[data-qf]', (e, b) => { close(); const k = b.dataset.qf; if (k === 'promotion') return go('promotion'); state.explore.tab = k; go('explorer'); }) });
}

export function wireSearch(root) {
  on(root, 'submit', '[data-search]', (e, f) => { e.preventDefault(); state.explore.q = f.q.value.trim(); state.explore.tab = 'tout'; go('explorer'); });
  on(root, 'click', '[data-filters]', () => quickFilters());
}

export async function render(view, r) {
  if (r.raw === 'services') {
    view.innerHTML = `<div class="page">${pageHead(L('Nos services', 'Our services', 'خدماتنا'), { back: 'accueil', sub: L('Quatre histoires, une plateforme. Choisissez la vôtre.', 'Four stories, one platform. Choose yours.', 'أربع حكايات، منصة واحدة. اختر حكايتك.') })}
      <div class="story-list">${SERVICES.map((s, i) => `<a class="story-row" href="#${s.id}"><span class="story-img">${pic(s.img)}</span><span class="story-tx"><span class="kicker">${L('Histoire', 'Story', 'حكاية')} ${i + 1}</span><b>${esc(tx(s.title)).replace('\n', ' ')}</b><span class="t-body">${esc(tx(s.story))}</span></span><span class="arrow">${icon('arrowR')}</span></a>`).join('')}</div></div>`;
    return;
  }
  view.innerHTML = `<div class="page home">
    <section class="hero" aria-label="ASAS">
      <span class="hero-orb" aria-hidden="true"></span>
      <span class="hero-img">${pic('hero', L('Maison contemporaine', 'Contemporary house', 'منزل معاصر'), true)}</span>
      <div class="hero-tx"><h1 class="hero-title">${L('Construire vos projets,', 'Build your projects,', 'ابنِ مشاريعك')}<br><b>${L('en toute confiance.', 'with complete confidence.', 'بكل ثقة.')}</b></h1><span class="hero-rule" aria-hidden="true"></span></div>
    </section>
    <div class="home-search">${searchBar()}</div>
    <section class="sec home-svc"><div class="sec-head"><h2>${L('Explorez nos services', 'Explore our services', 'اكتشف خدماتنا')}</h2><a class="link" href="#services">${L('Voir tout', 'See all', 'عرض الكل')} ${icon('chevR', 'flip')}</a></div>
      <div class="svc-grid">${SERVICES.map(serviceCard).join('')}</div></section></div>`;
  wireSearch(view);
}
