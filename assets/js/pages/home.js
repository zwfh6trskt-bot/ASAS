// Page d'accueil — structure exacte de la maquette approuvée (§4).
import { esc, on } from '../core/dom.js';
import { L, tx } from '../core/i18n.js';
import { go } from '../core/router.js';
import { state } from '../core/state.js';
import { SERVICES } from '../data/content.js';
import { icon } from '../ui/icons.js';
import { pic, pageHead } from '../ui/components.js';
import { sheet, openProjects } from '../ui/shell.js';

export const meta = (r) => (r.raw === 'services' ? { title: L('Services', 'Services', 'الخدمات') } : { title: '', topbar: 'home' });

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
  on(view, 'click', '[data-projects]', () => openProjects());
  if (r.raw === 'services') {
    view.innerHTML = `<div class="page">${pageHead(L('Nos services', 'Our services', 'خدماتنا'), { back: 'accueil', sub: L('Quatre histoires, une plateforme. Choisissez la vôtre.', 'Four stories, one platform. Choose yours.', 'أربع حكايات، منصة واحدة. اختر حكايتك.') })}
      <div class="story-list">${SERVICES.map((s, i) => `<a class="story-row" href="#${s.id}"><span class="story-img">${pic(s.img)}</span><span class="story-tx"><span class="kicker">${L('Histoire', 'Story', 'حكاية')} ${i + 1}</span><b>${esc(tx(s.title)).replace('\n', ' ')}</b><span class="t-body">${esc(tx(s.story))}</span></span><span class="arrow">${icon('arrowR')}</span></a>`).join('')}</div></div>`;
    return;
  }
  view.innerHTML = homeView();
  on(view, 'click', '[data-scroll]', (e, b) => { e.preventDefault(); scrollToId(b.dataset.scroll); });
}

/* ---------------- Accueil ---------------- */
// Image responsive : <nom>-<suffixe>.webp (petite) + <nom>.webp (grande).
const shot = (name, alt, { sm = 'sm', smW = 640, w = 1280, h = 720, sizes, eager = false }) =>
  `<img src="assets/img/${name}.webp" srcset="assets/img/${name}-${sm}.webp ${smW}w, assets/img/${name}.webp ${w}w" sizes="${sizes}" width="${w}" height="${h}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;

const CARD_SIZES = '(min-width:1024px) 280px, (min-width:760px) 46vw, 80vw';
const homeCards = () => [
  { id: 'construction', ic: 'helmet', h: 720, t: L('Construction', 'Construction', 'البناء'), s: L('De A à Z', 'From A to Z', 'من الألف إلى الياء'), alt: L('Immeuble en cours de construction', 'Building under construction', 'عمارة قيد الإنجاز') },
  { id: 'renovation', ic: 'roller', h: 960, t: L('Rénovation', 'Renovation', 'الترميم'), s: L('Transformez vos espaces', 'Transform your spaces', 'حوّل مساحاتك'), alt: L('Pièce en cours de rénovation', 'Room being renovated', 'غرفة قيد الترميم') },
  { id: 'decoration', ic: 'sofa', h: 720, t: L('Décoration', 'Decoration', 'الديكور'), s: L('Imaginez votre intérieur', 'Imagine your interior', 'تخيّل ديكورك الداخلي'), alt: L('Salon clair et décoré', 'Bright decorated living room', 'صالون مضيء ومزيّن') },
  { id: 'promotion', ic: 'building', h: 853, t: L('Promotion immobilière', 'Property developments', 'الترقية العقارية'), s: L('Trouvez votre futur bien', 'Find your future property', 'جد عقارك المستقبلي'), alt: L('Immeuble résidentiel', 'Residential building', 'عمارة سكنية') },
];

const homeCard = (c) => `<a class="h-card" href="#${c.id}">
  <span class="h-card-img">${shot('svc-' + c.id, c.alt, { h: c.h, sizes: CARD_SIZES })}</span>
  <span class="h-card-info">${icon(c.ic, 'h-card-ic')}<span class="h-card-tx"><b>${c.t}</b><span>${c.s}</span></span><span class="h-card-go">${icon('arrowR', 'flip')}</span></span></a>`;

const motif = `<svg class="h-motif" viewBox="0 0 160 180" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true"><path d="M20 180V62l34-18v136M54 180V12l38 22v146M92 180V70l40 16v94M0 180h160"/><path d="M28 70v110M37 65v115M46 60v120M64 28v152M73 33v147M82 38v142M102 86v94M112 90v90M122 94v86"/></svg>`;

function homeView() {
  const cta = L('Explorer nos services', 'Explore our services', 'استكشف خدماتنا');
  const benefits = [
    ['shield', L('Qualité garantie', 'Guaranteed quality', 'جودة مضمونة')],
    ['team', L('Experts à votre écoute', 'Experts who listen', 'خبراء في الاستماع إليكم')],
    ['handshake', L('Transparence totale', 'Full transparency', 'شفافية تامة')],
    ['clock', L('Respect des délais', 'On-time delivery', 'احترام الآجال')],
  ];
  const projects = [
    ['home-residence', L('Résidence contemporaine', 'Contemporary residence', 'إقامة معاصرة'), { h: 720 }],
    ['home-hero', L('Villa contemporaine', 'Contemporary villa', 'فيلا معاصرة'), { sm: 'md', smW: 1100, w: 1672, h: 941 }],
    ['style-modern', L('Salon moderne', 'Modern living room', 'صالون عصري'), null],
  ];
  const sizes = '(min-width:760px) 380px, 100vw';
  return `<div class="home">
    <section class="h-hero" aria-labelledby="h-title">
      ${shot('home-hero', L('Villa contemporaine au coucher du soleil', 'Contemporary villa at sunset', 'فيلا معاصرة عند الغروب'), { sm: 'md', smW: 1100, w: 1672, h: 941, sizes: '(max-width:759px) 180vw, 100vw', eager: true })}
      <div class="h-wrap h-hero-tx">
        <h1 id="h-title" class="h-slogan">${L('<span>Build Smart.</span><span>Build with ASAS.</span>', '<span>Build Smart.</span><span>Build with ASAS.</span>', '<span>ابنِ بذكاء،</span><span>ابنِ مع أساس.</span>')}</h1>
        <p>${L("De l'idée à la réalisation, donnez vie à vos projets avec les bons professionnels.", 'From idea to completion, bring your projects to life with the right professionals.', 'من الفكرة إلى الإنجاز، جسّد مشاريعك مع المهنيين المناسبين.')}</p>
        <div class="h-actions"><button type="button" class="h-btn" data-scroll="services">${cta} ${icon('arrowR', 'flip')}</button>
        <button type="button" class="h-more" data-scroll="pourquoi">${L('Découvrir ASAS', 'Discover ASAS', 'اكتشف أساس')}</button></div>
      </div>
    </section>

    <section class="h-sec h-wrap" id="h-services" aria-labelledby="h-svc-title">
      <header class="h-head"><div><span class="h-eyebrow">${L('NOS SERVICES', 'OUR SERVICES', 'خدماتنا')}</span><h2 id="h-svc-title">${L('What are you building ?', 'What are you building ?', 'ماذا تبني؟')}</h2><p>${L("Explorez nos domaines d'expertise.", 'Explore our areas of expertise.', 'استكشف مجالات خبرتنا.')}</p></div>
        <a class="h-all" href="#services"><span class="h-lg">${L('Voir tous les services', 'See all services', 'كل الخدمات')}</span><span class="h-sm">${L('Voir tout', 'See all', 'عرض الكل')}</span> ${icon('arrowR', 'flip')}</a></header>
      <div class="h-cards">${homeCards().map(homeCard).join('')}</div>
    </section>

    <section class="h-why" id="h-pourquoi" aria-labelledby="h-why-title">${motif}
      <div class="h-wrap h-why-in"><div class="h-why-tx"><h2 id="h-why-title">${L('Pourquoi ASAS ?', 'Why ASAS?', 'لماذا أساس؟')}</h2><p>${L('Un accompagnement complet, des professionnels de confiance et une expertise reconnue.', 'Complete support, trusted professionals and recognised expertise.', 'مرافقة كاملة، مهنيون موثوقون وخبرة معترف بها.')}</p></div>
      <ul class="h-benefits">${benefits.map(([ic, t]) => `<li>${icon(ic)}<span>${t}</span></li>`).join('')}</ul></div>
    </section>

    <section class="h-sec h-wrap" id="h-projets" aria-labelledby="h-pro-title">
      <header class="h-head"><div><span class="h-eyebrow">${L('PROJETS À DÉCOUVRIR', 'PROJECTS TO DISCOVER', 'مشاريع للاكتشاف')}</span><h2 id="h-pro-title">${L('Nos réalisations', 'Our work', 'إنجازاتنا')}</h2><p>${L('Une sélection de projets qui inspirent.', 'A selection of inspiring projects.', 'مختارات من مشاريع ملهمة.')}</p></div>
        <button type="button" class="h-all" data-projects>${L('Voir tous les projets', 'See all projects', 'كل المشاريع')} ${icon('arrowR', 'flip')}</button></header>
      <div class="h-projects">${projects.map(([name, t, o]) => `<figure>${o ? shot(name, t, { ...o, sizes }) : `<img src="assets/img/${name}.webp" width="722" height="464" alt="${esc(t)}" loading="lazy" decoding="async">`}<figcaption>${L('Illustration', 'Illustration', 'صورة توضيحية')}</figcaption></figure>`).join('')}</div>
    </section></div>`;
}

export function scrollToId(id) {
  document.getElementById('h-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
