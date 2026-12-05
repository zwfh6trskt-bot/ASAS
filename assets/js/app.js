// Point d'entrée ASAS : splash → choix de langue (une seule fois) → application.
import { $, on, bus, sleep, ls } from './core/dom.js';
import { L, LANGS, setLang, getLang, hasChosenLang } from './core/i18n.js';
import { route, parse, go, back, setCurrent } from './core/router.js';
import { CONFIG } from './config.js';
import * as api from './data/api.js';
import { renderTopbar, renderTabbar, renderFooter, openNotifications, banner, closeLayer, requireAuth, toast } from './ui/shell.js';
import { favBtn } from './ui/components.js';

/* ------------ Table des routes (chargement paresseux des pages) ------------ */
const P = (m) => () => import(`./pages/${m}.js`);
route('accueil', P('home'), { tab: 'accueil' });
route('services', P('home'), { tab: 'accueil' });
route('explorer', P('explore'), { tab: 'explorer' });
route('favoris', P('favorites'), { tab: 'favoris' });
route('messages', P('messages'), { tab: 'messages' });
route('conv', P('messages'), { prefix: true, tab: 'messages' });
route('profil', P('profile'), { tab: 'profil' });
route('parametres', P('profile'), { tab: 'profil' });
route('aide', P('profile'), { tab: 'profil' });
route('notifications', P('profile'), { tab: 'profil' });
route('connexion', P('auth'), { tab: 'profil' });
route('inscription', P('auth'), { tab: 'profil' });
route('inscription-pro', P('business'), { tab: 'profil' });
route('espace-pro', P('business'), { tab: 'profil' });
route('admin', P('admin'), { tab: 'profil' });
route('admin', P('admin'), { prefix: true, tab: 'profil' });
route('construction', P('construction'), { tab: 'accueil' });
route('construction-histoire', P('construction'), { tab: 'accueil' });
route('chapitre', P('construction'), { prefix: true, tab: 'accueil' });
route('formule', P('construction'), { prefix: true, tab: 'accueil' });
route('renovation', P('renovation'), { tab: 'accueil' });
route('renovation-nouveau', P('renovation'), { tab: 'accueil' });
route('decoration', P('decoration'), { tab: 'accueil' });
route('style', P('decoration'), { prefix: true, tab: 'accueil' });
route('promotion', P('promotion'), { tab: 'accueil' });
route('promo', P('promotion'), { prefix: true, tab: 'accueil' });
route('produit', P('detail'), { prefix: true, tab: 'explorer' });
route('pro', P('detail'), { prefix: true, tab: 'explorer' });
route('publication', P('detail'), { prefix: true, tab: 'explorer' });
route('projet', P('project'), { prefix: true, tab: 'profil' });

/* ------------ Rendu d'une route ------------ */
let cleanup = null; let renderId = 0; let lastMeta = {};
async function render() {
  const id = ++renderId;
  const r = parse(); setCurrent(r); closeLayer();
  let view = $('#view');
  try {
    const mod = await r.loader();
    if (id !== renderId) return;
    cleanup?.(); cleanup = null;
    // Nouvelle vue à chaque route : aucun gestionnaire d'une page ne survit sur la suivante.
    const fresh = view.cloneNode(false); view.replaceWith(fresh); view = fresh;
    const meta = (typeof mod.meta === 'function' ? mod.meta(r) : mod.meta) || {}; lastMeta = { ...meta, tab: meta.tab || r.tab };
    renderTopbar(meta.topbar, meta.tab || r.tab); renderTabbar(meta.tab || r.tab); renderFooter(meta.topbar);
    view.innerHTML = '';
    cleanup = (await mod.render(view, r)) || null;
    document.title = meta.title ? `${meta.title} · ASAS` : 'ASAS';
    if (!r.keepScroll) window.scrollTo({ top: 0, behavior: 'instant' });
    view.focus({ preventScroll: true });
  } catch (e) {
    console.error(e);
    view.innerHTML = `<div class="page"><div class="empty"><h3>${L('Une erreur est survenue', 'Something went wrong', 'حدث خطأ')}</h3><p>${L('Réessayez dans un instant.', 'Please try again shortly.', 'أعد المحاولة بعد لحظة.')}</p><a class="btn btn-ink mt8" href="#accueil">${L("Retour à l'accueil", 'Back home', 'العودة للرئيسية')}</a></div></div>`;
  }
}

/* ------------ Interactions globales ------------ */
function wireGlobal() {
  window.addEventListener('hashchange', render);
  bus.on('route:refresh', render);
  on(document, 'click', '[data-shell="notifs"]', () => openNotifications());
  on(document, 'click', '[data-back]', (e) => { e.preventDefault(); back(e.target.closest('[data-back]').getAttribute('href')?.slice(1) || 'accueil'); });
  on(document, 'click', '[data-fav]', (e, b) => {
    e.preventDefault(); e.stopPropagation();
    if (!requireAuth(L('Connectez-vous pour enregistrer vos favoris.', 'Sign in to save favourites.', 'سجّل الدخول لحفظ المفضلة.'))) return;
    const [type, id] = b.dataset.fav.split(':');
    const added = api.toggleFav(type, id);
    const tmp = document.createElement('div'); tmp.innerHTML = favBtn(type, id, { cls: b.className.replace(/\s?\bon\b/g, '') });
    b.replaceWith(tmp.firstElementChild);
    toast(added ? L('Ajouté aux favoris', 'Added to saved', 'أضيف إلى المفضلة') : L('Retiré des favoris', 'Removed from saved', 'أزيل من المفضلة'));
  });
  bus.on('notify', (n) => { renderTopbar(lastMeta.topbar, lastMeta.tab); renderTabbar(lastMeta.tab); if (n.banner && ls.get('asas.banners', true)) banner(n); });
  bus.on('notifs', () => { renderTopbar(lastMeta.topbar, lastMeta.tab); renderTabbar(lastMeta.tab); });
  bus.on('auth', () => { const r = parse(); if (r.raw !== 'connexion' && r.raw !== 'inscription') render(); });
  bus.on('lang', () => render());
  bus.on('remote:error', (e) => toast(e.message || L("L'action n'a pas pu être enregistrée.", 'The action could not be saved.', 'تعذر حفظ الإجراء.')));
  bus.on('remote:sync', () => { renderTopbar(lastMeta.topbar, lastMeta.tab); renderTabbar(lastMeta.tab); });
  window.matchMedia('(min-width:1024px)').addEventListener('change', () => render());
  const tb = $('#topbar');
  let ticking = false;
  window.addEventListener('scroll', () => { if (ticking) return; ticking = true; requestAnimationFrame(() => { tb.classList.toggle('scrolled', window.scrollY > 8); ticking = false; }); }, { passive: true });
}

/* ------------ Premier lancement : choix de langue (§3) ------------ */
function languagePicker() {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'lang-first';
    el.innerHTML = `<div class="lang-card glass" role="dialog" aria-modal="true" aria-label="Langue · Language · اللغة">
      <img src="assets/img/logo.webp" alt="ASAS أساس" width="597" height="363">
      <p class="lang-q"><span lang="ar" dir="rtl">اختر لغتك</span><span>Choisissez votre langue</span><span>Choose your language</span></p>
      <div class="lang-opts">${LANGS.map((l) => `<button class="lang-opt" data-l="${l.code}" lang="${l.code}" dir="${l.dir}">${l.label}</button>`).join('')}</div></div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('on'));
    el.querySelector('.lang-opt').focus();
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-l]'); if (!b) return; setLang(b.dataset.l); el.classList.remove('on'); setTimeout(() => el.remove(), 450); resolve(); });
  });
}

/* ------------ Démarrage ------------ */
(async function boot() {
  setLang(getLang(), false);
  const t0 = performance.now();
  try { await api.init(); } catch (e) { console.error(e); }
  wireGlobal();
  await sleep(Math.max(0, Math.min(CONFIG.splashMs, 10000) - (performance.now() - t0)));
  $('#splash').classList.add('out');
  $('#app').hidden = false;
  if (!hasChosenLang()) await languagePicker();
  await render();
  setTimeout(() => $('#splash')?.remove(), 800);
})();
