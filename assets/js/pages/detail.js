// Fiches : produit, professionnel / magasin, publication (§6.3, §12.2, §18).
import { $, esc, on } from '../core/dom.js';
import { L, tx } from '../core/i18n.js';
import { go } from '../core/router.js';
import { da, centimes, date, ago, NA } from '../core/format.js';
import * as api from '../data/api.js';
import { wilayaName } from '../data/geo.js';
import { UNITS, PRODUCT_CATS, PRESTATIONS, SERVICES } from '../data/content.js';
import { icon } from '../ui/icons.js';
import { product as productArt } from '../ui/art.js';
import { pageHead, productCard, avatar, demoTag, priceLine, priceStatusTag, favBtn, kv, pic, postTile, promoCard, empty, place, postMedia } from '../ui/components.js';
import { sheet, toast, requireAuth } from '../ui/shell.js';

export const meta = (r) => ({ title: r.name === 'produit' ? L('Produit', 'Product', 'منتج') : r.name === 'pro' ? L('Profil', 'Profile', 'الملف') : L('Publication', 'Post', 'منشور') });

export async function render(view, r) {
  if (r.name === 'produit') return productPage(view, r.param);
  if (r.name === 'pro') return proPage(view, r.param);
  return postPage(view, r.param);
}
const notFound = (view, back) => { view.innerHTML = `<div class="page">${pageHead('', { back })}${empty('info', L('Contenu indisponible', 'Content unavailable', 'المحتوى غير متاح'), L("Cet élément n'est plus publié ou n'existe pas.", 'This item is no longer published or does not exist.', 'هذا العنصر لم يعد منشورًا أو غير موجود.'), `<a class="btn btn-ink mt8" href="#explorer">${L('Explorer', 'Explore', 'استكشف')}</a>`)}</div>`; };

async function contact(bizId, subject) {
  if (!requireAuth(L('Connectez-vous pour contacter ce professionnel.', 'Sign in to contact this professional.', 'سجّل الدخول للتواصل مع هذا المهني.'))) return;
  const c = api.startContact(bizId, subject, null); go('conv-' + c.id);
}

/* ---------------- Produit ---------------- */
function productPage(view, id) {
  const p = api.getProduct(id); if (!p) return notFound(view, 'explorer');
  const st = api.getBusiness(p.storeId); const pr = priceLine(p);
  const similar = api.listProducts({ cat: p.cat }).filter((x) => x.id !== p.id).slice(0, 6);
  const deliv = p.delivery === true ? L('Incluse', 'Included', 'مشمول') : p.delivery === false ? L('Non incluse', 'Not included', 'غير مشمول') : null;
  view.innerHTML = `<div class="page narrow">
    ${pageHead('', { back: 'explorer', actions: favBtn('product', p.id) })}
    <div class="pd">
      <div class="pd-img ratio">${productArt(p.art, p.cat === 'gros' ? 'stone' : 'warm')}<span class="illus-note">${L('Illustration', 'Illustration', 'رسم توضيحي')}</span>${demoTag(p, true)}</div>
      <div class="pd-info">
        <div class="pd-price ${pr.req ? 'req' : ''}"><b>${esc(pr.main)}</b>${pr.unit ? `<span>/ ${esc(pr.unit)}</span>` : ''}</div>
        ${pr.cts ? `<p class="t-small">${esc(pr.cts)} / ${esc(pr.unit)}</p>` : `<p class="t-small">${L('Le vendeur communique le prix sur demande.', 'The seller shares the price on request.', 'يقدّم البائع السعر عند الطلب.')}</p>`}
        <div class="mt12">${priceStatusTag(p)}</div>
        <h1 class="t-title mt16">${esc(tx(p.name))}</h1>
        ${st ? `<a class="store-chip mt16" href="#pro-${esc(st.id)}">${avatar(st.name, null, 40)}<span><b>${esc(st.name)}</b><span>${esc(wilayaName(st.wilaya))}</span></span>${icon('chevR', 'chev flip')}</a>` : ''}
        ${kv([[L('Unité de vente', 'Sales unit', 'وحدة البيع'), tx(UNITS[p.unit])], [L('Catégorie', 'Category', 'الفئة'), tx(PRODUCT_CATS[p.cat]?.t)], [L('Wilaya', 'Wilaya', 'الولاية'), st ? wilayaName(st.wilaya) : null], [L('Livraison', 'Delivery', 'التوصيل'), deliv], [L('Mise à jour du prix', 'Price updated', 'تحديث السعر'), date(p.updatedAt)]])}
        <div class="row mt24"><button class="btn btn-ink" style="flex:1" data-contact>${icon('chat')}${L('Contacter le magasin', 'Contact the store', 'تواصل مع المتجر')}</button></div>
        <p class="t-small mt12">${L('Prix et disponibilité sont communiqués par le magasin. ASAS ne vend pas directement.', 'Prices and availability are provided by the store. ASAS does not sell directly.', 'الأسعار والتوفر يقدمها المتجر. أساس لا يبيع مباشرة.')}</p>
      </div></div>
    ${similar.length ? `<section class="sec"><div class="sec-head"><h2>${L('Dans la même catégorie', 'In the same category', 'في نفس الفئة')}</h2></div><div class="pgrid">${similar.map(productCard).join('')}</div></section>` : ''}</div>`;
  $('[data-contact]', view).onclick = () => contact(p.storeId, tx(p.name));
}

/* ---------------- Professionnel / magasin ---------------- */
function proPage(view, id) {
  const b = api.getBusiness(id); if (!b) return notFound(view, 'explorer');
  const me = api.currentUser();
  const isShop = b.activity === 'magasin', isPromo = b.activity === 'promoteur';
  const posts = api.listPosts({ bizId: b.id });
  const products = isShop ? api.listProducts({ storeId: b.id }) : [];
  const promos = isPromo ? api.listPromotions().filter((p) => p.bizId === b.id) : [];
  const own = me && b.ownerId === me.id;
  const statusBanner = b.status !== 'approved' ? `<div class="note gold mb16">${icon('lock')}<span>${L("Profil non publié : il reste invisible dans les recherches tant qu'ASAS ne l'a pas approuvé.", 'Unpublished profile: hidden from search until ASAS approves it.', 'ملف غير منشور: يبقى مخفيًا في البحث حتى توافق عليه أساس.')}</span></div>` : '';
  const listOrNA = (arr) => (arr?.length ? `<ul class="clean">${arr.map((s) => `<li>${esc(tx(s))}</li>`).join('')}</ul>` : `<p class="muted">${NA()}</p>`);
  view.innerHTML = `<div class="page pro-page">
    ${pageHead('', { back: 'explorer', actions: favBtn('business', b.id) })}
    ${statusBanner}
    <div class="pro-cols"><div class="pro-left"><header class="pro-hero">${avatar(b.name, b.logo, 104)}
      <div><h1 class="pro-name">${esc(b.name)}</h1><p class="t-body">${esc(api.activityLabel(b))} · ${esc(wilayaName(b.wilaya))}</p>
      <div class="row wrap mt8">${demoTag(b)}${b.experience ? `<span class="tag">${b.experience} ${L("ans d'expérience", 'years of experience', 'سنة خبرة')}</span>` : ''}${b.collabCount != null ? `<span class="tag">${b.collabCount} ${L('collaborations via ASAS', 'collaborations via ASAS', 'تعاونات عبر أساس')}</span>` : ''}</div></div></header>
    ${own ? '' : `<div class="row wrap mt24 pro-actions"><button class="btn btn-ink" data-contact>${icon('chat')}${L('Contacter', 'Contact', 'تواصل')}</button>${!isShop && !isPromo ? `<button class="btn btn-line" data-collab>${icon('team')}${L('Démarrer une collaboration', 'Start a collaboration', 'بدء تعاون')}</button>` : ''}</div>`}</div>
    <div class="pro-right"><section class="pro-sec"><h2>${L('À propos', 'About', 'نبذة')}</h2><p class="t-body">${esc(tx(b.description)) || NA()}</p></section>
    ${!isShop && !isPromo ? `<section class="pro-sec"><h2>${L('Services', 'Services', 'الخدمات')}</h2>${listOrNA(b.services)}</section>
      <section class="pro-sec"><h2>${L('Spécialités', 'Specialties', 'التخصصات')}</h2>${b.specialties?.length ? `<div class="row wrap">${b.specialties.map((s) => `<span class="chip">${esc(tx(s))}</span>`).join('')}</div>` : `<p class="muted">${NA()}</p>`}</section>
      ${b.prestations?.length ? `<section class="pro-sec"><h2>${L('Prestations couvertes', 'Covered services', 'الخدمات المشمولة')}</h2><div class="row wrap">${b.prestations.map((k) => `<span class="tag">${icon('check')}${esc(tx(PRESTATIONS[k]))}</span>`).join('')}</div><p class="t-small mt8">${L('Utilisé par ASAS pour ne jamais vous proposer deux fois la même prestation.', 'Used by ASAS so the same service is never suggested twice.', 'يستخدمه أساس كي لا يقترح نفس الخدمة مرتين.')}</p></section>` : ''}` : ''}
    ${isShop ? `<section class="pro-sec"><h2>${L('Produits', 'Products', 'المنتجات')} <span class="muted t-small">${products.length}</span></h2>${products.length ? `<div class="pgrid">${products.map(productCard).join('')}</div>` : `<p class="muted">${L('Aucun produit publié.', 'No products published.', 'لا منتجات منشورة.')}</p>`}</section>` : ''}
    ${isPromo ? `<section class="pro-sec"><h2>${L('Promotions', 'Developments', 'الترقيات')}</h2>${promos.length ? `<div class="promo-grid">${promos.map((p) => promoCard(p)).join('')}</div>` : `<p class="muted">${NA()}</p>`}</section>` : ''}
    ${(b.portfolio?.length || posts.length) ? `<section class="pro-sec"><h2>${L('Réalisations', 'Portfolio', 'الإنجازات')}</h2><div class="mosaic">${posts.map((p) => postTile(p)).join('')}${b.portfolio.filter((k) => !posts.some((p) => p.img === k)).map((k) => `<span class="post-tile">${pic(k)}</span>`).join('')}</div></section>` : ''}
    <section class="pro-sec"><h2>${L('Coordonnées', 'Contact details', 'معلومات الاتصال')}</h2>
      ${kv([[L('Adresse', 'Address', 'العنوان'), b.address], [L('Localisation', 'Location', 'الموقع'), place(b) || null], [L('Téléphone', 'Phone', 'الهاتف'), b.phone], [L('E-mail', 'Email', 'البريد'), b.email], [L('Autres contacts', 'Other contacts', 'اتصالات أخرى'), b.other]])}</section>
    <section class="pro-sec"><h2>${L('Avis et notes', 'Reviews and ratings', 'الآراء والتقييمات')}</h2>
      ${b.reviews?.length ? b.reviews.map((rv) => `<div class="review"><b>${esc(rv.name)}</b><p>${esc(rv.text)}</p></div>`).join('') : `<p class="muted">${L('Aucun avis pour le moment. Les avis proviendront uniquement de collaborations réelles via ASAS.', 'No reviews yet. Reviews will only come from real collaborations through ASAS.', 'لا توجد آراء بعد. ستأتي الآراء فقط من تعاونات حقيقية عبر أساس.')}</p>`}</section>
  </div></div></div>`;
  $('[data-contact]', view)?.addEventListener('click', () => contact(b.id));
  $('[data-collab]', view)?.addEventListener('click', () => collabSheet(b));
}

export function collabSheet(b, presetProject) {
  if (!requireAuth(L('Connectez-vous pour démarrer une collaboration.', 'Sign in to start a collaboration.', 'سجّل الدخول لبدء تعاون.'))) return;
  const projects = api.myProjects().filter((p) => p.service === 'construction' || p.service === 'renovation');
  if (!projects.length) {
    sheet({ title: L('Démarrer une collaboration', 'Start a collaboration', 'بدء تعاون'), body: `<p class="t-body">${L("Une collaboration se rattache à un projet. Créez d'abord votre projet de construction ou de rénovation : cela prend une minute.", 'A collaboration belongs to a project. Create your construction or renovation project first: it takes a minute.', 'التعاون مرتبط بمشروع. أنشئ أولًا مشروع البناء أو الترميم: يستغرق دقيقة.')}</p>
      <div class="stack mt16"><a class="btn btn-ink" href="#construction-histoire">${icon('helmet')}${L('Projet de construction', 'Construction project', 'مشروع بناء')}</a><a class="btn btn-line" href="#renovation-nouveau">${icon('roller')}${L('Projet de rénovation', 'Renovation project', 'مشروع ترميم')}</a></div>`, onMount: (el, close) => el.querySelectorAll('a').forEach((a) => a.addEventListener('click', close)) });
    return;
  }
  const draw = (pid) => {
    const p = projects.find((x) => x.id === pid) || projects[0];
    const covered = api.coveredPrestations(p);
    const coveredBy = (k) => (p.collabs || []).find((c) => c.scope?.includes(k) && c.status !== 'declined');
    return `<div class="field"><label for="cp">${L('Projet', 'Project', 'المشروع')}</label><select class="select" id="cp">${projects.map((x) => `<option value="${x.id}" ${x.id === p.id ? 'selected' : ''}>${esc(tx(x.title))}</option>`).join('')}</select></div>
      <span class="label">${L('Périmètre de la mission', 'Scope of the mission', 'نطاق المهمة')}</span>
      <div class="list mt8">${(b.prestations || []).map((k) => { const by = coveredBy(k); const nm = by ? api.nameOf(by.bizId) : null; return `<label class="check"><input type="checkbox" name="scope" value="${k}" ${by ? 'disabled' : 'checked'}><span><b>${esc(tx(PRESTATIONS[k]))}</b>${by ? `<br><span class="t-small">${L('Déjà couvert par', 'Already covered by', 'مغطى مسبقًا من طرف')} ${esc(nm)} — ${L('non reproposé', 'not suggested again', 'لن يُقترح مجددًا')}</span>` : ''}</span></label>`; }).join('')}</div>
      <div class="note mt16">${icon('lock')}<span>${L("L'espace projet partagé s'ouvre uniquement après confirmation du professionnel. Il ne verra que sa conversation et les informations utiles à sa mission.", 'The shared project space opens only once the professional confirms. They will only see their own conversation and what their mission needs.', 'تُفتح مساحة المشروع المشتركة فقط بعد تأكيد المهني. لن يرى إلا محادثته والمعلومات اللازمة لمهمته.')}</span></div>
      <button class="btn btn-ink btn-block mt16" data-send>${L('Envoyer la demande', 'Send request', 'إرسال الطلب')}</button>`;
  };
  sheet({ title: `${L('Collaborer avec', 'Collaborate with', 'التعاون مع')} ${esc(b.name)}`, body: `<div id="cbody">${draw(presetProject)}</div>`, onMount: (el, close) => {
    const host = $('#cbody', el);
    on(el, 'change', '#cp', (e, s) => { host.innerHTML = draw(s.value); });
    on(el, 'click', '[data-send]', () => {
      const pid = $('#cp', el).value; const scope = [...el.querySelectorAll('input[name=scope]:checked')].map((i) => i.value);
      if (!scope.length && b.prestations?.length) { toast(L('Toutes ces prestations sont déjà couvertes.', 'All these services are already covered.', 'كل هذه الخدمات مغطاة مسبقًا.')); return; }
      api.requestCollab(pid, b.id, scope); close();
      toast(L('Demande envoyée au professionnel', 'Request sent to the professional', 'تم إرسال الطلب إلى المهني'));
    });
  } });
}

/* ---------------- Publication ---------------- */
function postPage(view, id) {
  const p = api.getPost(id); if (!p) return notFound(view, 'explorer');
  const b = api.getBusiness(p.bizId); const me = api.currentUser();
  const liked = me && p.likes.includes(me.id);
  const svc = SERVICES.find((s) => s.id === p.service);
  view.innerHTML = `<div class="page narrow">${pageHead('', { back: 'explorer', actions: favBtn('post', p.id) })}
    <article class="post">
      ${b ? `<a class="store-chip" href="#pro-${esc(b.id)}">${avatar(b.name, null, 40)}<span><b>${esc(b.name)}</b><span>${esc(api.activityLabel(b))}</span></span></a>` : ''}
      <div class="post-media ratio">${postMedia(p)}${demoTag(p, true)}${p.status !== 'approved' ? `<span class="tag tag-warn overlay-tag" style="top:44px">${L('En modération', 'Under review', 'قيد المراجعة')}</span>` : ''}</div>
      <div class="post-actions"><button class="iconbtn ${liked ? 'liked' : ''}" data-like aria-pressed="${!!liked}" aria-label="${L("J'aime", 'Like', 'إعجاب')}">${icon(liked ? 'heartFill' : 'heart')}</button><span class="t-small">${p.likes.length} ${L("j'aime", 'likes', 'إعجاب')}</span>
        <span class="t-small" style="margin-inline-start:auto">${ago(p.at)}</span></div>
      <h1 class="t-h">${esc(tx(p.title))}</h1><p class="t-body mt8">${esc(tx(p.text))}</p>
      ${svc ? `<a class="tag mt12" href="#${svc.id}">${icon(svc.icon)}${esc(tx(svc.title).replace('\n', ' '))}</a>` : ''}
      <section class="comments mt24"><h2 class="t-h">${L('Commentaires', 'Comments', 'التعليقات')} <span class="muted t-small">${p.comments.length}</span></h2>
        <div class="clist">${p.comments.length ? p.comments.map((c) => `<div class="cm">${avatar(c.name, null, 34)}<div><b>${esc(c.name)}</b> <span class="t-small">${ago(c.at)}</span><p>${esc(c.text)}</p></div></div>`).join('') : `<p class="muted">${L('Soyez le premier à commenter.', 'Be the first to comment.', 'كن أول من يعلّق.')}</p>`}</div>
        <form class="composer mt12" data-cform><label class="sr" for="cmt">${L('Votre commentaire', 'Your comment', 'تعليقك')}</label><input class="input" id="cmt" name="t" maxlength="600" placeholder="${L('Ajouter un commentaire…', 'Add a comment…', 'أضف تعليقًا…')}"><button class="iconbtn" aria-label="${L('Publier', 'Post', 'نشر')}">${icon('send', 'flip')}</button></form>
      </section></article></div>`;
  $('[data-like]', view).onclick = () => { if (!requireAuth()) return; api.toggleLike(p.id); postPage(view, id); };
  $('[data-cform]', view).onsubmit = (e) => { e.preventDefault(); if (!requireAuth()) return; const v = e.target.t.value.trim(); if (!v) return; try { api.addComment(p.id, v); postPage(view, id); } catch (er) { toast(er.message); } };
}
