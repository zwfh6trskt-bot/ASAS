// Profil personnel, paramètres (langue), aide & assistance, centre de notifications complet (§12.1, §17).
import { $, esc, on, readFile, ls } from '../core/dom.js';
import { L, tx, LANGS, getLang, setLang } from '../core/i18n.js';
import { go } from '../core/router.js';
import { CONFIG } from '../config.js';
import * as api from '../data/api.js';
import { SERVICES } from '../data/content.js';
import { icon } from '../ui/icons.js';
import { avatar, pageHead, empty } from '../ui/components.js';
import { sheet, toast, showErrors, confirmBox, notifList, wireNotif } from '../ui/shell.js';

export const meta = (r) => ({ title: { profil: L('Profil', 'Profile', 'الملف'), parametres: L('Paramètres', 'Settings', 'الإعدادات'), aide: L('Aide', 'Help', 'المساعدة'), notifications: L('Notifications', 'Notifications', 'الإشعارات') }[r.raw] });

export async function render(view, r) {
  if (r.raw === 'parametres') return settings(view);
  if (r.raw === 'aide') return help(view);
  if (r.raw === 'notifications') return allNotifs(view);
  return profile(view);
}

const li = (href, ic, t, sub = '', attrs = '') => `<${href ? `a href="#${href}"` : 'button'} class="li" ${attrs}><span class="ic">${icon(ic)}</span><span class="tx"><b>${t}</b>${sub ? `<span>${sub}</span>` : ''}</span>${icon('chevR', 'chev flip')}</${href ? 'a' : 'button'}>`;
const STATUS = { pending: () => [L('En attente de validation', 'Awaiting approval', 'في انتظار الموافقة'), 'tag-warn'], approved: () => [L('Approuvé · visible', 'Approved · visible', 'معتمد · مرئي'), 'tag-ok'], rejected: () => [L('Refusé', 'Declined', 'مرفوض'), 'tag-red'], info_requested: () => [L('Informations demandées', 'Information requested', 'معلومات مطلوبة'), 'tag-warn'] };
export const statusTag = (s) => { const [t, c] = (STATUS[s] || STATUS.pending)(); return `<span class="tag ${c}">${t}</span>`; };

function projectProgress(p) {
  if (p.service === 'renovation') { const r = p.rooms || []; return r.length ? Math.round(r.reduce((s, x) => s + (x.progress || 0), 0) / r.length) : 0; }
  if (p.service === 'construction') return Math.round(((p.chapter || 1) - 1) / 12 * 100);
  return p.moodboard?.length ? 30 : 10;
}
export { projectProgress };

function profile(view) {
  const me = api.currentUser();
  const langLabel = LANGS.find((l) => l.code === getLang()).label;
  if (!me) {
    view.innerHTML = `<div class="page narrow">
      <section class="me-hero guest">${avatar('', null, 96)}<h1 class="t-title mt16">${L('Bienvenue sur ASAS', 'Welcome to ASAS', 'مرحبًا بك في أساس')}</h1><p class="t-body">${L('Vous naviguez en invité. Tout reste consultable ; un compte permet d\'enregistrer, contacter et collaborer.', 'You are browsing as a guest. Everything stays browsable; an account lets you save, contact and collaborate.', 'أنت تتصفح كزائر. كل شيء متاح للاطلاع؛ الحساب يتيح الحفظ والتواصل والتعاون.')}</p>
      <div class="row wrap mt16" style="justify-content:center"><a class="btn btn-ink" href="#connexion">${L('Se connecter', 'Sign in', 'تسجيل الدخول')}</a><a class="btn btn-line" href="#inscription">${L('Créer un compte', 'Create an account', 'إنشاء حساب')}</a></div></section>
      <div class="group mt24">${li('parametres', 'globe', L('Langue', 'Language', 'اللغة'), langLabel)}${li('aide', 'help', L('Aide & assistance', 'Help & support', 'المساعدة والدعم'))}</div></div>`;
    return;
  }
  const b = api.myBusiness(); const projects = api.myProjects();
  view.innerHTML = `<div class="page narrow">
    <section class="me-hero">${avatar(me.name, me.avatar, 96)}
      <div class="me-tx"><h1 class="t-title">${esc(me.name)}</h1><p class="t-body">${esc(me.email)}</p><p class="t-small">${me.phone ? esc(me.phone) : L('Téléphone non renseigné', 'No phone yet', 'لم يُضف هاتف')}</p>
      <div class="row wrap mt8"><span class="tag">${me.role === 'admin' ? L('Administrateur', 'Administrator', 'مسؤول') : me.role === 'business' ? 'Business' : L('Client', 'Client', 'زبون')}</span>${me.demo ? `<span class="tag tag-demo">${L('Compte démo', 'Demo account', 'حساب تجريبي')}</span>` : ''}</div></div>
      <button class="btn btn-soft btn-sm" data-edit>${icon('edit')}${L('Modifier', 'Edit', 'تعديل')}</button></section>
    ${me.role === 'business' ? `<a class="role-banner" href="#${b ? 'espace-pro' : 'inscription-pro'}"><span class="role-ic">${icon('briefcase')}</span><span><b>${b ? esc(b.name) : L('Compléter mon dossier professionnel', 'Complete my professional file', 'أكمل ملفي المهني')}</b>${b ? statusTag(b.status) : `<span class="t-small">${L('Étape 2 sur 2', 'Step 2 of 2', 'الخطوة 2 من 2')}</span>`}</span>${icon('chevR', 'chev flip')}</a>` : ''}
    ${me.role === 'admin' ? `<a class="role-banner" href="#admin"><span class="role-ic">${icon('shield')}</span><span><b>${L('Administration ASAS', 'ASAS administration', 'إدارة أساس')}</b><span class="t-small">${api.stats().pending} ${L('candidature(s) en attente', 'pending application(s)', 'طلب(ات) قيد الانتظار')}</span></span>${icon('chevR', 'chev flip')}</a>` : ''}
    ${me.role !== 'admin' ? `<section class="sec"><div class="sec-head"><h2>${L('Mes projets', 'My projects', 'مشاريعي')}</h2><button class="link" data-new>${icon('plus')}${L('Nouveau', 'New', 'جديد')}</button></div>
      ${projects.length ? `<div class="stack">${projects.map((p) => { const s = SERVICES.find((x) => x.id === p.service); const pg = projectProgress(p); return `<a class="proj-row" href="#projet-${esc(p.id)}"><span class="ic">${icon(s?.icon || 'route')}</span><span class="tx"><b>${esc(tx(p.title))}</b><span class="t-small">${esc(tx(s?.title).replace('\n', ' '))} · ${p.collabs?.filter((c) => c.status === 'confirmed').length || 0} ${L('professionnel(s)', 'professional(s)', 'مهني(ون)')}</span><span class="bar mt8"><i style="width:${pg}%"></i></span></span><b class="t-num">${pg}%</b></a>`; }).join('')}</div>`
        : `<div class="card card-pad center"><p class="t-body">${L('Votre histoire commence par un projet.', 'Your story starts with a project.', 'حكايتك تبدأ بمشروع.')}</p><button class="btn btn-ink mt12" data-new>${L('Démarrer un projet', 'Start a project', 'ابدأ مشروعًا')}</button></div>`}</section>` : ''}
    <section class="sec"><div class="group">
      ${li('notifications', 'bell', L('Notifications', 'Notifications', 'الإشعارات'), `${api.unreadCount()} ${L('non lue(s)', 'unread', 'غير مقروءة')}`)}
      ${li('parametres', 'gear', L('Paramètres', 'Settings', 'الإعدادات'), `${L('Langue', 'Language', 'اللغة')} · ${langLabel}`)}
      ${li('aide', 'help', L('Aide & assistance', 'Help & support', 'المساعدة والدعم'))}
      ${li(null, 'logout', L('Se déconnecter', 'Sign out', 'تسجيل الخروج'), '', 'data-logout')}</div></section>
    ${CONFIG.demo && !api.isRemote() ? `<p class="center mt24"><button class="btn btn-ghost btn-sm" data-reset>${L('Réinitialiser les données de démonstration', 'Reset demo data', 'إعادة تعيين البيانات التجريبية')}</button></p>` : ''}</div>`;
  $('[data-edit]', view).onclick = () => editProfile(view);
  view.querySelectorAll('[data-new]').forEach((b) => (b.onclick = newProject));
  $('[data-logout]', view).onclick = async () => { if (await confirmBox({ title: L('Se déconnecter ?', 'Sign out?', 'تسجيل الخروج؟'), text: L('Vous pourrez continuer à explorer en invité.', 'You can keep exploring as a guest.', 'يمكنك مواصلة الاستكشاف كزائر.'), ok: L('Se déconnecter', 'Sign out', 'تسجيل الخروج') })) { api.logout(); go('accueil'); } };
  $('[data-reset]', view)?.addEventListener('click', async () => { if (await confirmBox({ title: L('Réinitialiser ?', 'Reset?', 'إعادة التعيين؟'), text: L('Les données de démonstration et vos ajouts dans ce navigateur seront effacés.', 'Demo data and your additions in this browser will be erased.', 'سيتم حذف البيانات التجريبية وإضافاتك في هذا المتصفح.'), ok: L('Réinitialiser', 'Reset', 'إعادة التعيين'), danger: true })) { await api.resetDemo(); go('accueil'); } });
}

export function newProject() {
  sheet({ title: L('Quelle histoire commencez-vous ?', 'Which story are you starting?', 'أي حكاية تبدأ؟'), body: `<div class="list">
    ${li('construction-histoire', 'helmet', L('Construire ma maison', 'Build my house', 'بناء منزلي'), L('Du terrain aux clés', 'From plot to keys', 'من الأرض إلى المفاتيح'))}
    ${li('renovation-nouveau', 'roller', L('Rénover un espace', 'Renovate a space', 'ترميم مساحة'), L('Complète ou pièce par pièce', 'Full or room by room', 'كاملة أو غرفة بغرفة'))}
    ${li('decoration', 'sofa', L('Décorer mon univers', 'Decorate my space', 'تزيين عالمي'), L('Choisir un style', 'Choose a style', 'اختيار نمط'))}</div>`, onMount: (el, close) => el.querySelectorAll('a').forEach((a) => a.addEventListener('click', close)) });
}

function editProfile(view) {
  const me = api.currentUser(); let photo = me.avatar;
  sheet({ title: L('Informations personnelles', 'Personal information', 'المعلومات الشخصية'), body: `<form id="pf" novalidate>
    <div class="row mb16"><span id="pav">${avatar(me.name, photo, 72)}</span><div class="stack" style="gap:6px"><label class="btn btn-soft btn-sm">${icon('image')}${L('Changer la photo', 'Change photo', 'تغيير الصورة')}<input type="file" accept="image/*" hidden id="pphoto"></label>${photo ? `<button type="button" class="btn btn-ghost btn-sm" data-rmphoto>${L('Retirer la photo', 'Remove photo', 'إزالة الصورة')}</button>` : `<span class="t-small">${L('Facultatif', 'Optional', 'اختياري')}</span>`}</div></div>
    <div class="field"><label for="p-name">${L('Nom', 'Name', 'الاسم')}</label><input class="input" id="p-name" name="name" value="${esc(me.name)}" autocomplete="name"></div>
    <div class="field"><label for="p-email">${L('E-mail', 'Email', 'البريد الإلكتروني')}</label><input class="input" id="p-email" name="email" type="email" value="${esc(me.email)}" autocomplete="email"></div>
    <div class="field"><label for="p-phone">${L('Téléphone', 'Phone', 'الهاتف')}</label><input class="input" id="p-phone" name="phone" type="tel" value="${esc(me.phone || '')}" autocomplete="tel"></div>
    <button class="btn btn-ink btn-block mt8">${L('Enregistrer', 'Save', 'حفظ')}</button></form>`,
    onMount: (el, close) => {
      const f = $('#pf', el);
      $('#pphoto', el).onchange = async (e) => { const file = e.target.files[0]; if (!file) return; const r = await readFile(file, { maxW: 400 }); photo = r.data; $('#pav', el).innerHTML = avatar(me.name, photo, 72); };
      $('[data-rmphoto]', el)?.addEventListener('click', () => { photo = null; $('#pav', el).innerHTML = avatar(me.name, null, 72); });
      f.onsubmit = (e) => { e.preventDefault(); try { api.updateMe({ name: f.name.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim() || null, avatar: photo }); close(); toast(L('Profil mis à jour', 'Profile updated', 'تم تحديث الملف')); profile(view); } catch (er) { showErrors(f, er.fields || {}); } };
    } });
}

function settings(view) {
  const banners = ls.get('asas.banners', true);
  view.innerHTML = `<div class="page narrow">${pageHead(L('Paramètres', 'Settings', 'الإعدادات'), { back: 'profil' })}
    <section><h2 class="t-h mb8">${L('Langue', 'Language', 'اللغة')}</h2><div class="group" role="radiogroup">${LANGS.map((l) => `<label class="li lang-li"><span class="tx"><b lang="${l.code}">${l.label}</b><span>${l.code === 'ar' ? L('Interface de droite à gauche', 'Right-to-left interface', 'واجهة من اليمين إلى اليسار') : ''}</span></span><span class="check" style="padding:0;min-height:0"><input type="radio" name="lang" value="${l.code}" ${getLang() === l.code ? 'checked' : ''}></span></label>`).join('')}</div>
      <p class="t-small mt8">${L('La langue choisie est mémorisée sur cet appareil.', 'The chosen language is remembered on this device.', 'تُحفظ اللغة المختارة على هذا الجهاز.')}</p></section>
    <section class="sec"><h2 class="t-h mb8">${L('Notifications', 'Notifications', 'الإشعارات')}</h2><div class="group"><label class="row-switch"><span>${L('Bannières en haut de l\'écran', 'Banners at the top of the screen', 'لافتات أعلى الشاشة')}</span><span class="switch"><input type="checkbox" id="sbn" ${banners ? 'checked' : ''}></span></label></div></section>
    <section class="sec"><h2 class="t-h mb8">${L('Confidentialité', 'Privacy', 'الخصوصية')}</h2><div class="note">${icon('shield')}<span>${L('Vos coordonnées ne sont partagées qu\'avec les professionnels que vous contactez. Les documents des candidatures Business ne sont visibles que par l\'administration ASAS.', 'Your details are only shared with professionals you contact. Business application documents are only visible to ASAS administration.', 'لا تُشارك بياناتك إلا مع المهنيين الذين تتواصل معهم. وثائق طلبات الأعمال لا تراها إلا إدارة أساس.')}</span></div></section></div>`;
  on(view, 'change', 'input[name=lang]', (e, i) => { setLang(i.value); toast(L('Langue mise à jour', 'Language updated', 'تم تحديث اللغة')); });
  $('#sbn', view).onchange = (e) => ls.set('asas.banners', e.target.checked);
}

function help(view) {
  const me = api.currentUser();
  const faq = [
    [L('ASAS vend-il des produits ou des logements ?', 'Does ASAS sell products or homes?', 'هل يبيع أساس منتجات أو مساكن؟'), L("Non. ASAS met en relation : prix, disponibilités et ventes restent gérés par les magasins, professionnels et promoteurs.", 'No. ASAS connects people: prices, availability and sales are handled by stores, professionals and developers.', 'لا. أساس يربط الناس: الأسعار والتوفر والبيع يديرها المتاجر والمهنيون والمرقّون.')],
    [L('Comment un professionnel est-il vérifié ?', 'How is a professional verified?', 'كيف يتم التحقق من المهني؟'), L("Chaque candidature Business est examinée par l'administration. Le profil n'apparaît qu'après approbation.", 'Each Business application is reviewed by administration. The profile only appears once approved.', 'تُراجع الإدارة كل طلب أعمال. لا يظهر الملف إلا بعد الموافقة.')],
    [L('Qui voit mes échanges de projet ?', 'Who sees my project conversations?', 'من يرى محادثات مشروعي؟'), L('Chaque professionnel ne voit que sa propre conversation et les éléments utiles à sa mission.', 'Each professional only sees their own conversation and what their mission needs.', 'كل مهني يرى محادثته فقط وما تحتاجه مهمته.')],
    [L('Les démarches affichées sont-elles une garantie juridique ?', 'Are the procedures shown legally binding?', 'هل الإجراءات المعروضة ضمان قانوني؟'), L("Non. Elles sont indicatives et doivent être confirmées auprès de votre APC et des professionnels compétents.", 'No. They are indicative and must be confirmed with your municipality and qualified professionals.', 'لا. هي إرشادية ويجب تأكيدها لدى بلديتك والمهنيين المختصين.')],
  ];
  view.innerHTML = `<div class="page narrow">${pageHead(L('Aide & assistance', 'Help & support', 'المساعدة والدعم'), { back: 'profil' })}
    <div class="faq">${faq.map(([q, a]) => `<details class="card"><summary>${q}${icon('chevD')}</summary><p class="t-body">${a}</p></details>`).join('')}</div>
    <section class="sec"><h2 class="t-h">${L("Écrire à l'assistance", 'Write to support', 'راسل الدعم')}</h2><p class="t-small mt8">${L('Votre message est transmis par notre service sécurisé, sans quitter ASAS.', 'Your message is sent through our secure service, without leaving ASAS.', 'تُرسل رسالتك عبر خدمتنا الآمنة دون مغادرة أساس.')}</p>
      <form class="card card-pad mt16" id="hf" novalidate>
        ${me ? '' : `<div class="field"><label for="h-email">${L('Votre e-mail', 'Your email', 'بريدك')}</label><input class="input" id="h-email" name="email" type="email" autocomplete="email"></div>`}
        <div class="field"><label for="h-subject">${L('Objet', 'Subject', 'الموضوع')}</label><input class="input" id="h-subject" name="subject" maxlength="120"></div>
        <div class="field"><label for="h-message">${L('Message', 'Message', 'الرسالة')}</label><textarea class="textarea" id="h-message" name="message" maxlength="3000"></textarea></div>
        <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
        <button class="btn btn-ink btn-block">${L('Envoyer', 'Send', 'إرسال')}</button></form></section></div>`;
  const f = $('#hf', view);
  f.onsubmit = async (e) => { e.preventDefault(); try { await api.sendSupport({ subject: f.subject.value, message: f.message.value, email: f.email?.value, honeypot: f.website.value }); f.reset(); toast(L("Message transmis à l'assistance", 'Message sent to support', 'تم إرسال الرسالة إلى الدعم')); } catch (er) { showErrors(f, er.fields || {}); } };
}

function allNotifs(view) {
  const draw = () => {
    const list = api.notifications();
    view.innerHTML = `<div class="page narrow">${pageHead(L('Notifications', 'Notifications', 'الإشعارات'), { back: 'profil', actions: list.length ? `<div class="row"><button class="btn btn-ghost btn-sm" data-all>${L('Tout lu', 'All read', 'الكل مقروء')}</button><button class="btn btn-ghost btn-sm" data-clearall>${L('Effacer', 'Clear', 'مسح')}</button></div>` : '' })}<div class="card card-pad">${notifList(list)}</div></div>`;
    $('[data-all]', view)?.addEventListener('click', () => { api.markAllRead(); draw(); });
    $('[data-clearall]', view)?.addEventListener('click', async () => { if (await confirmBox({ title: L('Effacer toutes les notifications ?', 'Clear all notifications?', 'مسح كل الإشعارات؟'), text: '', ok: L('Effacer', 'Clear', 'مسح'), danger: true })) { api.clearAll(); draw(); } });
  };
  draw(); wireNotif(view, draw);
}
