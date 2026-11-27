// Favoris — ruban de catégories réellement utilisées, « Tout » chronologique, déduplication (§7).
import { esc, on } from '../core/dom.js';
import { L, tx } from '../core/i18n.js';
import { go } from '../core/router.js';
import { ago } from '../core/format.js';
import * as api from '../data/api.js';
import { TRADES, STYLES } from '../data/content.js';
import { icon } from '../ui/icons.js';
import { building, product as productArt } from '../ui/art.js';
import { avatar, empty, pic, postMedia } from '../ui/components.js';
import { toast } from '../ui/shell.js';

export const meta = { title: L('Favoris', 'Saved', 'المفضلة') };
let active = 'all';

const CATS = () => [
  ['all', L('Tout', 'All', 'الكل')], ['construction', L('Construction', 'Construction', 'البناء')], ['renovation', L('Rénovation', 'Renovation', 'الترميم')],
  ['decoration', L('Décoration', 'Decoration', 'الديكور')], ['promotion', L('Promotion', 'Developments', 'الترقية')], ['artisans', L('Artisans', 'Craftsmen', 'الحرفيون')],
  ...Object.entries(TRADES).map(([k, v]) => ['trade-' + k, tx(v)]),
  ['pros', L('Professionnels', 'Professionals', 'المهنيون')], ['bet', L("Bureaux d'études", 'Engineering firms', 'مكاتب الدراسات')], ['entrepreneurs', L('Entrepreneurs', 'Contractors', 'المقاولون')],
  ['stores', L('Magasins', 'Stores', 'المتاجر')], ['products', L('Produits', 'Products', 'المنتجات')], ['posts', L('Publications', 'Posts', 'المنشورات')], ['reels', L('Reels', 'Reels', 'ريلز')], ['biens', L('Biens / projets', 'Properties / projects', 'عقارات / مشاريع')],
];

function catsOf(f) {
  const it = f.item; if (!it) return [];
  if (f.type === 'product') return ['products'];
  if (f.type === 'promotion') return ['promotion', 'biens'];
  if (f.type === 'style') return ['decoration'];
  if (f.type === 'post') return [it.kind === 'reel' ? 'reels' : 'posts', it.service].filter(Boolean);
  if (f.type === 'business') {
    const c = [...(it.domains || [])];
    if (it.activity === 'magasin') c.push('stores');
    else if (it.activity === 'bet') c.push('bet');
    else if (it.activity === 'entreprise' || it.activity === 'entrepreneur') c.push('entrepreneurs');
    else if (it.activity === 'artisan') { c.push('artisans'); if (it.trade) c.push('trade-' + it.trade); }
    else if (it.activity !== 'promoteur') c.push('pros');
    return c;
  }
  return [];
}

function tile(f, compact) {
  const it = f.item; let media = '', title = '', sub = '', href = '';
  if (f.type === 'product' && it) { media = productArt(it.art); title = tx(it.name); sub = api.raw().businesses.find((b) => b.id === it.storeId)?.name; href = 'produit-' + it.id; }
  else if (f.type === 'business' && it) { media = `<span class="fav-av">${avatar(it.name, it.logo, compact ? 52 : 72)}</span>`; title = it.name; sub = api.activityLabel(it); href = 'pro-' + it.id; }
  else if (f.type === 'post' && it) { media = postMedia(it); title = tx(it.title); sub = api.nameOf(it.bizId); href = 'publication-' + it.id; }
  else if (f.type === 'promotion' && it) { media = building(it.seed); title = it.name; sub = api.nameOf(it.bizId); href = 'promo-' + it.id; }
  else if (f.type === 'style') { const s = STYLES.find((x) => x.id === f.id); media = pic('style-' + f.id); title = tx(s?.name); sub = L('Style', 'Style', 'نمط'); href = 'style-' + f.id; }
  return `<div class="fav ${compact ? 'compact' : ''} ${f.available ? '' : 'gone'}">
    <button class="fav-open" data-open="${esc(href)}" data-ok="${f.available}"><span class="ratio fav-media">${media}${f.available ? '' : `<span class="fav-gone">${L('Plus disponible', 'No longer available', 'لم يعد متاحًا')}</span>`}</span>
    <span class="fav-tx"><b>${esc(title || L('Élément retiré', 'Removed item', 'عنصر محذوف'))}</b>${compact ? '' : `<span>${esc(sub || '')}</span><span class="t-small">${L('Enregistré', 'Saved', 'حُفظ')} ${ago(f.at)}</span>`}</span></button>
    <button class="fav-rm" data-rm="${esc(f.type)}:${esc(f.id)}" aria-label="${L('Retirer des favoris', 'Remove from saved', 'إزالة من المفضلة')}">${icon('heartFill')}</button></div>`;
}

export async function render(view) {
  if (!api.currentUser()) {
    view.innerHTML = `<div class="page">${`<h1 class="t-title page-title">${L('Favoris', 'Saved', 'المفضلة')}</h1>`}${empty('heart', L('Gardez ce qui vous inspire', 'Keep what inspires you', 'احتفظ بما يلهمك'), L('Connectez-vous pour enregistrer produits, professionnels, publications et promotions.', 'Sign in to save products, professionals, posts and developments.', 'سجّل الدخول لحفظ المنتجات والمهنيين والمنشورات والترقيات.'), `<div class="row mt8"><a class="btn btn-ink" href="#connexion">${L('Se connecter', 'Sign in', 'تسجيل الدخول')}</a><a class="btn btn-line" href="#inscription">${L('Créer un compte', 'Create account', 'إنشاء حساب')}</a></div>`)}</div>`;
    return;
  }
  const favs = api.favorites().map(api.resolveFav).sort((a, b) => b.at - a.at);
  const withCats = favs.map((f) => ({ ...f, cats: catsOf(f) }));
  const present = new Set(withCats.flatMap((f) => f.cats));
  const ribbon = CATS().filter(([k]) => k === 'all' || present.has(k));
  if (!ribbon.some(([k]) => k === active)) active = 'all';
  const list = active === 'all' ? withCats : withCats.filter((f) => f.cats.includes(active));
  view.innerHTML = `<div class="page favs"><h1 class="t-title page-title">${L('Favoris', 'Saved', 'المفضلة')}</h1>
    ${favs.length ? `<div class="chips fav-ribbon" role="tablist">${ribbon.map(([k, t]) => `<button class="chip" role="tab" data-cat="${k}" aria-pressed="${k === active}">${esc(t)}${k === 'all' ? ` <span class="n">${favs.length}</span>` : ''}</button>`).join('')}</div>
    <div class="${active === 'all' ? 'fav-grid4' : 'fav-grid'} mt16">${list.map((f) => tile(f, active === 'all')).join('')}</div>`
    : empty('heart', L('Aucun favori pour le moment', 'Nothing saved yet', 'لا مفضلات بعد'), L('Touchez le cœur sur un produit, un professionnel ou une promotion pour le retrouver ici.', 'Tap the heart on a product, professional or development to find it here.', 'اضغط على القلب في منتج أو مهني أو ترقية لتجده هنا.'), `<a class="btn btn-ink mt8" href="#explorer">${L('Explorer', 'Explore', 'استكشف')}</a>`)}</div>`;
  on(view, 'click', '[data-cat]', (e, b) => { active = b.dataset.cat; render(view); });
  on(view, 'click', '[data-rm]', (e, b) => { const [t, id] = b.dataset.rm.split(':'); api.toggleFav(t, id); toast(L('Retiré des favoris', 'Removed from saved', 'أزيل من المفضلة')); render(view); });
  on(view, 'click', '[data-open]', (e, b) => { if (b.dataset.ok === 'true') go(b.dataset.open); else toast(L("Ce contenu n'est plus publié.", 'This content is no longer published.', 'هذا المحتوى لم يعد منشورًا.')); });
}
