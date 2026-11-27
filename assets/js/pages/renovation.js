// Service 2 — « L'histoire de transformer un espace existant » (§9) : complète ou pièce par pièce.
import { $, esc, on, uid } from '../core/dom.js';
import { L, tx } from '../core/i18n.js';
import { go } from '../core/router.js';
import { da, centimes } from '../core/format.js';
import * as api from '../data/api.js';
import { WILAYAS, wilayaName } from '../data/geo.js';
import { ROOMS, WORKS, FORMULAS } from '../data/content.js';
import { icon } from '../ui/icons.js';
import { pic, pageHead } from '../ui/components.js';
import { requireAuth, showErrors } from '../ui/shell.js';

export const meta = { title: L('Rénovation', 'Renovation', 'الترميم') };
const W = { step: 0, scope: null, property: null, wilaya: '', rooms: [], formula: 1 };

export async function render(view, r) {
  if (r.raw === 'renovation-nouveau') return wizard(view);
  cover(view);
}

function cover(view) {
  view.innerHTML = `<div class="page reno">${pageHead('', { back: 'accueil' })}
    <section class="reno-hero">
      <div class="ba" id="ba" style="--x:52%"><span class="ba-after">${pic('svc-decoration', L('Après', 'After', 'بعد'), true)}</span><span class="ba-before">${pic('svc-renovation', L('Avant', 'Before', 'قبل'), true)}</span>
        <span class="ba-line"><span class="ba-knob glass">${icon('chevL')}${icon('chevR')}</span></span><span class="ba-l ba-l1">${L('Avant', 'Before', 'قبل')}</span><span class="ba-l ba-l2">${L('Après', 'After', 'بعد')}</span>
        <input type="range" min="0" max="100" value="52" aria-label="${L('Comparer avant et après', 'Compare before and after', 'قارن قبل وبعد')}"><span class="illus-note">${L('Illustrations', 'Illustrations', 'رسوم توضيحية')}</span></div>
      <div class="reno-tx"><span class="kicker">${L('Rénovation', 'Renovation', 'الترميم')}</span><h1 class="t-display">${L("L'histoire de transformer", 'The story of transforming', 'حكاية تحويل')}<br><b>${L('un espace existant', 'an existing space', 'مساحة قائمة')}</b></h1>
        <p class="t-body">${L("Tout refaire, ou commencer par une seule pièce. Chaque espace devient un chapitre avec ses travaux, ses artisans, son budget et son avancement.", 'Redo everything, or start with a single room. Each space becomes a chapter with its works, craftsmen, budget and progress.', 'أعد كل شيء، أو ابدأ بغرفة واحدة. تصبح كل مساحة فصلًا بأشغالها وحرفييها وميزانيتها وتقدمها.')}</p></div></section>
    <section class="sec"><div class="grid g2 scope-pick">
      <a class="scope-card" href="#renovation-nouveau" data-scope="full"><span class="role-ic">${icon('house')}</span><b>${L('Rénovation complète', 'Full renovation', 'ترميم كامل')}</b><span>${L("Un logement ou un local entier, repensé d'un bout à l'autre.", 'A whole home or premises, rethought end to end.', 'مسكن أو محل كامل يُعاد التفكير فيه بالكامل.')}</span></a>
      <a class="scope-card" href="#renovation-nouveau" data-scope="partial"><span class="role-ic">${icon('grid')}</span><b>${L('Pièce par pièce', 'Room by room', 'غرفة بغرفة')}</b><span>${L('Une ou plusieurs pièces dans un même projet.', 'One or more rooms in one project.', 'غرفة أو أكثر في مشروع واحد.')}</span></a></div></section>
    <section class="sec"><div class="sec-head"><h2>${L('Les espaces', 'The spaces', 'المساحات')}</h2></div><div class="room-strip">${ROOMS.map((r) => `<span class="room-pill">${icon(r.icon)}${esc(tx(r.t))}</span>`).join('')}</div></section>
    <section class="sec"><div class="sec-head"><h2>${L('Cinq façons de mener vos travaux', 'Five ways to run your works', 'خمس طرق لإدارة أشغالك')}</h2></div>
      <div class="formulas">${FORMULAS.map((f) => `<a class="formula ${f.featured ? 'featured' : ''}" href="#renovation-nouveau" data-f="${f.id}"><span class="f-n">${f.id}</span><span class="f-ic">${icon(f.icon)}</span><b>${esc(tx(f.title))}</b><span>${esc(tx(f.sub))}</span>${f.featured ? `<span class="tag tag-ink">${L('Recommandé', 'Recommended', 'موصى به')}</span>` : ''}<span class="arrow">${icon('arrowR')}</span></a>`).join('')}</div></section></div>`;
  const ba = $('#ba', view); const rng = ba.querySelector('input');
  rng.addEventListener('input', () => ba.style.setProperty('--x', rng.value + '%'));
  on(view, 'click', '[data-scope]', (e, b) => { Object.assign(W, { step: 1, scope: b.dataset.scope, rooms: [] }); });
  on(view, 'click', '[data-f]', (e, b) => { Object.assign(W, { step: 0, formula: +b.dataset.f }); });
}

function wizard(view) {
  const steps = 5; const s = W.step;
  const head = (q, story) => `${pageHead('', { back: 'renovation', actions: `<span class="ch-count">${s + 1} / ${steps}</span>` })}<div class="steps">${Array.from({ length: steps }, (_, i) => `<i class="${i <= s ? 'on' : ''}"></i>`).join('')}</div><p class="j-story">${story}</p><h1 class="t-title">${q}</h1>`;
  let body = '', can = true;
  if (s === 0) {
    body = head(L('Que souhaitez-vous transformer ?', 'What do you want to transform?', 'ماذا تريد أن تحوّل؟'), L('Toute transformation commence par un choix.', 'Every transformation starts with a choice.', 'كل تحويل يبدأ باختيار.')) + `<div class="j-opts">${[['full', L('Rénovation complète', 'Full renovation', 'ترميم كامل')], ['partial', L('Une ou plusieurs pièces', 'One or more rooms', 'غرفة أو أكثر')]].map(([k, t]) => `<button class="j-opt ${W.scope === k ? 'on' : ''}" data-scope="${k}"><span><b>${t}</b></span><span class="j-mark">${icon('check')}</span></button>`).join('')}</div>`;
    can = !!W.scope;
  } else if (s === 1) {
    body = head(L('Quel est le lieu ?', 'What is the place?', 'ما هو المكان؟'), L('Un lieu, une histoire déjà vécue.', 'A place with a story already lived.', 'مكان بحكاية عاشها من قبل.')) + `<div class="j-opts">${[['apartment', L('Appartement', 'Apartment', 'شقة')], ['house', L('Maison', 'House', 'منزل')], ['commercial', L('Local commercial', 'Commercial premises', 'محل تجاري')]].map(([k, t]) => `<button class="j-opt ${W.property === k ? 'on' : ''}" data-prop="${k}"><span><b>${t}</b></span><span class="j-mark">${icon('check')}</span></button>`).join('')}</div>
      <div class="field mt16"><label for="rw">${L('Wilaya', 'Wilaya', 'الولاية')}</label><select class="select" id="rw"><option value="">—</option>${WILAYAS.map((w) => `<option value="${w.code}" ${W.wilaya === w.code ? 'selected' : ''}>${w.code} · ${esc(wilayaName(w.code))}</option>`).join('')}</select></div>`;
    can = !!W.property && !!W.wilaya;
  } else if (s === 2) {
    if (W.scope === 'full' && !W.rooms.length) W.rooms = ['cuisine', 'sdb', 'salon', 'chambre', 'entree'].map((t) => ({ id: uid('r'), type: t, label: null, works: [], budget: null, expenses: [], progress: 0, pros: [] }));
    body = head(L('Quels espaces ?', 'Which spaces?', 'أي مساحات؟'), L('Chaque pièce sera un chapitre de votre projet.', 'Each room will be a chapter of your project.', 'كل غرفة ستكون فصلًا في مشروعك.')) +
      `<div class="room-pick">${ROOMS.map((r) => { const n = W.rooms.filter((x) => x.type === r.id).length; return `<button class="room-opt ${n ? 'on' : ''}" data-room="${r.id}">${icon(r.icon)}<b>${esc(tx(r.t))}</b>${n ? `<span class="n">${n}</span>` : ''}</button>`; }).join('')}</div>
      ${W.rooms.length ? `<div class="list group mt16">${W.rooms.map((r) => `<div class="li"><span class="ic">${icon(ROOMS.find((x) => x.id === r.type).icon)}</span><span class="tx"><input class="input input-inline" data-label="${r.id}" value="${esc(r.label || tx(ROOMS.find((x) => x.id === r.type).t))}" aria-label="${L('Nom de la pièce', 'Room name', 'اسم الغرفة')}"></span><button class="iconbtn" data-rm="${r.id}" aria-label="${L('Retirer', 'Remove', 'إزالة')}">${icon('close')}</button></div>`).join('')}</div>` : ''}
      <p class="t-small mt8">${L('Touchez plusieurs fois pour ajouter deux chambres, par exemple.', 'Tap several times to add two bedrooms, for instance.', 'اضغط عدة مرات لإضافة غرفتين مثلًا.')}</p>`;
    can = W.rooms.length > 0;
  } else if (s === 3) {
    body = head(L('Quels travaux, pièce par pièce ?', 'Which works, room by room?', 'أي أشغال، غرفة بغرفة؟'), L('Chaque espace a sa propre histoire.', 'Each space has its own story.', 'لكل مساحة حكايتها.')) +
      W.rooms.map((r) => `<div class="card card-pad mb16"><b>${esc(r.label || tx(ROOMS.find((x) => x.id === r.type).t))}</b><div class="row wrap mt8">${WORKS.map((w) => `<button class="chip" data-work="${r.id}:${w.id}" aria-pressed="${r.works.includes(w.id)}">${esc(tx(w.t))}</button>`).join('')}</div>
        <div class="field mt16" style="margin-bottom:0"><label for="b-${r.id}">${L('Budget prévu pour cet espace (DA, facultatif)', 'Planned budget for this space (DZD, optional)', 'الميزانية المتوقعة لهذه المساحة (دج، اختياري)')}</label><input class="input" id="b-${r.id}" data-budget="${r.id}" inputmode="numeric" value="${r.budget ?? ''}"><span class="hint" data-cts="${r.id}">${r.budget ? esc(centimes(r.budget)) : ''}</span></div></div>`).join('');
    can = W.rooms.every((r) => r.works.length);
  } else {
    body = head(L('Comment voulez-vous mener les travaux ?', 'How do you want to run the works?', 'كيف تريد إدارة الأشغال؟'), L('La dernière page avant de commencer.', 'The last page before starting.', 'الصفحة الأخيرة قبل البدء.')) +
      `<div class="j-opts">${FORMULAS.map((f) => `<button class="j-opt ${W.formula === f.id ? 'on' : ''}" data-form="${f.id}"><span><b>${esc(tx(f.title))}</b><span class="t-small">${esc(tx(f.sub))}</span></span><span class="j-mark">${icon('check')}</span></button>`).join('')}</div>`;
  }
  view.innerHTML = `<div class="page narrow journey">${body}<div class="row mt24 j-nav">${s > 0 ? `<button class="btn btn-line" data-prev>${L('Retour', 'Back', 'رجوع')}</button>` : ''}<button class="btn btn-ink" style="flex:1" data-next ${can ? '' : 'disabled'}>${s === steps - 1 ? L('Créer mon projet', 'Create my project', 'أنشئ مشروعي') : L('Continuer', 'Continue', 'متابعة')}</button></div></div>`;
  const re = () => wizard(view);
  on(view, 'click', '[data-scope]', (e, b) => { W.scope = b.dataset.scope; W.rooms = []; re(); });
  on(view, 'click', '[data-prop]', (e, b) => { W.property = b.dataset.prop; re(); });
  $('#rw', view)?.addEventListener('change', (e) => { W.wilaya = e.target.value; re(); });
  on(view, 'click', '[data-room]', (e, b) => { W.rooms.push({ id: uid('r'), type: b.dataset.room, label: null, works: [], budget: null, expenses: [], progress: 0, pros: [] }); re(); });
  on(view, 'click', '[data-rm]', (e, b) => { W.rooms = W.rooms.filter((r) => r.id !== b.dataset.rm); re(); });
  on(view, 'change', '[data-label]', (e, i) => { W.rooms.find((r) => r.id === i.dataset.label).label = i.value.trim() || null; });
  on(view, 'click', '[data-work]', (e, b) => { const [rid, wid] = b.dataset.work.split(':'); const r = W.rooms.find((x) => x.id === rid); const i = r.works.indexOf(wid); i >= 0 ? r.works.splice(i, 1) : r.works.push(wid); b.setAttribute('aria-pressed', i < 0); $('[data-next]', view).disabled = !W.rooms.every((x) => x.works.length); });
  on(view, 'input', '[data-budget]', (e, i) => { const v = parseInt(i.value.replace(/\D/g, ''), 10); const r = W.rooms.find((x) => x.id === i.dataset.budget); r.budget = isNaN(v) ? null : v; $(`[data-cts="${r.id}"]`, view).textContent = r.budget ? centimes(r.budget) : ''; });
  on(view, 'click', '[data-form]', (e, b) => { W.formula = +b.dataset.form; re(); });
  $('[data-prev]', view)?.addEventListener('click', () => { W.step--; re(); });
  $('[data-next]', view).onclick = () => {
    if (s < steps - 1) { W.step++; re(); return; }
    if (!requireAuth(L('Créez un compte pour enregistrer votre projet de rénovation.', 'Create an account to save your renovation project.', 'أنشئ حسابًا لحفظ مشروع الترميم.'))) return;
    const prop = { apartment: L('Appartement', 'Apartment', 'شقة'), house: L('Maison', 'House', 'منزل'), commercial: L('Local', 'Premises', 'محل') }[W.property];
    const title = `${W.scope === 'full' ? L('Rénovation complète', 'Full renovation', 'ترميم كامل') : L('Rénovation', 'Renovation', 'ترميم')} · ${prop} · ${wilayaName(W.wilaya)}`;
    const rooms = W.rooms.map((r) => ({ ...r, label: r.label || tx(ROOMS.find((x) => x.id === r.type).t) }));
    const p = api.createProject({ service: 'renovation', formula: W.formula, scope: W.scope, property: W.property, wilaya: W.wilaya, title: { fr: title, en: title, ar: title }, rooms, budget: rooms.reduce((s2, r) => s2 + (r.budget || 0), 0) || null, expenses: [] });
    Object.assign(W, { step: 0, scope: null, property: null, wilaya: '', rooms: [], formula: 1 });
    go('projet-' + p.id);
  };
}
