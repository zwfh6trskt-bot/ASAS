// Coque de l'application : header persistant, barre flottante, panneaux Liquid Glass, bannières, toasts.
import { $, esc, on, bus } from '../core/dom.js';
import { L, tx, LANGS, getLang } from '../core/i18n.js';
import { ago } from '../core/format.js';
import { go } from '../core/router.js';
import { state } from '../core/state.js';
import { icon } from './icons.js';
import { avatar } from './components.js';
import * as api from '../data/api.js';

/* ---------------- Header ---------------- */
export function renderTopbar(variant = 'default', active = null) {
  document.body.dataset.page = variant;
  if (variant === 'home') return homeTopbar();
  const me = api.currentUser();
  const unread = me ? api.unreadConvs() : 0;
  const nav = `<nav class="topnav glass" aria-label="${L('Navigation principale', 'Main navigation', 'التنقل الرئيسي')}">${TABS.map((t) => `<a href="#${t.id}" ${t.id === active ? 'aria-current="page"' : ''}>${t.t()}${t.id === 'messages' && unread ? `<b class="badge">${unread}</b>` : ''}</a>`).join('')}</nav>`;
  const lang = LANGS.find((l) => l.code === getLang());
  const n = api.unreadCount();
  const left = variant === 'wordmark'
    ? `<a class="brand-word" href="#accueil" aria-label="ASAS — ${L('Accueil', 'Home', 'الرئيسية')}"><b>ΛSΛS</b><i></i></a>`
    : `<a class="brand" href="#accueil" aria-label="ASAS — ${L('Accueil', 'Home', 'الرئيسية')}"><img src="assets/img/logo.webp" alt="ASAS أساس" width="597" height="363"></a>`;
  $('#topbar').innerHTML = `<div class="topbar-in">${left}${nav}
    <a class="langbtn" href="#parametres" aria-label="${L('Langue', 'Language', 'اللغة')}">${icon('globe')}<span>${lang.code.toUpperCase()}</span></a>
    ${variant === 'wordmark' ? `<a class="iconbtn glass" href="#explorer" aria-label="${L('Rechercher', 'Search', 'بحث')}">${icon('search')}</a>` : ''}
    <button class="iconbtn glass" data-shell="notifs" aria-label="${L('Notifications', 'Notifications', 'الإشعارات')}${n ? ` (${n})` : ''}" aria-haspopup="dialog">${icon('bell')}${n ? '<span class="dot"></span>' : ''}</button>
    <a class="iconbtn glass" href="#profil" aria-label="${L('Compte', 'Account', 'الحساب')}">${me ? `<span class="avatar-sm">${avatar(me.name, me.avatar, 48)}</span>` : icon('user')}</a>
  </div>`;
}

/* ---------------- Header de l'accueil ---------------- */
const SVC_LINKS = () => [['construction', L('Construction', 'Construction', 'البناء')], ['renovation', L('Rénovation', 'Renovation', 'الترميم')], ['decoration', L('Décoration', 'Decoration', 'الديكور')], ['promotion', L('Promotion immobilière', 'Property developments', 'الترقية العقارية')]];
const brandLink = () => `<a class="brand" href="#accueil" aria-label="ASAS — ${L('Accueil', 'Home', 'الرئيسية')}"><img src="assets/img/logo.webp" alt="ASAS أساس" width="597" height="363"></a>`;
const navText = () => ({ home: L('Accueil', 'Home', 'الرئيسية'), svc: L('Services', 'Services', 'الخدمات'), pro: L('Projets', 'Projects', 'المشاريع'), about: L('À propos', 'About', 'من نحن'), contact: L('Contact', 'Contact', 'اتصل بنا') });
const toId = (id) => document.getElementById('h-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

export function openProjects() { state.explore.q = ''; state.explore.tab = 'posts'; go('explorer'); }

function homeTopbar() {
  const t = navText();
  const alerts = api.unreadCount() + (api.currentUser() ? api.unreadConvs() : 0);
  const dot = alerts ? '<span class="dot"></span>' : '';
  $('#topbar').innerHTML = `<div class="topbar-in h-top">${brandLink()}
    <nav class="h-nav" aria-label="${L('Navigation principale', 'Main navigation', 'التنقل الرئيسي')}">
      <a href="#accueil" aria-current="page" data-top>${t.home}</a>
      <details class="h-drop"><summary>${t.svc} ${icon('chevD')}</summary><div>${SVC_LINKS().map(([id, n]) => `<a href="#${id}">${n}</a>`).join('')}<a href="#services">${L('Tous les services', 'All services', 'كل الخدمات')}</a></div></details>
      <button type="button" data-to="projets">${t.pro}</button><button type="button" data-to="pourquoi">${t.about}</button><button type="button" data-to="contact">${t.contact}</button></nav>
    <div class="h-tools"><a class="h-tool" href="#explorer" aria-label="${L('Rechercher', 'Search', 'بحث')}">${icon('search')}</a><i aria-hidden="true"></i>
      <button type="button" class="h-tool" data-menu aria-haspopup="dialog" aria-label="${L('Compte et préférences', 'Account and preferences', 'الحساب والتفضيلات')}">${icon('user')}${dot}</button></div>
    <button type="button" class="h-tool h-burger" data-menu aria-haspopup="dialog" aria-label="${L('Menu', 'Menu', 'القائمة')}">${icon('menu')}${dot}</button>
  </div>`;
  const bar = $('#topbar .h-top');
  bar.querySelectorAll('[data-to]').forEach((b) => (b.onclick = () => toId(b.dataset.to)));
  $('[data-top]', bar).onclick = (e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  bar.querySelectorAll('[data-menu]').forEach((b) => (b.onclick = openMenu));
  const drop = $('.h-drop', bar);
  drop.addEventListener('focusout', (e) => { if (!drop.contains(e.relatedTarget)) setTimeout(() => { if (!drop.contains(document.activeElement)) drop.open = false; }, 150); });
  drop.addEventListener('keydown', (e) => { if (e.key === 'Escape') { drop.open = false; $('summary', drop).focus(); } });
}

function openMenu() {
  const t = navText();
  const row = (attr, ic, name, n = 0) => `<${attr.startsWith('href') ? 'a' : 'button'} class="li" ${attr}><span class="ic">${icon(ic)}</span><span class="tx"><b>${name}${n ? ` (${n})` : ''}</b></span>${icon('chevR', 'chev flip')}</${attr.startsWith('href') ? 'a' : 'button'}>`;
  const me = api.currentUser();
  sheet({ title: L('Menu', 'Menu', 'القائمة'), body: `<div class="list h-menu-nav">${SVC_LINKS().map(([id, n]) => row(`href="#${id}"`, { construction: 'helmet', renovation: 'roller', decoration: 'sofa', promotion: 'building' }[id], n)).join('')}
      ${row('data-to="projets"', 'image', t.pro)}${row('data-to="pourquoi"', 'shield', t.about)}${row('data-to="contact"', 'mail', t.contact)}</div>
    <div class="list">${row('href="#profil"', 'user', me ? esc(me.name) : L('Compte', 'Account', 'الحساب'))}${row('href="#favoris"', 'heart', L('Favoris', 'Saved', 'المفضلة'))}${row('href="#messages"', 'chat', L('Messages', 'Messages', 'الرسائل'), me ? api.unreadConvs() : 0)}${row('data-notifs', 'bell', L('Notifications', 'Notifications', 'الإشعارات'), api.unreadCount())}${row('href="#parametres"', 'globe', `${L('Langue', 'Language', 'اللغة')} · ${LANGS.find((l) => l.code === getLang()).label}`)}</div>`,
    onMount: (el, close) => {
      el.querySelectorAll('a').forEach((a) => a.addEventListener('click', close));
      el.querySelectorAll('[data-to]').forEach((b) => (b.onclick = () => { close(); toId(b.dataset.to); }));
      $('[data-notifs]', el).onclick = (e) => { e.stopPropagation(); close(); openNotifications(); };
    } });
}

function homeFooter(el) {
  const todo = L('à compléter', 'to be added', 'تُستكمل لاحقًا');
  el.innerHTML = `<div class="foot-in" id="h-contact"><div class="foot-brand"><img src="assets/img/logo.webp" alt="ASAS أساس" width="597" height="363"><p>Build Smart. Build with ASAS.</p></div>
    <div><b>${L('Liens utiles', 'Useful links', 'روابط مفيدة')}</b>${SVC_LINKS().map(([id, n]) => `<a href="#${id}">${n}</a>`).join('')}<a href="#inscription">${L('Devenir partenaire Business', 'Become a Business partner', 'كن شريك أعمال')}</a></div>
    <div><b>${L('Contact', 'Contact', 'اتصل بنا')}</b><a href="#aide">${L('Aide & assistance', 'Help & support', 'المساعدة والدعم')}</a><span>${L('Téléphone', 'Phone', 'الهاتف')} : ${todo}</span><span>${L('Adresse', 'Address', 'العنوان')} : ${todo}</span><span>${L('Réseaux sociaux', 'Social media', 'شبكات التواصل')} : ${todo}</span></div>
    <div><b>${L('Informations légales', 'Legal', 'معلومات قانونية')}</b><span>${L('Mentions légales', 'Legal notice', 'الإشعارات القانونية')} : ${todo}</span><span>${L("Conditions d'utilisation", 'Terms of use', 'شروط الاستخدام')} : ${todo}</span></div>
    <p class="foot-legal">© ${new Date().getFullYear()} ASAS</p></div>`;
}

/* ---------------- Pied de page (ordinateur) ---------------- */
export function renderFooter(variant) {
  const el = $('#foot'); if (!el) return;
  if (variant === 'home') return homeFooter(el);
  el.innerHTML = `<div class="foot-in"><div class="foot-brand"><img src="assets/img/logo.webp" alt="ASAS أساس" width="597" height="363"><p>${L('La plateforme algérienne pour construire, rénover, décorer et trouver son logement.', 'The Algerian platform to build, renovate, decorate and find a home.', 'المنصة الجزائرية للبناء والترميم والديكور وإيجاد السكن.')}</p></div>
    <div><b>${L('Services', 'Services', 'الخدمات')}</b><a href="#construction">${L('Construction de A à Z', 'Construction from A to Z', 'البناء من الألف إلى الياء')}</a><a href="#renovation">${L('Rénovation', 'Renovation', 'الترميم')}</a><a href="#decoration">${L('Décoration', 'Decoration', 'الديكور')}</a><a href="#promotion">${L('Promotion immobilière', 'Property developments', 'الترقية العقارية')}</a></div>
    <div><b>ASAS</b><a href="#explorer">${L('Explorer', 'Explore', 'استكشف')}</a><a href="#inscription">${L('Devenir partenaire Business', 'Become a Business partner', 'كن شريك أعمال')}</a><a href="#aide">${L('Aide & assistance', 'Help & support', 'المساعدة والدعم')}</a><a href="#parametres">${L('Langue', 'Language', 'اللغة')} · ${LANGS.find((l) => l.code === getLang()).label}</a></div>
    <p class="foot-legal">© ${new Date().getFullYear()} ASAS · ${L('Prix affichés en dinars algériens. Les illustrations de biens sont signalées comme telles.', 'Prices shown in Algerian dinars. Property illustrations are labelled as such.', 'الأسعار بالدينار الجزائري. الرسوم التوضيحية للعقارات مُعلَّمة بذلك.')}</p></div>`;
}

/* ---------------- Barre flottante ---------------- */
const TABS = [
  { id: 'accueil', ic: 'home', icOn: 'homeFill', t: () => L('Accueil', 'Home', 'الرئيسية') },
  { id: 'explorer', ic: 'compass', t: () => L('Explorer', 'Explore', 'استكشف') },
  { id: 'favoris', ic: 'heart', icOn: 'heartFill', t: () => L('Favoris', 'Saved', 'المفضلة') },
  { id: 'messages', ic: 'chat', t: () => L('Messages', 'Messages', 'الرسائل') },
  { id: 'profil', ic: 'user', t: () => L('Profil', 'Profile', 'الملف') },
];
export function renderTabbar(active) {
  const unread = api.currentUser() ? api.unreadConvs() : 0;
  const el = $('#tabbar'); el.className = 'tabbar glass';
  el.innerHTML = TABS.map((t) => `<a class="tab" href="#${t.id}" ${t.id === active ? 'aria-current="page"' : ''}>${icon(t.id === active && t.icOn ? t.icOn : t.ic)}<span>${t.t()}</span>${t.id === 'messages' && unread ? `<b class="badge">${unread}</b>` : ''}</a>`).join('');
}

/* ---------------- Calque : feuilles et panneaux ---------------- */
let closeCurrent = null;
export function closeLayer() { if (closeCurrent) { const c = closeCurrent; closeCurrent = null; c(); } }

export function sheet({ title = '', body = '', onMount, wide = false, label } = {}) {
  closeLayer();
  const layer = $('#layer');
  layer.innerHTML = `<div class="scrim"></div><section class="sheet glass" role="dialog" aria-modal="true" aria-label="${esc(label || title)}" ${wide ? 'style="width:min(820px,100%)"' : ''}>
    <div class="sheet-grab"></div><header class="sheet-head"><h2>${title}</h2><button class="iconbtn" data-close aria-label="${L('Fermer', 'Close', 'إغلاق')}">${icon('close')}</button></header>
    <div class="sheet-body">${body}</div></section>`;
  const sc = $('.scrim', layer), sh = $('.sheet', layer);
  requestAnimationFrame(() => { sc.classList.add('on'); sh.classList.add('on'); });
  const prevFocus = document.activeElement;
  const close = () => { sc.classList.remove('on'); sh.classList.remove('on'); document.removeEventListener('keydown', key); setTimeout(() => { if (!closeCurrent) layer.innerHTML = ''; }, 420); prevFocus?.focus?.(); };
  const key = (e) => { if (e.key === 'Escape') closeLayer(); };
  document.addEventListener('keydown', key);
  sc.addEventListener('click', closeLayer); $('[data-close]', sh).addEventListener('click', closeLayer);
  closeCurrent = close;
  setTimeout(() => sh.querySelector('input,select,textarea,button:not([data-close])')?.focus({ preventScroll: true }), 380);
  onMount?.(sh, closeLayer);
  return { el: sh, close: closeLayer };
}

/* ---------------- Centre de notifications (§17) ---------------- */
const NIC = { message: 'chat', collab: 'team', application: 'shield', promo: 'house', project: 'route', post: 'image', comment: 'comment', welcome: 'sparkle', price: 'wallet' };
function notifList(list) {
  if (!api.currentUser()) return `<div class="empty"><div class="em-ic">${icon('bell')}</div><h3>${L('Restez informé', 'Stay informed', 'ابقَ على اطلاع')}</h3><p>${L('Connectez-vous pour suivre vos projets, messages et annonces.', 'Sign in to follow your projects, messages and listings.', 'سجّل الدخول لمتابعة مشاريعك ورسائلك وإعلاناتك.')}</p><a class="btn btn-ink mt8" href="#connexion">${L('Se connecter', 'Sign in', 'تسجيل الدخول')}</a></div>`;
  if (!list.length) return `<div class="empty"><div class="em-ic">${icon('bell')}</div><h3>${L('Tout est calme', 'All quiet', 'لا جديد')}</h3><p>${L('Vos notifications apparaîtront ici.', 'Your notifications will appear here.', 'ستظهر إشعاراتك هنا.')}</p></div>`;
  return `<div class="nlist">${list.map((n) => `<div class="nitem ${n.read ? '' : 'unread'}" data-n="${esc(n.id)}">
      <button class="nmain" data-open="${esc(n.id)}"><span class="nic">${icon(NIC[n.kind] || 'bell')}</span><span class="ntx"><b>${esc(tx(n.title))}</b><span>${esc(tx(n.body))}</span></span><time>${ago(n.at)}</time></button>
      <button class="iconbtn nclear" data-clear="${esc(n.id)}" aria-label="${L('Effacer', 'Clear', 'مسح')}">${icon('close')}</button></div>`).join('')}</div>`;
}
export function openNotifications() {
  closeLayer();
  const layer = $('#layer');
  const list = api.notifications();
  layer.innerHTML = `<div class="scrim" style="background:transparent"></div><section class="panel glass" role="dialog" aria-label="${L('Notifications', 'Notifications', 'الإشعارات')}">
    <header class="sheet-head"><h2>${L('Notifications', 'Notifications', 'الإشعارات')}</h2>
      ${list.length ? `<button class="btn btn-ghost btn-sm" data-all>${L('Tout marquer lu', 'Mark all read', 'تعليم الكل كمقروء')}</button>` : ''}</header>
    <div class="sheet-body" id="nbody">${notifList(list.slice(0, 8))}</div>
    ${list.length > 8 ? `<a class="panel-foot" href="#notifications">${L('Voir toutes les notifications', 'See all notifications', 'عرض كل الإشعارات')}</a>` : list.length ? `<a class="panel-foot" href="#notifications">${L('Voir toutes', 'See all', 'عرض الكل')}</a>` : ''}</section>`;
  const sc = $('.scrim', layer), p = $('.panel', layer);
  requestAnimationFrame(() => p.classList.add('on'));
  const close = () => { p.classList.remove('on'); document.removeEventListener('keydown', key); setTimeout(() => { if (!closeCurrent) layer.innerHTML = ''; }, 260); };
  const key = (e) => { if (e.key === 'Escape') closeLayer(); };
  document.addEventListener('keydown', key); sc.addEventListener('click', closeLayer);
  closeCurrent = close;
  wireNotif(p, () => { $('#nbody', p).innerHTML = notifList(api.notifications().slice(0, 8)); });
  $('[data-all]', p)?.addEventListener('click', () => { api.markAllRead(); $('#nbody', p).innerHTML = notifList(api.notifications().slice(0, 8)); });
  p.querySelector('.panel-foot')?.addEventListener('click', closeLayer);
}
export function wireNotif(root, refresh) {
  on(root, 'click', '[data-open]', (e, b) => { const n = api.notifications().find((x) => x.id === b.dataset.open); if (!n) return; api.markRead(n.id); closeLayer(); go(n.link || 'accueil'); });
  on(root, 'click', '[data-clear]', (e, b) => { api.clearNotif(b.dataset.clear); refresh(); bus.emit('notifs'); });
}
export { notifList };

/* ---------------- Bannières iPhone (§17) ---------------- */
export function banner(n) {
  const host = $('#banners'); const el = document.createElement('div');
  el.className = 'banner glass'; el.setAttribute('role', 'status');
  el.innerHTML = `<span class="bi">${icon(NIC[n.kind] || 'bell')}</span><span style="min-width:0;flex:1"><b>${esc(tx(n.title))}</b><span>${esc(tx(n.body))}</span></span><time>${L('maint.', 'now', 'الآن')}</time>`;
  host.appendChild(el);
  const kill = () => { el.classList.add('out'); setTimeout(() => el.remove(), 360); };
  el.addEventListener('click', () => { api.markRead(n.id); kill(); go(n.link || 'accueil'); });
  setTimeout(kill, 4200);
}

/* ---------------- Toast ---------------- */
let toastT;
export function toast(msg) {
  let el = $('#toast'); if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast glass-dark'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = msg; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2400);
}

/* ---------------- Invitation à se connecter (§5.2) ---------------- */
export function requireAuth(reason) {
  if (api.currentUser()) return true;
  sheet({ title: L('Rejoignez ASAS', 'Join ASAS', 'انضم إلى أساس'), body: `
    <div class="gate"><div class="gate-ic">${icon('lock')}</div>
      <p class="t-body">${reason || L('Créez un compte gratuit pour aimer, commenter, enregistrer, contacter et collaborer.', 'Create a free account to like, comment, save, contact and collaborate.', 'أنشئ حسابًا مجانيًا للإعجاب والتعليق والحفظ والتواصل والتعاون.')}</p>
      <div class="stack mt16"><a class="btn btn-ink btn-block" href="#inscription">${L('Créer un compte', 'Create an account', 'إنشاء حساب')}</a>
      <a class="btn btn-line btn-block" href="#connexion">${L("J'ai déjà un compte", 'I already have an account', 'لدي حساب')}</a>
      <button class="btn btn-ghost btn-block" data-close-gate>${L('Continuer en invité', 'Continue as guest', 'المتابعة كزائر')}</button></div></div>`,
    onMount: (el, close) => { el.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => { sessionStorageSafe(location.hash); close(); })); $('[data-close-gate]', el).addEventListener('click', close); } });
  return false;
}
function sessionStorageSafe(h) { try { sessionStorage.setItem('asas.after', h); } catch {} }
export function afterAuth() { let h = null; try { h = sessionStorage.getItem('asas.after'); sessionStorage.removeItem('asas.after'); } catch {} return h ? h.replace('#', '') : null; }

/* ---------------- Confirmation intégrée (pas de confirm()) ---------------- */
export function confirmBox({ title, text, ok, danger }) {
  return new Promise((resolve) => {
    let done = false;
    sheet({ title, body: `<p class="t-body">${text}</p><div class="row mt24" style="justify-content:flex-end"><button class="btn btn-line" data-no>${L('Annuler', 'Cancel', 'إلغاء')}</button><button class="btn ${danger ? 'btn-danger' : 'btn-ink'}" data-yes>${ok}</button></div>`,
      onMount: (el, close) => { $('[data-yes]', el).onclick = () => { done = true; close(); resolve(true); }; $('[data-no]', el).onclick = () => { close(); resolve(false); }; } });
    setTimeout(() => { if (!done && !$('.sheet')) resolve(false); }, 60000);
  });
}

/* ---------------- Erreurs de formulaire ---------------- */
export function showErrors(form, fields = {}) {
  form.querySelectorAll('.err').forEach((e) => e.remove());
  form.querySelectorAll('[aria-invalid]').forEach((e) => e.removeAttribute('aria-invalid'));
  let first = null;
  for (const [k, msg] of Object.entries(fields)) {
    const inp = form.querySelector(`[name="${k}"]`);
    const host = inp?.closest('.field, .check') || form.querySelector(`[data-err="${k}"]`);
    if (inp) inp.setAttribute('aria-invalid', 'true');
    if (host) { const s = document.createElement('span'); s.className = 'err'; s.textContent = msg; host.appendChild(s); first ||= inp || host; }
  }
  first?.focus?.(); first?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
}
