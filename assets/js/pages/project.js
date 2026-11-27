// Espace projet (§8.3, §9.2, §16) : équipe, conversations séparées, budget, avancement, calendrier, documents.
import { $, esc, on, uid, readFile } from '../core/dom.js';
import { L, tx } from '../core/i18n.js';
import { go } from '../core/router.js';
import { da, centimes, date, ago } from '../core/format.js';
import * as api from '../data/api.js';
import { wilayaName } from '../data/geo.js';
import { CHAPTERS, FORMULAS, PRESTATIONS, ROOMS, WORKS, STYLES, SERVICES } from '../data/content.js';
import { icon } from '../ui/icons.js';
import { pageHead, avatar, empty, productCard, proCard, pic, demoTag } from '../ui/components.js';
import { sheet, toast, confirmBox, showErrors } from '../ui/shell.js';
import { roadmap, stTag } from './construction.js';
import { projectProgress } from './profile.js';

export const meta = { title: L('Projet', 'Project', 'المشروع'), tab: 'profil' };
let roomSel = null;

export async function render(view, r) {
  if (!api.currentUser()) { go('connexion', { replace: true }); return; }
  const res = api.getProject(r.param);
  if (!res) { view.innerHTML = `<div class="page narrow">${pageHead('', { back: 'profil' })}${empty('lock', L('Projet inaccessible', 'Project unavailable', 'المشروع غير متاح'), L("Ce projet n'existe pas ou ne vous est pas partagé.", 'This project does not exist or is not shared with you.', 'هذا المشروع غير موجود أو غير مشترك معك.'))}</div>`; return; }
  if (res.role === 'pro') return proView(view, res);
  draw(view, res.project);
}

/* --------- Vue limitée du professionnel : uniquement sa mission --------- */
function proView(view, { project: p, collab }) {
  const conv = api.conversations().find((c) => c.projectId === p.id);
  const client = api.raw().users.find((u) => u.id === p.ownerId);
  view.innerHTML = `<div class="page narrow">${pageHead(esc(tx(p.title)), { back: 'espace-pro', sub: `${L('Client', 'Client', 'الزبون')} · ${esc(client?.name || '')}` })}
    <div class="note">${icon('lock')}<span>${L('Vous voyez uniquement les informations nécessaires à votre mission. Les autres intervenants, le budget et les échanges privés du client ne vous sont pas visibles.', 'You only see what your mission needs. Other parties, the budget and the client\'s private exchanges are hidden from you.', 'ترى فقط ما تحتاجه مهمتك. المتدخلون الآخرون والميزانية والمحادثات الخاصة غير مرئية لك.')}</span></div>
    <section class="pro-sec"><h2>${L('Votre mission', 'Your mission', 'مهمتك')}</h2><div class="row wrap">${(collab.scope || []).map((k) => `<span class="tag">${esc(tx(PRESTATIONS[k]))}</span>`).join('')}</div></section>
    ${p.service === 'construction' ? `<section class="pro-sec"><h2>${L('Étape du projet', 'Project stage', 'مرحلة المشروع')}</h2><p class="t-body">${L('Chapitre', 'Chapter', 'الفصل')} ${p.chapter || 1} · ${esc(tx(CHAPTERS[(p.chapter || 1) - 1].title))}</p></section>` : ''}
    ${p.service === 'renovation' ? `<section class="pro-sec"><h2>${L('Espaces', 'Spaces', 'المساحات')}</h2><div class="row wrap">${(p.rooms || []).map((r) => `<span class="chip">${esc(r.label)}</span>`).join('')}</div></section>` : ''}
    ${conv ? `<a class="btn btn-ink btn-block mt24" href="#conv-${esc(conv.id)}">${icon('chat')}${L('Ouvrir la conversation', 'Open conversation', 'فتح المحادثة')}</a>` : ''}</div>`;
}

/* --------- Vue propriétaire --------- */
function head(p) {
  const s = SERVICES.find((x) => x.id === p.service); const pg = projectProgress(p);
  return `${pageHead('', { back: 'profil', actions: `<button class="iconbtn glass" data-more aria-label="${L('Options', 'Options', 'خيارات')}">${icon('more')}</button>` })}
    <header class="pj-head"><div class="ring" style="--p:${pg}" data-v="${pg}%"></div><div><span class="kicker">${esc(tx(s?.title).replace('\n', ' '))}${p.formula ? ` · ${esc(tx(FORMULAS[p.formula - 1].title))}` : ''}</span><h1 class="t-title">${esc(tx(p.title))}</h1><div class="row wrap mt8">${demoTag(p)}<span class="t-small">${L('Créé', 'Created', 'أُنشئ')} ${ago(p.createdAt)}</span></div></div></header>`;
}

function team(p) {
  const collabs = p.collabs || [];
  const convs = api.conversations().filter((c) => c.projectId === p.id);
  return `<section class="pro-sec"><div class="sec-head"><h2>${L('Équipe', 'Team', 'الفريق')}</h2>${p.service !== 'decoration' ? `<button class="link" data-addpro>${icon('plus')}${L('Ajouter', 'Add', 'إضافة')}</button>` : ''}</div>
    ${collabs.length ? `<div class="stack">${collabs.map((c) => { const b = api.raw().businesses.find((x) => x.id === c.bizId); const conv = convs.find((x) => x.bizId === c.bizId);
      return `<div class="member">${avatar(b?.name, null, 48)}<span class="tx"><b>${esc(b?.name || '')}</b><span class="row wrap">${(c.scope || []).slice(0, 4).map((k) => `<span class="tag">${esc(tx(PRESTATIONS[k]))}</span>`).join('')}</span></span>
        ${c.status === 'confirmed' && conv ? `<a class="btn btn-soft btn-sm" href="#conv-${esc(conv.id)}">${icon('chat')}</a>` : `<span class="tag ${c.status === 'declined' ? 'tag-red' : 'tag-warn'}">${c.status === 'declined' ? L('Déclinée', 'Declined', 'مرفوض') : L('En attente', 'Pending', 'قيد الانتظار')}</span>`}</div>`; }).join('')}</div>
      <p class="t-small mt8">${L('Une conversation distincte par professionnel, ouverte après confirmation. Chacun ne voit que sa mission.', 'One separate conversation per professional, opened once confirmed. Each only sees their own mission.', 'محادثة منفصلة لكل مهني تُفتح بعد التأكيد. كل واحد يرى مهمته فقط.')}</p>`
      : `<p class="muted">${L('Aucun professionnel pour le moment.', 'No professional yet.', 'لا مهنيين حاليًا.')}</p>`}</section>`;
}

function budget(p, { total, spent, rows }) {
  const pct = total ? Math.min(100, Math.round(spent / total * 100)) : 0;
  return `<section class="pro-sec"><div class="sec-head"><h2>${L('Budget', 'Budget', 'الميزانية')}</h2><button class="link" data-exp>${icon('plus')}${L('Dépense', 'Expense', 'مصروف')}</button></div>
    <div class="budget card card-pad"><div class="row between"><div><span class="t-small">${L('Dépensé', 'Spent', 'المصروف')}</span><b class="t-title t-num">${esc(da(spent))}</b><span class="t-small">${esc(centimes(spent))}</span></div>
      <div style="text-align:end"><span class="t-small">${L('Budget prévu', 'Planned budget', 'الميزانية المتوقعة')}</span><button class="b-total" data-budget><b class="t-h t-num">${total ? esc(da(total)) : L('À définir', 'To be set', 'للتحديد')}</b>${icon('edit', 'icon-sm')}</button></div></div>
      <div class="bar mt16" style="height:8px"><i style="width:${pct}%;${pct > 95 ? 'background:var(--red)' : ''}"></i></div>
      ${total ? `<p class="t-small mt8">${L('Reste', 'Remaining', 'المتبقي')} ${esc(da(Math.max(0, total - spent)))}</p>` : ''}</div>
    ${rows.length ? `<div class="list mt12">${rows.map((e) => `<div class="li"><span class="ic">${icon(e.extra ? 'alert' : 'wallet')}</span><span class="tx"><b>${esc(tx(e.label))}</b><span>${date(e.at)}${e.room ? ' · ' + esc(e.room) : ''}${e.extra ? ' · ' + L('Supplémentaire', 'Extra', 'إضافي') : ''}</span></span><b class="t-num nowrap">${esc(da(e.amount))}</b></div>`).join('')}</div>` : ''}</section>`;
}

function calendar(p) {
  const ms = (p.milestones || []).slice().sort((a, b) => a.at - b.at);
  return `<section class="pro-sec"><div class="sec-head"><h2>${L('Calendrier', 'Calendar', 'الرزنامة')}</h2><button class="link" data-ms>${icon('plus')}${L('Étape', 'Milestone', 'مرحلة')}</button></div>
    ${ms.length ? `<ol class="timeline">${ms.map((m) => `<li class="${m.at < Date.now() ? 'past' : ''}"><b>${esc(m.label)}</b><span class="t-small">${date(m.at, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}</span></li>`).join('')}</ol>` : `<p class="muted">${L('Ajoutez vos rendez-vous et échéances.', 'Add your appointments and deadlines.', 'أضف مواعيدك وآجالك.')}</p>`}</section>`;
}
function docs(p) {
  return `<section class="pro-sec"><div class="sec-head"><h2>${L('Documents', 'Documents', 'الوثائق')}</h2><label class="link" style="cursor:pointer">${icon('plus')}${L('Ajouter', 'Add', 'إضافة')}<input type="file" hidden id="pdoc" multiple accept="image/*,.pdf,.dwg,.doc,.docx,.xls,.xlsx"></label></div>
    ${(p.docs || []).length ? `<div class="list">${p.docs.map((d) => `<div class="li"><span class="ic">${icon(d.type?.startsWith('image') ? 'image' : 'file')}</span><span class="tx"><b>${esc(d.name)}</b><span>${Math.round((d.size || 0) / 1024)} Ko · ${date(d.at)}</span></span></div>`).join('')}</div>` : `<p class="muted">${L('Plans, devis, titres de propriété, photos… gardés au même endroit.', 'Plans, quotes, deeds, photos… kept in one place.', 'مخططات، عروض، سندات، صور… في مكان واحد.')}</p>`}</section>`;
}

function draw(view, p) {
  let body = '';
  if (p.service === 'construction') {
    const rm = roadmap(p.answers || { included: [] }); const cur = p.chapter || rm.current || 1; const ch = CHAPTERS[cur - 1];
    const spent = (p.expenses || []).reduce((s, e) => s + e.amount, 0);
    body = `<div class="pj-cols"><div class="pj-main"><section class="card card-pad now-card mt16"><span class="kicker">${L('Chapitre en cours', 'Current chapter', 'الفصل الحالي')} · ${cur} / 12</span><h2 class="t-title">${esc(tx(ch.title))}</h2><p class="t-body mt8">${esc(tx(ch.story))}</p>
        <div class="dots mt16">${CHAPTERS.map((c) => `<a href="#chapitre-${c.id}" class="${c.id < cur ? 'done' : c.id === cur ? 'cur' : ''}" title="${esc(tx(c.title))}"></a>`).join('')}</div>
        <div class="row wrap mt16"><a class="btn btn-line btn-sm" href="#chapitre-${cur}">${L('Lire le chapitre', 'Read the chapter', 'اقرأ الفصل')}</a>${cur < 12 ? `<button class="btn btn-ink btn-sm" data-advance>${L('Chapitre terminé', 'Chapter done', 'انتهى الفصل')} ${icon('arrowR', 'flip')}</button>` : `<span class="tag tag-ok">${icon('key')}${L('Clés remises', 'Keys handed over', 'تم تسليم المفاتيح')}</span>`}</div></section>
      <section class="pro-sec"><h2>${L('Votre histoire, chapitre par chapitre', 'Your story, chapter by chapter', 'حكايتك فصلًا بفصل')}</h2><ol class="road">${CHAPTERS.map((c) => `<li class="road-i ${c.id < cur ? 'done' : c.id === cur ? 'cur' : 'later'}"><span class="road-dot">${c.id < cur ? icon('check') : c.id}</span><a href="#chapitre-${c.id}"><b>${esc(tx(c.title))}</b>${stTag(c.id < cur ? 'done' : c.id === cur ? 'now' : 'later')}</a></li>`).join('')}</ol></section>
      </div><aside class="pj-side">${team(p)}${budget(p, { total: p.budget, spent, rows: (p.expenses || []).slice().reverse() })}${calendar(p)}${docs(p)}</aside></div>`;
  } else if (p.service === 'renovation') {
    const rooms = p.rooms || []; if (!rooms.find((r) => r.id === roomSel)) roomSel = rooms[0]?.id;
    const room = rooms.find((r) => r.id === roomSel);
    const total = rooms.reduce((s, r) => s + (r.budget || 0), 0) || p.budget || 0;
    const allExp = rooms.flatMap((r) => (r.expenses || []).map((e) => ({ ...e, room: r.label }))).concat(p.expenses || []).sort((a, b) => b.at - a.at);
    const spent = allExp.reduce((s, e) => s + e.amount, 0);
    const prodFor = (w) => ({ plomberie: ['plomberie', 'sanitaires'], electricite: ['electricite', 'luminaires'], carrelage: ['carrelage'], peinture: ['peinture'], menuiserie: ['portes', 'fenetres'], equipements: ['cuisines', 'sanitaires'], etancheite: ['etancheite'], deco: ['decoration', 'mobilier', 'luminaires'], faux_plafond: ['platre'], demolition: [] }[w] || []);
    const mats = room ? api.listProducts().filter((x) => room.works.some((w) => prodFor(w).includes(x.sub))).slice(0, 6) : [];
    body = `<div class="pj-cols"><div class="pj-main"><section class="grid g2 mt16 reno-sum"><div class="card card-pad"><span class="t-small">${L('Avancement global', 'Overall progress', 'التقدم الإجمالي')}</span><b class="t-title t-num">${projectProgress(p)} %</b><div class="bar mt8"><i style="width:${projectProgress(p)}%"></i></div></div>
      <div class="card card-pad"><span class="t-small">${L('Budget global', 'Overall budget', 'الميزانية الإجمالية')}</span><b class="t-title t-num">${esc(da(spent))}</b><span class="t-small">${L('sur', 'of', 'من')} ${total ? esc(da(total)) : L('à définir', 'to be set', 'للتحديد')}</span></div></section>
      <section class="pro-sec"><div class="sec-head"><h2>${L('Espaces', 'Spaces', 'المساحات')}</h2><button class="link" data-addroom>${icon('plus')}${L('Ajouter', 'Add', 'إضافة')}</button></div>
        <div class="rooms-row">${rooms.map((r) => `<button class="room-tab ${r.id === roomSel ? 'on' : ''}" data-room="${r.id}"><span>${icon(ROOMS.find((x) => x.id === r.type)?.icon || 'house')}</span><b>${esc(r.label)}</b><span class="mini-bar"><i style="width:${r.progress || 0}%"></i></span><span class="t-small">${r.progress || 0} % · ${esc(da((r.expenses || []).reduce((s, e) => s + e.amount, 0)))}</span></button>`).join('')}</div>
        ${room ? `<div class="card card-pad mt16 room-card"><div class="row between"><h3 class="t-h">${esc(room.label)}</h3><button class="iconbtn" data-rmroom="${room.id}" aria-label="${L('Retirer cet espace', 'Remove this space', 'إزالة هذه المساحة')}">${icon('trash')}</button></div>
          <span class="label mt12" style="display:block">${L('Travaux', 'Works', 'الأشغال')}</span>
          <div class="checklist">${room.works.map((w) => `<label class="check"><input type="checkbox" data-wdone="${w}" ${(room.done || []).includes(w) ? 'checked' : ''}><span>${esc(tx(WORKS.find((x) => x.id === w)?.t))}</span></label>`).join('')}</div>
          <button class="btn btn-ghost btn-sm" data-editworks>${icon('edit')}${L('Modifier les travaux', 'Edit works', 'تعديل الأشغال')}</button>
          <div class="field mt16"><label for="rp">${L('Avancement de cet espace', 'Progress of this space', 'تقدم هذه المساحة')} · <b id="rpv">${room.progress || 0} %</b></label><input type="range" class="range" id="rp" min="0" max="100" step="5" value="${room.progress || 0}"></div>
          <div class="grid g2"><div class="field"><label for="rb">${L('Budget de l\'espace (DA)', 'Space budget (DZD)', 'ميزانية المساحة (دج)')}</label><input class="input" id="rb" inputmode="numeric" value="${room.budget ?? ''}"></div>
            <div class="field"><span class="label">${L('Dépensé', 'Spent', 'المصروف')}</span><b class="t-h t-num" style="padding-top:12px">${esc(da((room.expenses || []).reduce((s, e) => s + e.amount, 0)))}</b></div></div>
          <button class="btn btn-soft btn-sm" data-exp="${room.id}">${icon('plus')}${L('Ajouter une dépense', 'Add an expense', 'إضافة مصروف')}</button>
          <span class="label mt16" style="display:block">${L('Professionnels de cet espace', 'Professionals for this space', 'مهنيو هذه المساحة')}</span>
          <div class="row wrap mt8">${(room.pros || []).map((bid) => `<span class="chip">${esc(api.nameOf(bid))}</span>`).join('') || `<span class="muted t-small">${L('Aucun', 'None', 'لا أحد')}</span>`}<button class="chip" data-assign="${room.id}">${icon('plus')}${L('Assigner', 'Assign', 'تعيين')}</button></div>
          ${mats.length ? `<span class="label mt16" style="display:block">${L('Matériaux utiles chez les magasins ASAS', 'Useful materials from ASAS stores', 'مواد مفيدة من متاجر أساس')}</span><div class="pgrid mt8">${mats.map(productCard).join('')}</div>` : ''}</div>` : ''}</section>
      </div><aside class="pj-side">${team(p)}${budget(p, { total, spent, rows: allExp })}${calendar(p)}${docs(p)}</aside></div>`;
  } else {
    const styles = (p.moodboard || []).map((id) => STYLES.find((s) => s.id === id)).filter(Boolean);
    const prods = [...new Map(styles.flatMap((s) => api.listProducts({ style: s.id })).map((x) => [x.id, x])).values()];
    body = `<section class="pro-sec"><h2>${L('Espace', 'Space', 'المساحة')}</h2><p class="t-body">${esc(tx(p.space))}</p></section>
      <section class="pro-sec"><div class="sec-head"><h2>${L('Mon moodboard', 'My mood board', 'لوحة إلهامي')}</h2><a class="link" href="#decoration">${icon('plus')}${L('Explorer', 'Explore', 'استكشف')}</a></div>
        ${styles.length ? `<div class="mood">${styles.map((s) => `<a class="mood-i" href="#style-${s.id}">${pic('style-' + s.id)}<span><b>${esc(tx(s.name))}</b><span class="palette mini">${s.palette.map((c) => `<i style="background:${c}"></i>`).join('')}</span></span></a>`).join('')}</div>` : `<p class="muted">${L('Ajoutez des styles depuis les galeries.', 'Add styles from the galleries.', 'أضف أنماطًا من المعارض.')}</p>`}</section>
      ${prods.length ? `<section class="pro-sec"><h2>${L('Pièces assorties', 'Matching pieces', 'قطع متناسقة')}</h2><div class="pgrid">${prods.slice(0, 9).map(productCard).join('')}</div></section>` : ''}
      <section class="pro-sec"><h2>${L('Pour le concrétiser', 'To make it real', 'لتحقيقه')}</h2><div class="progrid">${api.listBusinesses({ domain: 'decoration', excludeShops: true }).slice(0, 3).map(proCard).join('')}</div></section>`;
  }
  view.innerHTML = `<div class="page project ${p.service === 'decoration' ? 'narrow' : ''}">${head(p)}${body}</div>`;
  wire(view, p);
}

function wire(view, p) {
  const re = () => draw(view, api.getProject(p.id).project);
  const save = (patch) => { api.updateProject(p.id, patch); re(); };
  $('[data-more]', view).onclick = () => sheet({ title: L('Options du projet', 'Project options', 'خيارات المشروع'), body: `<div class="list"><button class="li" data-rename><span class="ic">${icon('edit')}</span><span class="tx"><b>${L('Renommer', 'Rename', 'إعادة التسمية')}</b></span></button><button class="li" data-del><span class="ic" style="color:var(--red)">${icon('trash')}</span><span class="tx"><b style="color:var(--red)">${L('Supprimer le projet', 'Delete project', 'حذف المشروع')}</b></span></button></div>`,
    onMount: (el, close) => {
      $('[data-rename]', el).onclick = () => { close(); setTimeout(() => sheet({ title: L('Renommer', 'Rename', 'إعادة التسمية'), body: `<form id="rn"><div class="field"><label for="rnn">${L('Titre', 'Title', 'العنوان')}</label><input class="input" id="rnn" value="${esc(tx(p.title))}" maxlength="80"></div><button class="btn btn-ink btn-block">${L('Enregistrer', 'Save', 'حفظ')}</button></form>`, onMount: (e2, c2) => { $('#rn', e2).onsubmit = (ev) => { ev.preventDefault(); const v = $('#rnn', e2).value.trim(); if (!v) return; c2(); save({ title: { fr: v, en: v, ar: v } }); }; } }), 450); };
      $('[data-del]', el).onclick = async () => { close(); await new Promise((r) => setTimeout(r, 450)); if (await confirmBox({ title: L('Supprimer ce projet ?', 'Delete this project?', 'حذف هذا المشروع؟'), text: L('Le projet et ses conversations seront supprimés.', 'The project and its conversations will be deleted.', 'سيتم حذف المشروع ومحادثاته.'), ok: L('Supprimer', 'Delete', 'حذف'), danger: true })) { api.deleteProject(p.id); toast(L('Projet supprimé', 'Project deleted', 'تم حذف المشروع')); go('profil'); } };
    } });
  $('[data-advance]', view)?.addEventListener('click', () => { save({ chapter: Math.min(12, (p.chapter || 1) + 1) }); toast(L('Nouvelle page de votre histoire', 'A new page of your story', 'صفحة جديدة من حكايتك')); });
  $('[data-budget]', view)?.addEventListener('click', () => amountSheet(L('Budget prévu (DA)', 'Planned budget (DZD)', 'الميزانية المتوقعة (دج)'), p.budget, (v) => save({ budget: v })));
  on(view, 'click', '[data-exp]', (e, b) => expenseSheet(p, b.dataset.exp || null, re));
  on(view, 'click', '[data-ms]', () => sheet({ title: L('Nouvelle étape', 'New milestone', 'مرحلة جديدة'), body: `<form id="msf" novalidate><div class="field"><label for="msl">${L('Intitulé', 'Label', 'العنوان')}</label><input class="input" id="msl" name="label" maxlength="80" placeholder="${L('Visite de chantier, dépôt du permis…', 'Site visit, permit filing…', 'زيارة الورشة، إيداع الرخصة…')}"></div><div class="field"><label for="msd">${L('Date', 'Date', 'التاريخ')}</label><input class="input" id="msd" name="date" type="date"></div><button class="btn btn-ink btn-block">${L('Ajouter', 'Add', 'إضافة')}</button></form>`,
    onMount: (el, close) => { const f = $('#msf', el); f.onsubmit = (ev) => { ev.preventDefault(); if (!f.label.value.trim() || !f.date.value) return showErrors(f, { [!f.label.value.trim() ? 'label' : 'date']: L('Champ requis.', 'Required.', 'مطلوب.') }); close(); save({ milestones: [...(p.milestones || []), { id: uid('ms'), label: f.label.value.trim(), at: new Date(f.date.value).getTime() }] }); }; } }));
  $('#pdoc', view)?.addEventListener('change', async (e) => { const add = []; for (const f of [...e.target.files].slice(0, 5)) { const r = await readFile(f, { maxW: 1200 }); add.push({ name: r.name, size: r.size, type: r.type, at: Date.now() }); } save({ docs: [...(p.docs || []), ...add] }); toast(L('Documents ajoutés', 'Documents added', 'تمت إضافة الوثائق')); });
  on(view, 'click', '[data-addpro]', () => addPro(p, re));
  // Rénovation
  on(view, 'click', '[data-room]', (e, b) => { roomSel = b.dataset.room; re(); });
  const room = (p.rooms || []).find((r) => r.id === roomSel);
  const saveRoom = (patch, rerender = true) => { const rooms = p.rooms.map((r) => (r.id === roomSel ? { ...r, ...patch } : r)); api.updateProject(p.id, { rooms }); p.rooms = rooms; if (rerender) re(); };
  on(view, 'change', '[data-wdone]', () => { const done = [...view.querySelectorAll('[data-wdone]:checked')].map((i) => i.dataset.wdone); const auto = room.works.length ? Math.round(done.length / room.works.length * 100) : 0; saveRoom({ done, progress: Math.max(room.progress || 0, auto) }); });
  $('#rp', view)?.addEventListener('input', (e) => { $('#rpv', view).textContent = e.target.value + ' %'; });
  $('#rp', view)?.addEventListener('change', (e) => saveRoom({ progress: +e.target.value }));
  $('#rb', view)?.addEventListener('change', (e) => { const v = parseInt(e.target.value.replace(/\D/g, ''), 10); saveRoom({ budget: isNaN(v) ? null : v }); });
  on(view, 'click', '[data-rmroom]', async () => { if (await confirmBox({ title: L('Retirer cet espace ?', 'Remove this space?', 'إزالة هذه المساحة؟'), text: esc(room.label), ok: L('Retirer', 'Remove', 'إزالة'), danger: true })) { const rooms = p.rooms.filter((r) => r.id !== roomSel); roomSel = rooms[0]?.id; save({ rooms }); } });
  on(view, 'click', '[data-editworks]', () => sheet({ title: esc(room.label), body: `<div class="row wrap">${WORKS.map((w) => `<button class="chip" data-w="${w.id}" aria-pressed="${room.works.includes(w.id)}">${esc(tx(w.t))}</button>`).join('')}</div><button class="btn btn-ink btn-block mt24" data-okw>${L('Valider', 'Done', 'تأكيد')}</button>`,
    onMount: (el, close) => { const sel = new Set(room.works); on(el, 'click', '[data-w]', (e2, b) => { sel.has(b.dataset.w) ? sel.delete(b.dataset.w) : sel.add(b.dataset.w); b.setAttribute('aria-pressed', sel.has(b.dataset.w)); }); $('[data-okw]', el).onclick = () => { close(); saveRoom({ works: [...sel], done: (room.done || []).filter((x) => sel.has(x)) }); }; } }));
  on(view, 'click', '[data-addroom]', () => sheet({ title: L('Ajouter un espace', 'Add a space', 'إضافة مساحة'), body: `<div class="room-pick">${ROOMS.map((r) => `<button class="room-opt" data-nr="${r.id}">${icon(r.icon)}<b>${esc(tx(r.t))}</b></button>`).join('')}</div>`,
    onMount: (el, close) => on(el, 'click', '[data-nr]', (e2, b) => { const t = b.dataset.nr; const nr = { id: uid('r'), type: t, label: tx(ROOMS.find((x) => x.id === t).t), works: [], budget: null, expenses: [], progress: 0, pros: [] }; close(); roomSel = nr.id; save({ rooms: [...(p.rooms || []), nr] }); }) }));
  on(view, 'click', '[data-assign]', () => { const conf = (p.collabs || []).filter((c) => c.status !== 'declined');
    sheet({ title: L('Assigner un professionnel', 'Assign a professional', 'تعيين مهني'), body: conf.length ? `<div class="list">${conf.map((c) => `<label class="check"><input type="checkbox" value="${c.bizId}" ${(room.pros || []).includes(c.bizId) ? 'checked' : ''}><span>${esc(api.nameOf(c.bizId))}</span></label>`).join('')}</div><button class="btn btn-ink btn-block mt16" data-oka>${L('Valider', 'Done', 'تأكيد')}</button>` : `<p class="t-body">${L("Ajoutez d'abord un professionnel à l'équipe du projet.", 'First add a professional to the project team.', 'أضف أولًا مهنيًا إلى فريق المشروع.')}</p>`,
      onMount: (el, close) => $('[data-oka]', el)?.addEventListener('click', () => { const pros = [...el.querySelectorAll('input:checked')].map((i) => i.value); close(); saveRoom({ pros }); }) }); });
}

function amountSheet(title, val, cb) {
  sheet({ title, body: `<form id="am"><div class="field"><label for="amv">${title}</label><input class="input" id="amv" inputmode="numeric" value="${val ?? ''}"><span class="hint" id="amc">${val ? esc(centimes(val)) : ''}</span></div><button class="btn btn-ink btn-block">${L('Enregistrer', 'Save', 'حفظ')}</button></form>`,
    onMount: (el, close) => { const i = $('#amv', el); i.oninput = () => { const v = +i.value.replace(/\D/g, ''); $('#amc', el).textContent = v ? centimes(v) : ''; }; $('#am', el).onsubmit = (e) => { e.preventDefault(); const v = parseInt(i.value.replace(/\D/g, ''), 10); close(); cb(isNaN(v) ? null : v); }; } });
}

function expenseSheet(p, roomId, re) {
  sheet({ title: L('Nouvelle dépense', 'New expense', 'مصروف جديد'), body: `<form id="ex" novalidate>
    <div class="field"><label for="exl">${L('Intitulé', 'Label', 'العنوان')}</label><input class="input" id="exl" name="label" maxlength="80"></div>
    <div class="field"><label for="exa">${L('Montant (DA)', 'Amount (DZD)', 'المبلغ (دج)')}</label><input class="input" id="exa" name="amount" inputmode="numeric"><span class="hint" id="exc"></span></div>
    <label class="check"><input type="checkbox" name="extra"><span>${L('Dépense supplémentaire (hors devis initial)', 'Extra cost (outside initial quote)', 'مصروف إضافي (خارج العرض الأولي)')}</span></label>
    <button class="btn btn-ink btn-block mt8">${L('Ajouter', 'Add', 'إضافة')}</button></form>`,
    onMount: (el, close) => { const f = $('#ex', el); f.amount.oninput = () => { const v = +f.amount.value.replace(/\D/g, ''); $('#exc', el).textContent = v ? centimes(v) : ''; };
      f.onsubmit = (e) => { e.preventDefault(); const amount = parseInt(f.amount.value.replace(/\D/g, ''), 10);
        const errs = {}; if (!f.label.value.trim()) errs.label = L('Intitulé requis.', 'Label required.', 'العنوان مطلوب.'); if (!amount || amount <= 0) errs.amount = L('Montant invalide.', 'Invalid amount.', 'مبلغ غير صالح.'); if (Object.keys(errs).length) return showErrors(f, errs);
        const exp = { id: uid('e'), label: f.label.value.trim(), amount, extra: f.extra.checked, at: Date.now() };
        if (roomId) { const rooms = p.rooms.map((r) => (r.id === roomId ? { ...r, expenses: [...(r.expenses || []), exp] } : r)); api.updateProject(p.id, { rooms }); }
        else api.updateProject(p.id, { expenses: [...(p.expenses || []), exp] });
        close(); toast(L('Dépense ajoutée', 'Expense added', 'تمت إضافة المصروف')); re(); }; } });
}

// Ajout d'un professionnel : jamais une prestation déjà couverte (§8.2).
function addPro(p, re) {
  const covered = api.coveredPrestations(p);
  const needed = p.service === 'construction' ? roadmap(p.answers || { included: [] }).need.filter((k) => !covered.has(k)) : [...new Set((p.rooms || []).flatMap((r) => r.works.map((w) => WORKS.find((x) => x.id === w)?.prest)).filter(Boolean))].filter((k) => !covered.has(k));
  const inTeam = new Set((p.collabs || []).filter((c) => c.status !== 'declined').map((c) => c.bizId));
  const cands = api.listBusinesses({ excludeShops: true, domain: p.service }).filter((b) => !inTeam.has(b.id)).map((b) => ({ b, fit: (b.prestations || []).filter((k) => needed.includes(k)) })).filter((x) => x.fit.length).sort((a, b) => b.fit.length - a.fit.length);
  sheet({ title: L('Ajouter un professionnel', 'Add a professional', 'إضافة مهني'), body: `${covered.size ? `<div class="note mb16">${icon('checkCircle')}<span>${L('Déjà couvert dans ce projet :', 'Already covered in this project:', 'مغطى في هذا المشروع:')} ${[...covered].map((k) => esc(tx(PRESTATIONS[k]))).join(' · ')}</span></div>` : ''}
    ${cands.length ? `<div class="list">${cands.map(({ b, fit }) => `<div class="li">${avatar(b.name, null, 44)}<span class="tx"><b>${esc(b.name)}</b><span>${esc(api.activityLabel(b))} · ${esc(wilayaName(b.wilaya))}</span><span class="row wrap mt8">${fit.map((k) => `<span class="tag">${esc(tx(PRESTATIONS[k]))}</span>`).join('')}</span></span><button class="btn btn-soft btn-sm" data-req="${b.id}" data-fit="${fit.join(',')}">${L('Demander', 'Request', 'طلب')}</button></div>`).join('')}</div>`
      : `<p class="t-body">${L('Toutes les prestations nécessaires sont déjà couvertes ou aucun professionnel approuvé ne correspond.', 'All needed services are already covered, or no approved professional matches.', 'كل الخدمات اللازمة مغطاة أو لا يوجد مهني معتمد مطابق.')}</p>`}`,
    onMount: (el, close) => on(el, 'click', '[data-req]', (e, b) => { api.requestCollab(p.id, b.dataset.req, b.dataset.fit.split(',')); close(); toast(L('Demande envoyée', 'Request sent', 'تم إرسال الطلب')); re(); }) });
}
