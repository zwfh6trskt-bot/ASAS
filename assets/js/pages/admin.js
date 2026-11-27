// Administration ASAS (§14, §15) : file des candidatures, décisions, notifications, e-mails, modération.
import { $, esc, on } from '../core/dom.js';
import { L, tx } from '../core/i18n.js';
import { go } from '../core/router.js';
import { date, ago } from '../core/format.js';
import * as api from '../data/api.js';
import { wilayaName } from '../data/geo.js';
import { ACTIVITIES, TRADES, PRESTATIONS, SERVICES } from '../data/content.js';
import { icon } from '../ui/icons.js';
import { pageHead, empty, avatar, kv, postMedia } from '../ui/components.js';
import { sheet, toast, showErrors } from '../ui/shell.js';
import { statusTag } from './profile.js';

export const meta = { title: L('Administration', 'Administration', 'الإدارة') };
let tab = 'apps'; let filter = 'pending';

export async function render(view, r) {
  const me = api.currentUser();
  if (me?.role !== 'admin') { view.innerHTML = `<div class="page narrow">${pageHead('', { back: 'profil' })}${empty('lock', L('Accès réservé', 'Restricted access', 'دخول مقيد'), L('Cet espace est réservé aux administrateurs autorisés.', 'This area is for authorised administrators only.', 'هذه المساحة مخصصة للمسؤولين المرخّصين فقط.'))}</div>`; return; }
  if (r.param) return detail(view, r.param);
  const s = api.stats();
  const TABS = [['apps', L('Candidatures', 'Applications', 'الطلبات'), s.pending + s.info], ['mod', L('Modération', 'Moderation', 'المراجعة'), s.posts], ['mail', L('E-mails', 'Emails', 'البريد'), null], ['log', L("Journal d'envoi", 'Send log', 'سجل الإرسال'), null]];
  let body = '';
  if (tab === 'apps') {
    const list = api.listApplications(filter);
    const F = [['pending', L('En attente', 'Pending', 'قيد الانتظار'), s.pending], ['info_requested', L('Infos demandées', 'Info requested', 'معلومات مطلوبة'), s.info], ['approved', L('Approuvées', 'Approved', 'مقبولة'), null], ['rejected', L('Refusées', 'Declined', 'مرفوضة'), null], ['all', L('Toutes', 'All', 'الكل'), null]];
    body = `<div class="chips">${F.map(([k, t, n]) => `<button class="chip" data-f="${k}" aria-pressed="${filter === k}">${t}${n ? ` <span class="n">${n}</span>` : ''}</button>`).join('')}</div>
      <div class="mt16">${list.length ? `<div class="group">${list.map((b) => `<a class="li" href="#admin-${esc(b.id)}">${avatar(b.name, null, 44)}<span class="tx"><b>${esc(b.name)}</b><span>${esc(b.trade ? tx(TRADES[b.trade]) : tx(ACTIVITIES[b.activity]))} · ${esc(wilayaName(b.wilaya))} · ${ago(b.submittedAt || b.createdAt)}</span></span>${statusTag(b.status)}</a>`).join('')}</div>` : empty('checkCircle', L('Rien à traiter', 'Nothing to process', 'لا شيء للمعالجة'), L('Aucune candidature dans cette file.', 'No applications in this queue.', 'لا طلبات في هذه القائمة.'))}</div>`;
  } else if (tab === 'mod') {
    const posts = api.pendingPosts();
    body = posts.length ? `<div class="stack">${posts.map((p) => `<div class="card mod"><div class="ratio" style="aspect-ratio:16/9">${postMedia(p)}</div><div class="card-pad"><b>${esc(tx(p.title))}</b><p class="t-small">${esc(api.nameOf(p.bizId))} · ${ago(p.at)} · ${p.rightsDeclared ? L('Droits déclarés', 'Rights declared', 'الحقوق مصرّح بها') : L('Droits non déclarés', 'Rights not declared', 'الحقوق غير مصرّح بها')}</p><p class="t-body mt8">${esc(tx(p.text))}</p>
      <div class="row mt16"><button class="btn btn-ink btn-sm" data-ok="${esc(p.id)}">${L('Publier', 'Publish', 'نشر')}</button><button class="btn btn-danger btn-sm" data-ko="${esc(p.id)}">${L('Refuser', 'Reject', 'رفض')}</button></div></div></div>`).join('')}</div>`
      : empty('image', L('Aucun contenu en attente', 'No pending content', 'لا محتوى قيد الانتظار'), L('Les publications des professionnels apparaissent ici avant publication.', 'Professional posts appear here before publication.', 'تظهر منشورات المهنيين هنا قبل النشر.'));
  } else if (tab === 'mail') {
    const st = api.getSettings();
    body = `<form class="card card-pad" id="mf" novalidate><p class="t-body mb16">${L("Trois adresses prévues pour ASAS. Elles peuvent pointer temporairement vers la même boîte, puis être remplacées ici sans modifier le code.", 'Three addresses planned for ASAS. They can temporarily point to the same inbox, then be replaced here without code changes.', 'ثلاثة عناوين مخططة لأساس. يمكن توجيهها مؤقتًا إلى نفس الصندوق ثم استبدالها هنا دون تعديل الكود.')}</p>
      ${[['contact', L('Contact général', 'General contact', 'الاتصال العام'), 'contact@asas.dz'], ['admin', L('Administration & candidatures Business', 'Administration & Business applications', 'الإدارة وطلبات الأعمال'), 'admin@asas.dz'], ['support', L('Assistance & problèmes signalés', 'Support & reported issues', 'الدعم والمشاكل المبلّغ عنها'), 'support@asas.dz']].map(([k, t, def]) => `<div class="field"><label for="m-${k}">${t}</label><input class="input" id="m-${k}" name="${k}" type="email" value="${esc(st.emails[k])}"><span class="hint">${L('Adresse prévue :', 'Planned address:', 'العنوان المخطط:')} ${def}</span></div>`).join('')}
      <label class="row-switch"><span>${L('Envoi réel activé (domaine vérifié côté serveur)', 'Live sending enabled (domain verified server-side)', 'الإرسال الفعلي مفعّل (نطاق موثق على الخادم)')}</span><span class="switch"><input type="checkbox" name="active" ${st.emailsActive ? 'checked' : ''}></span></label>
      <div class="note mt8">${icon('lock')}<span>${L("Les identifiants d'envoi ne sont jamais stockés dans l'application : ils sont configurés comme secrets du service backend.", 'Sending credentials are never stored in the app: they are configured as backend service secrets.', 'لا تُخزن بيانات الإرسال في التطبيق أبدًا: تُضبط كأسرار في خدمة الخادم.')}</span></div>
      <button class="btn btn-ink btn-block mt16">${L('Enregistrer', 'Save', 'حفظ')}</button></form>`;
  } else {
    const ob = api.outbox();
    body = ob.length ? `<div class="group">${ob.map((m) => `<button class="li" data-mail="${esc(m.id)}"><span class="ic">${icon('mail')}</span><span class="tx"><b>${esc(m.subject)}</b><span>${esc(m.to)} · ${ago(m.at)}</span></span><span class="tag ${m.status === 'simulated' ? 'tag-demo' : 'tag-ok'}">${m.status === 'simulated' ? L('Simulé', 'Simulated', 'محاكاة') : L('En file', 'Queued', 'في الانتظار')}</span></button>`).join('')}</div>`
      : empty('mail', L("Aucun envoi", 'Nothing sent', 'لا إرسال'), L('Les e-mails générés par ASAS (candidatures, décisions, assistance) apparaissent ici.', 'Emails generated by ASAS (applications, decisions, support) appear here.', 'تظهر هنا الرسائل التي ينشئها أساس.'));
  }
  view.innerHTML = `<div class="page">${pageHead(L('Administration', 'Administration', 'الإدارة'), { back: 'profil', sub: L('Simple, lisible, essentiel.', 'Simple, legible, essential.', 'بسيطة وواضحة وأساسية.') })}
    <div class="admin-kpis">${[[s.pending, L('En attente', 'Pending', 'قيد الانتظار')], [s.info, L('Infos demandées', 'Info requested', 'معلومات مطلوبة')], [s.approved, L('Approuvés', 'Approved', 'مقبول')], [s.posts, L('À modérer', 'To moderate', 'للمراجعة')]].map(([n, t]) => `<div class="kpi"><b class="t-num">${n}</b><span>${t}</span></div>`).join('')}</div>
    <div class="tabs mt16" role="tablist">${TABS.map(([k, t, n]) => `<button role="tab" data-tab="${k}" aria-selected="${tab === k}">${t}${n ? ` · ${n}` : ''}</button>`).join('')}</div>
    <div class="mt16">${body}</div></div>`;
  on(view, 'click', '[data-tab]', (e, b) => { tab = b.dataset.tab; render(view, r); });
  on(view, 'click', '[data-f]', (e, b) => { filter = b.dataset.f; render(view, r); });
  on(view, 'click', '[data-ok]', (e, b) => { api.moderatePost(b.dataset.ok, true); toast(L('Publication validée', 'Post approved', 'تم قبول المنشور')); render(view, r); });
  on(view, 'click', '[data-ko]', (e, b) => { api.moderatePost(b.dataset.ko, false); render(view, r); });
  on(view, 'click', '[data-mail]', (e, b) => { const m = api.outbox().find((x) => x.id === b.dataset.mail); sheet({ title: L('E-mail', 'Email', 'بريد'), body: `${kv([[L('À', 'To', 'إلى'), m.to], [L('Objet', 'Subject', 'الموضوع'), m.subject], [L('Date', 'Date', 'التاريخ'), date(m.at, { dateStyle: 'medium', timeStyle: 'short' })]])}<pre class="mail-body">${esc(m.body)}</pre>` }); });
  const mf = $('#mf', view);
  if (mf) mf.onsubmit = (e) => { e.preventDefault(); try { api.saveEmails({ contact: mf.contact.value, admin: mf.admin.value, support: mf.support.value, active: mf.active.checked }); toast(L('Adresses enregistrées', 'Addresses saved', 'تم حفظ العناوين')); } catch (er) { showErrors(mf, er.fields || {}); } };
}

const HIST = { pending: () => L('Candidature reçue', 'Application received', 'تم استلام الطلب'), approved: () => L('Approuvée', 'Approved', 'تمت الموافقة'), rejected: () => L('Refusée', 'Declined', 'مرفوضة'), info_requested: () => L('Informations demandées', 'Information requested', 'معلومات مطلوبة') };

function detail(view, id) {
  const b = api.getApplication(id);
  if (!b) { view.innerHTML = `<div class="page narrow">${pageHead('', { back: 'admin' })}${empty('info', L('Candidature introuvable', 'Application not found', 'الطلب غير موجود'), '')}</div>`; return; }
  const owner = api.raw().users.find((u) => u.id === b.ownerId);
  view.innerHTML = `<div class="page narrow">${pageHead(esc(b.name), { back: 'admin', sub: `${esc(b.trade ? tx(TRADES[b.trade]) : tx(ACTIVITIES[b.activity]))} · ${esc(wilayaName(b.wilaya))}` , actions: statusTag(b.status) })}
    <section class="card card-pad">${kv([
      [L('Responsable', 'Contact person', 'المسؤول'), owner?.name], [L('E-mail du compte', 'Account email', 'بريد الحساب'), owner?.email], [L('E-mail professionnel', 'Business email', 'البريد المهني'), b.email], [L('Téléphone', 'Phone', 'الهاتف'), b.phone],
      [L('Adresse', 'Address', 'العنوان'), b.address], [L('Autres contacts', 'Other contacts', 'اتصالات أخرى'), b.other], [L('Expérience', 'Experience', 'الخبرة'), b.experience != null ? `${b.experience} ${L('ans', 'years', 'سنة')}` : null],
      [L('Reçue le', 'Received on', 'استُلم في'), date(b.submittedAt || b.createdAt, { dateStyle: 'medium', timeStyle: 'short' })], [L('Décision', 'Decision', 'القرار'), b.decidedAt ? date(b.decidedAt, { dateStyle: 'medium', timeStyle: 'short' }) : null]])}</section>
    <section class="pro-sec"><h2>${L('Description', 'Description', 'الوصف')}</h2><p class="t-body">${esc(tx(b.description))}</p></section>
    <section class="pro-sec"><h2>${L('Services & spécialités', 'Services & specialties', 'الخدمات والتخصصات')}</h2><div class="row wrap">${[...(b.services || []), ...(b.specialties || [])].map((s) => `<span class="chip">${esc(tx(s))}</span>`).join('') || '—'}</div>
      <div class="row wrap mt12">${(b.domains || []).map((d) => `<span class="tag">${esc(tx(SERVICES.find((s) => s.id === d)?.title).replace('\n', ' '))}</span>`).join('')}${(b.prestations || []).map((k) => `<span class="tag">${esc(tx(PRESTATIONS[k]))}</span>`).join('')}</div></section>
    ${b.extra ? `<section class="pro-sec"><h2>${L('Autres renseignements', 'Other information', 'معلومات أخرى')}</h2><p class="t-body">${esc(b.extra)}</p></section>` : ''}
    <section class="pro-sec"><h2>${L('Portfolio', 'Portfolio', 'الأعمال')}</h2>${b.portfolioUploads?.length ? `<div class="uploads">${b.portfolioUploads.map((p) => `<span class="up big">${p.data ? `<img src="${esc(p.data)}" alt="">` : icon('image')}</span>`).join('')}</div><p class="t-small mt8">${b.rightsDeclared ? L('Droits d\'utilisation déclarés par le professionnel.', 'Usage rights declared by the professional.', 'حقوق الاستخدام مصرّح بها من المهني.') : L('Droits non déclarés.', 'Rights not declared.', 'الحقوق غير مصرّح بها.')}</p>` : `<p class="muted">—</p>`}</section>
    <section class="pro-sec"><h2>${L('Documents reçus', 'Documents received', 'الوثائق المستلمة')}</h2>${b.documents?.length ? `<div class="stack">${b.documents.map((d, i) => `<button class="li" data-doc="${i}"><span class="ic">${icon('file')}</span><span class="tx"><b>${esc(d.name)}</b><span>${Math.round((d.size || 0) / 1024)} Ko${d.data ? '' : ` · ${L('aperçu indisponible (démo)', 'preview unavailable (demo)', 'المعاينة غير متاحة (تجريبي)')}`}</span></span>${icon('eye', 'chev')}</button>`).join('')}</div>` : `<p class="muted">—</p>`}</section>
    <section class="pro-sec"><h2>${L('Historique', 'History', 'السجل')}</h2><ol class="timeline">${b.history.map((h) => `<li><b>${HIST[h.status]?.() || h.status}</b><span class="t-small">${date(h.at, { dateStyle: 'medium', timeStyle: 'short' })} · ${esc(h.by === 'system' || h.by === 'demo' ? 'ASAS' : api.nameOf(h.by))}</span>${h.note && !['submitted', 'resubmitted'].includes(h.note) ? `<p class="t-small">${esc(h.note)}</p>` : ''}</li>`).join('')}</ol></section>
    <section class="card card-pad decide"><h2 class="t-h">${L('Décision', 'Decision', 'القرار')}</h2>
      <form id="df" novalidate><div class="field mt12"><label for="d-msg">${L('Message au professionnel (obligatoire pour refus ou demande d\'informations)', 'Message to the professional (required for decline or info request)', 'رسالة للمهني (إلزامية للرفض أو طلب المعلومات)')}</label><textarea class="textarea" id="d-msg" name="message" maxlength="1000"></textarea></div>
      <div class="row wrap"><button type="button" class="btn btn-ink" data-d="approved">${icon('check')}${L('Approuver', 'Approve', 'موافقة')}</button><button type="button" class="btn btn-line" data-d="info_requested">${icon('info')}${L('Demander des informations', 'Request information', 'طلب معلومات')}</button><button type="button" class="btn btn-danger" data-d="rejected">${L('Refuser', 'Decline', 'رفض')}</button></div>
      <p class="t-small mt12">${L("L'entreprise est notifiée dans ASAS et par e-mail à chaque décision. La visibilité publique n'est activée qu'après approbation.", 'The company is notified in ASAS and by email on every decision. Public visibility is only enabled after approval.', 'تُبلّغ المؤسسة في أساس وعبر البريد عند كل قرار. لا تُفعّل الرؤية العامة إلا بعد الموافقة.')}</p></form></section></div>`;
  const f = $('#df', view);
  on(view, 'click', '[data-d]', async (e, btn) => { try { await api.decide(b.id, btn.dataset.d, f.message.value); toast(L('Décision enregistrée et notifiée', 'Decision saved and notified', 'تم حفظ القرار والإبلاغ')); go('admin'); } catch (er) { showErrors(f, er.fields || {}); } });
  on(view, 'click', '[data-doc]', (e, btn) => { const d = b.documents[+btn.dataset.doc]; sheet({ title: d.name, body: d.data ? (d.type?.startsWith('image') ? `<img src="${esc(d.data)}" alt="" style="border-radius:14px">` : `<p class="t-body">${L('Document PDF reçu.', 'PDF document received.', 'تم استلام وثيقة PDF.')}</p><a class="btn btn-line mt12" href="${esc(d.data)}" target="_blank" rel="noopener">${L('Ouvrir', 'Open', 'فتح')}</a>`) : `<p class="t-body">${L('Fichier de démonstration : aucun contenu.', 'Demo file: no content.', 'ملف تجريبي: بلا محتوى.')}</p>` }); });
}
