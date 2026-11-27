// Parcours Business intégré (§13) et espace professionnel.
import { $, esc, on, readFile } from '../core/dom.js';
import { L, tx } from '../core/i18n.js';
import { go } from '../core/router.js';
import { date, ago, da } from '../core/format.js';
import * as api from '../data/api.js';
import { WILAYAS, wilayaName } from '../data/geo.js';
import { ACTIVITIES, TRADES, PRESTATIONS, SERVICES, PRODUCT_CATS, UNITS } from '../data/content.js';
import { PRODUCT_KINDS } from '../ui/art.js';
import { icon } from '../ui/icons.js';
import { pageHead, empty, productCard, avatar } from '../ui/components.js';
import { sheet, toast, showErrors } from '../ui/shell.js';
import { statusTag } from './profile.js';

export const meta = (r) => ({ title: r.raw === 'inscription-pro' ? L('Dossier professionnel', 'Professional file', 'الملف المهني') : L('Espace pro', 'Pro space', 'المساحة المهنية') });

export async function render(view, r) {
  const me = api.currentUser();
  if (!me) { go('connexion', { replace: true }); return; }
  if (me.role !== 'business') { view.innerHTML = `<div class="page narrow">${pageHead('', { back: 'profil' })}${empty('briefcase', L('Espace réservé aux comptes Business', 'Business accounts only', 'مخصص لحسابات الأعمال'), L('Créez un compte Business pour proposer vos services.', 'Create a Business account to offer your services.', 'أنشئ حساب أعمال لتقديم خدماتك.'))}</div>`; return; }
  const b = api.myBusiness();
  if (r.raw === 'inscription-pro' || !b) return form(view, b);
  return dashboard(view, b);
}

/* ---------------- Formulaire (§13.2) ---------------- */
function form(view, b) {
  const me = api.currentUser(); let portfolio = b?.portfolioUploads || []; let docs = b?.documents || [];
  const lastNote = b?.history?.filter((h) => h.status === 'info_requested').at(-1)?.note;
  const v = (k) => esc(b?.[k] ?? '');
  const lines = (arr) => esc((arr || []).map((x) => tx(x)).join('\n'));
  view.innerHTML = `<div class="page narrow">${pageHead(L('Votre dossier professionnel', 'Your professional file', 'ملفك المهني'), { back: 'profil', sub: L("Étape 2 sur 2. Ces informations sont enregistrées dans ASAS et examinées par l'administration. Votre profil reste masqué jusqu'à l'approbation.", 'Step 2 of 2. This information is stored in ASAS and reviewed by administration. Your profile stays hidden until approval.', 'الخطوة 2 من 2. تُحفظ هذه المعلومات في أساس وتراجعها الإدارة. يبقى ملفك مخفيًا حتى الموافقة.') })}
    <div class="steps mb24"><i class="on"></i><i class="on"></i></div>
    ${lastNote ? `<div class="note gold mb16">${icon('info')}<span><b>${L("Message de l'administration :", 'Message from administration:', 'رسالة الإدارة:')}</b> ${esc(lastNote)}</span></div>` : ''}
    <form id="bf" novalidate>
      <fieldset class="card card-pad fs"><legend>${L('Activité', 'Activity', 'النشاط')}</legend>
        <div class="field"><label for="b-name">${L("Nom de l'entreprise / activité", 'Company / trade name', 'اسم المؤسسة / النشاط')}</label><input class="input" id="b-name" name="name" value="${v('name')}" required></div>
        <div class="field"><label for="b-activity">${L("Type d'activité", 'Activity type', 'نوع النشاط')}</label><select class="select" id="b-activity" name="activity"><option value="">—</option>${Object.entries(ACTIVITIES).map(([k, t]) => `<option value="${k}" ${b?.activity === k ? 'selected' : ''}>${esc(tx(t))}</option>`).join('')}</select></div>
        <div class="field" id="tradeF" ${b?.activity === 'artisan' ? '' : 'hidden'}><label for="b-trade">${L('Métier', 'Trade', 'الحرفة')}</label><select class="select" id="b-trade" name="trade"><option value="">—</option>${Object.entries(TRADES).map(([k, t]) => `<option value="${k}" ${b?.trade === k ? 'selected' : ''}>${esc(tx(t))}</option>`).join('')}</select></div>
        <span class="label">${L('Services ASAS concernés', 'Relevant ASAS services', 'خدمات أساس المعنية')}</span>
        <div class="row wrap mt8 mb16">${SERVICES.map((s) => `<label class="chip-check"><input type="checkbox" name="domains" value="${s.id}" ${b?.domains?.includes(s.id) ? 'checked' : ''}><span>${esc(tx(s.title).replace('\n', ' '))}</span></label>`).join('')}</div>
        <span class="label">${L('Prestations que vous couvrez', 'Services you cover', 'الخدمات التي تغطيها')}</span><p class="t-small">${L('Permet à ASAS de ne pas proposer au client une prestation déjà incluse chez vous.', 'Lets ASAS avoid suggesting a service you already include.', 'يتيح لأساس عدم اقتراح خدمة تشملها أنت مسبقًا.')}</p>
        <div class="row wrap mt8 mb16">${Object.entries(PRESTATIONS).map(([k, t]) => `<label class="chip-check"><input type="checkbox" name="prestations" value="${k}" ${b?.prestations?.includes(k) ? 'checked' : ''}><span>${esc(tx(t))}</span></label>`).join('')}</div>
        <div class="field"><label for="b-desc">${L('Description', 'Description', 'الوصف')}</label><textarea class="textarea" id="b-desc" name="description" maxlength="1500">${esc(tx(b?.description))}</textarea><span class="hint">${L('Décrivez réellement votre activité : ASAS n\'invente aucune information.', 'Describe your real activity: ASAS never invents information.', 'صف نشاطك الحقيقي: أساس لا يختلق أي معلومة.')}</span></div>
        <div class="field"><label for="b-services">${L('Services proposés (un par ligne)', 'Services offered (one per line)', 'الخدمات المقدمة (واحدة في كل سطر)')}</label><textarea class="textarea" id="b-services" name="services" style="min-height:90px">${lines(b?.services)}</textarea></div>
        <div class="field"><label for="b-spec">${L('Spécialités (une par ligne)', 'Specialties (one per line)', 'التخصصات (واحدة في كل سطر)')}</label><textarea class="textarea" id="b-spec" name="specialties" style="min-height:90px">${lines(b?.specialties)}</textarea></div>
        <div class="field"><label for="b-exp">${L("Années d'expérience", 'Years of experience', 'سنوات الخبرة')}</label><input class="input" id="b-exp" name="experience" type="number" min="0" max="80" inputmode="numeric" value="${v('experience')}"></div>
      </fieldset>
      <fieldset class="card card-pad fs mt16"><legend>${L('Localisation & coordonnées', 'Location & contact', 'الموقع والاتصال')}</legend>
        <div class="field"><label for="b-wilaya">${L('Wilaya', 'Wilaya', 'الولاية')}</label><select class="select" id="b-wilaya" name="wilaya"><option value="">—</option>${WILAYAS.map((w) => `<option value="${w.code}" ${b?.wilaya === w.code ? 'selected' : ''}>${w.code} · ${esc(wilayaName(w.code))}</option>`).join('')}</select></div>
        <div class="field"><label for="b-address">${L('Adresse / localisation', 'Address / location', 'العنوان / الموقع')}</label><input class="input" id="b-address" name="address" value="${v('address')}"></div>
        <div class="field"><label for="b-phone">${L('Téléphone', 'Phone', 'الهاتف')}</label><input class="input" id="b-phone" name="phone" type="tel" inputmode="tel" value="${esc(b?.phone || me.phone || '')}"></div>
        <div class="field"><label for="b-email">${L('E-mail professionnel', 'Business email', 'البريد المهني')}</label><input class="input" id="b-email" name="email" type="email" value="${esc(b?.email || me.email)}"></div>
        <div class="field"><label for="b-other">${L('Autres contacts utiles', 'Other useful contacts', 'اتصالات أخرى مفيدة')}</label><input class="input" id="b-other" name="other" value="${v('other')}" placeholder="${L('Site web, réseaux, fixe…', 'Website, social, landline…', 'موقع، شبكات، هاتف ثابت…')}"></div>
      </fieldset>
      <fieldset class="card card-pad fs mt16"><legend>${L('Portfolio & justificatifs', 'Portfolio & documents', 'الأعمال والوثائق')}</legend>
        <span class="label">${L('Photos de réalisations (6 max.)', 'Project photos (max. 6)', 'صور الإنجازات (6 كحد أقصى)')}</span>
        <div class="uploads mt8" id="pfl"></div><label class="btn btn-soft btn-sm mt8">${icon('image')}${L('Ajouter des photos', 'Add photos', 'إضافة صور')}<input type="file" accept="image/*" multiple hidden id="pfi"></label>
        <label class="check mt8"><input type="checkbox" name="rights" ${b?.rightsDeclared ? 'checked' : ''}><span>${L("Je déclare détenir les droits d'utilisation de ces photos et autorise ASAS à les afficher après modération.", 'I declare I hold the rights to these photos and allow ASAS to display them after moderation.', 'أصرّح بامتلاك حقوق استخدام هذه الصور وأسمح لأساس بعرضها بعد المراجعة.')}</span></label>
        <span class="label mt16" style="display:block">${L('Documents justificatifs (registre de commerce, carte d\'artisan, agrément…)', 'Supporting documents (trade register, craftsman card, licence…)', 'وثائق داعمة (سجل تجاري، بطاقة حرفي، اعتماد…)')}</span>
        <div class="uploads mt8" id="dcl"></div><label class="btn btn-soft btn-sm mt8">${icon('file')}${L('Joindre des documents', 'Attach documents', 'إرفاق وثائق')}<input type="file" accept=".pdf,image/*" multiple hidden id="dci"></label>
        <p class="t-small mt8">${icon('lock', 'icon-sm')} ${L("Visibles uniquement par l'administration ASAS.", 'Visible to ASAS administration only.', 'مرئية لإدارة أساس فقط.')}</p>
        <div class="field mt16"><label for="b-extra">${L('Autres renseignements utiles à la vérification', 'Other information useful for verification', 'معلومات أخرى مفيدة للتحقق')}</label><textarea class="textarea" id="b-extra" name="extra" style="min-height:90px">${v('extra')}</textarea></div>
      </fieldset>
      <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
      <label class="check mt16"><input type="checkbox" name="consent"><span>${L("J'atteste l'exactitude de ces informations et accepte leur vérification par ASAS.", 'I certify this information is accurate and accept its verification by ASAS.', 'أشهد بصحة هذه المعلومات وأقبل تحقق أساس منها.')}</span></label>
      <button class="btn btn-ink btn-block mt16">${b ? L('Renvoyer ma candidature', 'Resubmit my application', 'إعادة إرسال طلبي') : L('Envoyer ma candidature', 'Send my application', 'إرسال طلبي')}</button>
    </form></div>`;
  const f = $('#bf', view);
  const drawUploads = () => {
    $('#pfl', view).innerHTML = portfolio.map((p, i) => `<span class="up">${p.data ? `<img src="${esc(p.data)}" alt="">` : icon('image')}<button type="button" data-rmp="${i}" aria-label="${L('Retirer', 'Remove', 'إزالة')}">${icon('close')}</button></span>`).join('');
    $('#dcl', view).innerHTML = docs.map((d, i) => `<span class="tag">${icon('file')}${esc(d.name)}<button type="button" data-rmd="${i}" aria-label="${L('Retirer', 'Remove', 'إزالة')}">×</button></span>`).join('');
  };
  drawUploads();
  $('#b-activity', view).onchange = (e) => { $('#tradeF', view).hidden = e.target.value !== 'artisan'; };
  $('#pfi', view).onchange = async (e) => { for (const file of [...e.target.files]) { if (portfolio.length >= 6) break; portfolio.push(await readFile(file, { maxW: 1200 })); } drawUploads(); e.target.value = ''; };
  $('#dci', view).onchange = async (e) => { for (const file of [...e.target.files].slice(0, 5)) { if (file.size > 10e6) { toast(L('Fichier trop lourd (10 Mo max).', 'File too large (10 MB max).', 'الملف كبير جدًا.')); continue; } docs.push(await readFile(file)); } drawUploads(); e.target.value = ''; };
  on(view, 'click', '[data-rmp]', (e, b2) => { portfolio.splice(+b2.dataset.rmp, 1); drawUploads(); });
  on(view, 'click', '[data-rmd]', (e, b2) => { docs.splice(+b2.dataset.rmd, 1); drawUploads(); });
  f.onsubmit = async (e) => {
    e.preventDefault(); const d = new FormData(f);
    try {
      await api.submitApplication({ name: d.get('name'), activity: d.get('activity'), trade: d.get('trade'), domains: d.getAll('domains'), prestations: d.getAll('prestations'), description: d.get('description'), services: d.get('services'), specialties: d.get('specialties'), experience: d.get('experience'), wilaya: d.get('wilaya'), address: d.get('address'), phone: d.get('phone'), email: d.get('email'), other: d.get('other'), extra: d.get('extra'), portfolio, documents: docs, rights: d.get('rights') === 'on', consent: d.get('consent') === 'on', honeypot: d.get('website') });
      go('espace-pro', { replace: true });
    } catch (er) { showErrors(f, er.fields || { consent: er.message }); }
  };
}

/* ---------------- Tableau de bord pro ---------------- */
const STEP = { pending: () => L("Votre candidature est en cours d'examen. Vous pouvez déjà utiliser votre compte ; votre profil, vos services et vos annonces seront visibles après approbation.", 'Your application is under review. You can already use your account; your profile, services and listings will be visible once approved.', 'طلبك قيد الدراسة. يمكنك استعمال حسابك؛ سيظهر ملفك وخدماتك وإعلاناتك بعد الموافقة.'),
  info_requested: () => L("L'administration a besoin d'informations complémentaires. Votre profil reste masqué en attendant.", 'Administration needs more information. Your profile stays hidden meanwhile.', 'تحتاج الإدارة إلى معلومات إضافية. يبقى ملفك مخفيًا في الأثناء.'),
  rejected: () => L("Votre candidature n'a pas été retenue. Vous pouvez contacter l'assistance pour en savoir plus.", 'Your application was not accepted. You can contact support to learn more.', 'لم يُقبل طلبك. يمكنك التواصل مع الدعم لمعرفة المزيد.'),
  approved: () => L('Votre profil est publié : il apparaît dans les catégories et la recherche.', 'Your profile is published: it appears in categories and search.', 'ملفك منشور: يظهر في الفئات والبحث.') };
const HIST = { pending: () => L('Candidature envoyée', 'Application sent', 'تم إرسال الطلب'), approved: () => L('Approuvée', 'Approved', 'تمت الموافقة'), rejected: () => L('Refusée', 'Declined', 'مرفوضة'), info_requested: () => L('Informations demandées', 'Information requested', 'معلومات مطلوبة') };

function dashboard(view, b) {
  const reqs = api.proRequests(); const posts = api.raw().posts.filter((p) => p.bizId === b.id);
  const isShop = b.activity === 'magasin', isPromo = b.activity === 'promoteur';
  const products = isShop ? api.raw().products.filter((p) => p.storeId === b.id) : [];
  const stale = isShop ? api.stalePrices() : [];
  const promos = isPromo ? api.raw().promotions.filter((p) => p.bizId === b.id) : [];
  const ok = b.status === 'approved';
  view.innerHTML = `<div class="page narrow">${pageHead(L('Espace pro', 'Pro space', 'المساحة المهنية'), { back: 'profil' })}
    <section class="card card-pad status-card"><div class="row between"><div class="row">${avatar(b.name, null, 52)}<div><b class="t-h">${esc(b.name)}</b><p class="t-small">${esc(api.activityLabel(b))} · ${esc(wilayaName(b.wilaya))}</p></div></div>${statusTag(b.status)}</div>
      <p class="t-body mt16">${STEP[b.status]()}</p>
      ${b.status === 'info_requested' ? `<a class="btn btn-ink mt16" href="#inscription-pro">${L('Compléter mon dossier', 'Complete my file', 'إكمال ملفي')}</a>` : ''}
      ${b.status === 'rejected' ? `<a class="btn btn-line mt16" href="#aide">${L("Contacter l'assistance", 'Contact support', 'التواصل مع الدعم')}</a>` : ''}
      ${ok ? `<a class="btn btn-line mt16" href="#pro-${esc(b.id)}">${icon('eye')}${L('Voir mon profil public', 'View my public profile', 'عرض ملفي العام')}</a>` : ''}
      <ol class="timeline mt16">${(b.history || []).filter((h) => h.by !== 'demo').map((h) => `<li><b>${HIST[h.status]?.() || h.status}</b><span class="t-small">${date(h.at, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>${h.note && h.by !== b.ownerId ? `<p class="t-small">${esc(h.note)}</p>` : ''}</li>`).join('')}</ol></section>
    ${ok ? `
    <section class="sec"><div class="sec-head"><h2>${L('Demandes de collaboration', 'Collaboration requests', 'طلبات التعاون')}</h2></div>
      ${reqs.length ? `<div class="stack">${reqs.map(({ project, collab, client }) => `<div class="card card-pad req"><div class="row between"><div><b>${esc(tx(project.title))}</b><p class="t-small">${esc(client?.name || '')} · ${ago(collab.at)}</p></div><span class="tag ${collab.status === 'confirmed' ? 'tag-ok' : collab.status === 'declined' ? 'tag-red' : 'tag-warn'}">${collab.status === 'confirmed' ? L('Confirmée', 'Confirmed', 'مؤكد') : collab.status === 'declined' ? L('Déclinée', 'Declined', 'مرفوض') : L('En attente', 'Pending', 'قيد الانتظار')}</span></div>
        <div class="row wrap mt8">${(collab.scope || []).map((k) => `<span class="tag">${esc(tx(PRESTATIONS[k]))}</span>`).join('')}</div>
        ${collab.status === 'requested' ? `<div class="row mt16"><button class="btn btn-ink btn-sm" data-acc="${esc(project.id)}">${L('Confirmer la collaboration', 'Confirm collaboration', 'تأكيد التعاون')}</button><button class="btn btn-ghost btn-sm" data-dec="${esc(project.id)}">${L('Décliner', 'Decline', 'رفض')}</button></div>` : collab.status === 'confirmed' ? `<a class="btn btn-line btn-sm mt16" href="#projet-${esc(project.id)}">${L("Ouvrir l'espace projet", 'Open project space', 'فتح مساحة المشروع')}</a>` : ''}</div>`).join('')}</div>`
        : `<p class="muted">${L('Aucune demande pour le moment.', 'No requests yet.', 'لا طلبات حاليًا.')}</p>`}</section>
    ${isShop ? `<section class="sec"><div class="sec-head"><h2>${L('Mes produits', 'My products', 'منتجاتي')}</h2><button class="link" data-addp>${icon('plus')}${L('Ajouter', 'Add', 'إضافة')}</button></div>
      ${stale.length ? `<div class="note gold mb16">${icon('clock')}<span>${stale.length} ${L('prix non confirmé(s) depuis plus de 30 jours. Confirmez-les pour rester fiable.', 'price(s) not confirmed for over 30 days. Confirm them to stay reliable.', 'سعر لم يُؤكد منذ أكثر من 30 يومًا. أكّده لتبقى موثوقًا.')}</span><button class="btn btn-ink btn-sm" data-confirm>${L('Confirmer mes prix', 'Confirm my prices', 'تأكيد أسعاري')}</button></div>` : ''}
      ${products.length ? `<div class="list group">${products.map((p) => `<button class="li" data-editp="${esc(p.id)}"><span class="tx"><b>${esc(tx(p.name))}</b><span>${p.price != null ? esc(da(p.price)) + ' / ' + esc(tx(UNITS[p.unit])) : L('Prix sur demande', 'Price on request', 'السعر عند الطلب')} · ${L('mis à jour', 'updated', 'حُدّث')} ${ago(p.updatedAt)}</span></span>${icon('edit', 'chev')}</button>`).join('')}</div>` : `<p class="muted">${L('Aucun produit.', 'No products.', 'لا منتجات.')}</p>`}</section>` : ''}
    ${isPromo ? `<section class="sec"><div class="sec-head"><h2>${L('Mes promotions', 'My developments', 'ترقياتي')}</h2></div>${promos.length ? `<div class="list group">${promos.map((p) => `<button class="li" data-inv="${esc(p.id)}"><span class="tx"><b>${esc(p.name)}</b><span>${L("Mettre à jour l'inventaire", 'Update inventory', 'تحديث المخزون')} · ${ago(p.updatedAt)}</span></span>${icon('edit', 'chev')}</button>`).join('')}</div>` : `<p class="muted">${L('Aucune promotion. Contactez ASAS pour publier votre premier projet.', 'No developments. Contact ASAS to publish your first project.', 'لا ترقيات. تواصل مع أساس لنشر مشروعك الأول.')}</p>`}</section>` : ''}
    <section class="sec"><div class="sec-head"><h2>${L('Mes publications', 'My posts', 'منشوراتي')}</h2><button class="link" data-newpost>${icon('plus')}${L('Publier', 'Post', 'نشر')}</button></div>
      ${posts.length ? `<div class="list group">${posts.map((p) => `<a class="li" href="#publication-${esc(p.id)}"><span class="tx"><b>${esc(tx(p.title))}</b><span>${ago(p.at)}</span></span><span class="tag ${p.status === 'approved' ? 'tag-ok' : p.status === 'rejected' ? 'tag-red' : 'tag-warn'}">${p.status === 'approved' ? L('Publiée', 'Published', 'منشور') : p.status === 'rejected' ? L('Non retenue', 'Not approved', 'غير مقبول') : L('En modération', 'Under review', 'قيد المراجعة')}</span></a>`).join('')}</div>` : `<p class="muted">${L('Partagez vos réalisations : elles sont vérifiées avant publication.', 'Share your work: it is reviewed before publication.', 'شارك إنجازاتك: تُراجع قبل النشر.')}</p>`}</section>` : ''}</div>`;
  on(view, 'click', '[data-acc]', (e, x) => { const c = api.respondCollab(x.dataset.acc, true); toast(L('Collaboration confirmée', 'Collaboration confirmed', 'تم تأكيد التعاون')); go('conv-' + c.id); });
  on(view, 'click', '[data-dec]', (e, x) => { api.respondCollab(x.dataset.dec, false); dashboard(view, b); });
  on(view, 'click', '[data-newpost]', () => postSheet(view, b));
  on(view, 'click', '[data-addp]', () => productSheet(view, b));
  on(view, 'click', '[data-editp]', (e, x) => productSheet(view, b, api.raw().products.find((p) => p.id === x.dataset.editp)));
  on(view, 'click', '[data-confirm]', () => { api.confirmPrices(); toast(L('Prix confirmés', 'Prices confirmed', 'تم تأكيد الأسعار')); dashboard(view, b); });
  on(view, 'click', '[data-inv]', (e, x) => inventorySheet(view, b, api.raw().promotions.find((p) => p.id === x.dataset.inv)));
}

function postSheet(view, b) {
  let img = null;
  sheet({ title: L('Nouvelle publication', 'New post', 'منشور جديد'), body: `<form id="nf" novalidate>
    <div class="field"><label for="n-title">${L('Titre', 'Title', 'العنوان')}</label><input class="input" id="n-title" name="title" maxlength="90"></div>
    <div class="field"><label for="n-text">${L('Description', 'Description', 'الوصف')}</label><textarea class="textarea" id="n-text" name="text" maxlength="800"></textarea></div>
    <div class="field"><label for="n-svc">${L('Service', 'Service', 'الخدمة')}</label><select class="select" id="n-svc" name="service">${SERVICES.map((s) => `<option value="${s.id}">${esc(tx(s.title).replace('\n', ' '))}</option>`).join('')}</select></div>
    <div id="nimg" class="uploads"></div><label class="btn btn-soft btn-sm">${icon('image')}${L('Ajouter une photo', 'Add a photo', 'إضافة صورة')}<input type="file" accept="image/*" hidden id="nfi"></label>
    <label class="check"><input type="checkbox" name="rights"><span>${L('Je détiens les droits sur cette photo.', 'I hold the rights to this photo.', 'أملك حقوق هذه الصورة.')}</span></label>
    <p class="t-small">${L('Votre publication sera visible après modération.', 'Your post will be visible after moderation.', 'سيظهر منشورك بعد المراجعة.')}</p>
    <button class="btn btn-ink btn-block mt16">${L('Soumettre', 'Submit', 'إرسال')}</button></form>`,
    onMount: (el, close) => {
      const f = $('#nf', el);
      $('#nfi', el).onchange = async (e) => { const file = e.target.files[0]; if (!file) return; img = await readFile(file); $('#nimg', el).innerHTML = `<span class="up"><img src="${esc(img.data)}" alt=""></span>`; };
      f.onsubmit = (e) => { e.preventDefault(); try { api.createPost({ title: f.title.value, text: f.text.value, service: f.service.value, img, rights: f.rights.checked }); close(); toast(L('Envoyée en modération', 'Sent for moderation', 'أرسل للمراجعة')); dashboard(view, b); } catch (er) { showErrors(f, er.fields || {}); } };
    } });
}

function productSheet(view, b, p) {
  sheet({ title: p ? L('Modifier le produit', 'Edit product', 'تعديل المنتج') : L('Nouveau produit', 'New product', 'منتج جديد'), body: `<form id="prf" novalidate>
    <div class="field"><label for="pr-name">${L('Nom du produit', 'Product name', 'اسم المنتج')}</label><input class="input" id="pr-name" name="name" value="${esc(p ? tx(p.name) : '')}"></div>
    <div class="field"><label for="pr-cat">${L('Catégorie', 'Category', 'الفئة')}</label><select class="select" id="pr-cat" name="cat">${Object.entries(PRODUCT_CATS).map(([k, c]) => `<option value="${k}" ${p?.cat === k ? 'selected' : ''}>${esc(tx(c.t))}</option>`).join('')}</select></div>
    <div class="field"><label for="pr-unit">${L('Unité de vente', 'Sales unit', 'وحدة البيع')}</label><select class="select" id="pr-unit" name="unit">${Object.entries(UNITS).map(([k, u]) => `<option value="${k}" ${p?.unit === k ? 'selected' : ''}>${esc(tx(u))}</option>`).join('')}</select></div>
    <div class="field"><label for="pr-price">${L('Prix en DA (laisser vide = « Prix sur demande »)', 'Price in DZD (empty = “Price on request”)', 'السعر بالدينار (فارغ = «السعر عند الطلب»)')}</label><input class="input" id="pr-price" name="price" inputmode="numeric" value="${p?.price ?? ''}"></div>
    <div class="field"><label for="pr-ps">${L('Statut du prix', 'Price status', 'حالة السعر')}</label><select class="select" id="pr-ps" name="priceStatus"><option value="confirmed" ${p?.priceStatus === 'confirmed' ? 'selected' : ''}>${L('Confirmé', 'Confirmed', 'مؤكد')}</option><option value="indicative" ${p?.priceStatus === 'indicative' ? 'selected' : ''}>${L('Indicatif', 'Indicative', 'تقديري')}</option></select></div>
    <div class="field"><label for="pr-del">${L('Livraison', 'Delivery', 'التوصيل')}</label><select class="select" id="pr-del" name="delivery"><option value="">${L('Non précisé', 'Not specified', 'غير محدد')}</option><option value="yes" ${p?.delivery === true ? 'selected' : ''}>${L('Incluse', 'Included', 'مشمول')}</option><option value="no" ${p?.delivery === false ? 'selected' : ''}>${L('Non incluse', 'Not included', 'غير مشمول')}</option></select></div>
    <div class="field"><label for="pr-art">${L('Visuel', 'Visual', 'الصورة')}</label><select class="select" id="pr-art" name="art">${PRODUCT_KINDS.map((k) => `<option ${p?.art === k ? 'selected' : ''}>${k}</option>`).join('')}</select></div>
    <button class="btn btn-ink btn-block">${L('Enregistrer', 'Save', 'حفظ')}</button></form>`,
    onMount: (el, close) => { const f = $('#prf', el); f.onsubmit = (e) => { e.preventDefault(); const d = Object.fromEntries(new FormData(f)); try { api.saveProduct({ ...d, id: p?.id }); close(); toast(L('Produit enregistré', 'Product saved', 'تم حفظ المنتج')); dashboard(view, b); } catch (er) { showErrors(f, er.fields || {}); } }; } });
}

function inventorySheet(view, b, p) {
  sheet({ title: p.name, body: `<form id="ivf"><p class="t-small mb16">${L('Indiquez uniquement des chiffres confirmés. Laissez le prix vide pour afficher « Prix sur demande ».', 'Enter confirmed figures only. Leave price empty to show “Price on request”.', 'أدخل أرقامًا مؤكدة فقط. اترك السعر فارغًا لعرض «السعر عند الطلب».')}</p>
    ${p.units.map((u, i) => `<fieldset class="card card-pad fs mb16"><legend>${esc(u.type)} · ${u.surface} m²</legend><div class="grid g2">
      <div class="field"><label for="iv${i}t">${L('Total', 'Total', 'المجموع')}</label><input class="input" id="iv${i}t" name="t${i}" inputmode="numeric" value="${u.total}"></div>
      <div class="field"><label for="iv${i}s">${L('Vendus', 'Sold', 'مباع')}</label><input class="input" id="iv${i}s" name="s${i}" inputmode="numeric" value="${u.sold}"></div>
      <div class="field"><label for="iv${i}r">${L('Réservés', 'Reserved', 'محجوز')}</label><input class="input" id="iv${i}r" name="r${i}" inputmode="numeric" value="${u.reserved}"></div>
      <div class="field"><label for="iv${i}p">${L('Prix (DA)', 'Price (DZD)', 'السعر (دج)')}</label><input class="input" id="iv${i}p" name="p${i}" inputmode="numeric" value="${u.price ?? ''}"></div></div></fieldset>`).join('')}
    <span data-err="form"></span><button class="btn btn-ink btn-block">${L('Mettre à jour', 'Update', 'تحديث')}</button></form>`,
    onMount: (el, close) => { const f = $('#ivf', el); f.onsubmit = (e) => { e.preventDefault(); const d = new FormData(f);
      const units = p.units.map((u, i) => ({ ...u, total: +d.get('t' + i) || 0, sold: +d.get('s' + i) || 0, reserved: +d.get('r' + i) || 0, price: d.get('p' + i) ? +d.get('p' + i) : null }));
      try { api.updateUnits(p.id, units); close(); toast(L('Inventaire mis à jour', 'Inventory updated', 'تم تحديث المخزون')); } catch (er) { showErrors(f, { form: er.message }); } }; } });
}
