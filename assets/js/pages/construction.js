// Service 1 — « L'histoire de construire sa propre maison » (§8) : livre interactif, 12 chapitres, 5 formules.
import { $, esc, on, ls } from '../core/dom.js';
import { L, tx } from '../core/i18n.js';
import { go } from '../core/router.js';
import { state } from '../core/state.js';
import { da, centimes } from '../core/format.js';
import * as api from '../data/api.js';
import { WILAYAS, wilayaName } from '../data/geo.js';
import { CHAPTERS, FORMULAS, PRESTATIONS, TEAM_SLOTS, ACTIVITIES, TRADES } from '../data/content.js';
import { icon } from '../ui/icons.js';
import { pic, pageHead, proCard, avatar, empty } from '../ui/components.js';
import { requireAuth, toast, sheet } from '../ui/shell.js';

export const meta = (r) => ({ title: L('Construction', 'Construction', 'البناء') });

export async function render(view, r) {
  if (r.name === 'chapitre') return chapter(view, +r.param);
  if (r.name === 'formule') return formula(view, +r.param);
  if (r.raw === 'construction-histoire') return journey(view);
  return cover(view);
}

/* ---------------- Couverture du livre ---------------- */
function cover(view) {
  const mine = api.myProjects().filter((p) => p.service === 'construction');
  view.innerHTML = `<div class="page book">
    ${pageHead('', { back: 'accueil' })}
    <section class="book-cover">
      <div class="book-img">${pic('svc-construction', '', true)}<span class="book-veil"></span></div>
      <div class="book-tx"><span class="kicker">${L('Construction de A à Z', 'Construction from A to Z', 'البناء من الألف إلى الياء')}</span>
        <h1 class="t-display">${L("L'histoire de construire", 'The story of building', 'حكاية بناء')}<br><b>${L('sa propre maison', 'your own home', 'منزلك الخاص')}</b></h1>
        <p class="t-body">${L('Douze chapitres, du rêve et du terrain jusqu\'à la remise des clés. ASAS vous accompagne à chaque page, à votre rythme.', 'Twelve chapters, from the dream and the plot to the handover of keys. ASAS walks you through every page, at your pace.', 'اثنا عشر فصلًا، من الحلم والأرض إلى تسليم المفاتيح. أساس يرافقك في كل صفحة وبإيقاعك.')}</p>
        <div class="row wrap mt16"><a class="btn btn-ink" href="#construction-histoire">${icon('book')}${L('Commencer mon histoire', 'Start my story', 'ابدأ حكايتي')}</a><a class="btn btn-line" href="#chapitre-1">${L('Lire les chapitres', 'Read the chapters', 'اقرأ الفصول')}</a></div></div>
    </section>
    ${mine.length ? `<a class="resume card" href="#projet-${esc(mine[0].id)}"><span class="ic">${icon('bookmark')}</span><span><span class="kicker">${L('Reprendre', 'Resume', 'استئناف')}</span><b>${esc(tx(mine[0].title))}</b><span class="t-small">${L('Chapitre', 'Chapter', 'الفصل')} ${mine[0].chapter || 1} · ${esc(tx(CHAPTERS[(mine[0].chapter || 1) - 1].title))}</span></span>${icon('chevR', 'chev flip')}</a>` : ''}
    <section class="sec"><div class="spine" role="list">${CHAPTERS.map((c) => `<a class="spine-i" role="listitem" href="#chapitre-${c.id}"><span class="spine-n">${c.id}</span><span class="spine-ic">${icon(c.icon)}</span><span class="spine-t">${esc(tx(c.title))}</span></a>`).join('')}</div></section>
    <section class="sec"><div class="sec-head"><h2>${L('Comment voulez-vous écrire votre histoire ?', 'How do you want to write your story?', 'كيف تريد أن تكتب حكايتك؟')}</h2></div>
      <div class="formulas">${FORMULAS.map((f) => `<a class="formula ${f.featured ? 'featured' : ''}" href="#${f.id === 1 ? 'construction-histoire' : 'formule-' + f.id}"><span class="f-n">${f.id}</span><span class="f-ic">${icon(f.icon)}</span><b>${esc(tx(f.title))}</b><span>${esc(tx(f.sub))}</span>${f.featured ? `<span class="tag tag-ink">${L('Recommandé', 'Recommended', 'موصى به')}</span>` : ''}<span class="arrow">${icon('arrowR')}</span></a>`).join('')}</div></section>
    <section class="sec"><div class="sec-head"><h2>${L('Les douze chapitres', 'The twelve chapters', 'الفصول الاثنا عشر')}</h2></div>
      <ol class="chapters">${CHAPTERS.map((c) => `<li><a href="#chapitre-${c.id}"><span class="ch-n">${String(c.id).padStart(2, '0')}</span><span class="ch-tx"><b>${esc(tx(c.title))}</b><span>${esc(tx(c.story))}</span></span>${icon('chevR', 'chev flip')}</a></li>`).join('')}</ol>
      <p class="t-small mt16">${L('Contenu indicatif établi à partir de la loi 90-29 et du décret exécutif 15-19 modifié (DE 20-342). Il ne constitue pas une garantie juridique : confirmez chaque démarche auprès de votre APC et des professionnels agréés.', 'Indicative content based on Law 90-29 and amended Executive Decree 15-19 (EO 20-342). It is not a legal guarantee: confirm each step with your municipality and licensed professionals.', 'محتوى إرشادي مستند إلى القانون 90-29 والمرسوم التنفيذي 15-19 المعدّل (20-342). لا يشكل ضمانًا قانونيًا: أكّد كل إجراء لدى بلديتك والمهنيين المعتمدين.')}</p></section></div>`;
}

/* ---------------- Chapitre ---------------- */
function chapter(view, n) {
  const c = CHAPTERS.find((x) => x.id === n); if (!c) return cover(view);
  const proj = api.myProjects().find((p) => p.service === 'construction');
  const key = 'asas.checks.guest';
  const checks = proj ? proj.checks?.[n] || [] : (ls.get(key, {})[n] || []);
  const who = [['client', L('Vous', 'You', 'أنت'), 'user'], ['pros', L('Les professionnels', 'Professionals', 'المهنيون'), 'briefcase'], ['admin', L("L'administration", 'Authorities', 'الإدارة'), 'stamp']];
  view.innerHTML = `<div class="page narrow chapter">
    ${pageHead('', { back: 'construction', actions: `<span class="ch-count">${n} / 12</span>` })}
    <div class="ch-progress"><i style="width:${n / 12 * 100}%"></i></div>
    <header class="ch-head"><span class="ch-big">${String(n).padStart(2, '0')}</span><span class="ch-icon">${icon(c.icon)}</span>
      <h1 class="t-display">${esc(tx(c.title))}</h1><p class="ch-story">${esc(tx(c.story))}</p></header>
    <section class="pro-sec"><h2>${L('Ce qui se passe', 'What happens', 'ما يحدث')}</h2>
      <div class="checklist">${c.what.map((w, i) => `<label class="check"><input type="checkbox" data-ck="${i}" ${checks.includes(i) ? 'checked' : ''}><span>${esc(tx(w))}</span></label>`).join('')}</div>
      <p class="t-small">${proj ? `${L('Progression enregistrée dans', 'Progress saved in', 'التقدم محفوظ في')} « ${esc(tx(proj.title))} ».` : L('Votre progression est gardée sur cet appareil. Créez votre projet pour la retrouver partout.', 'Your progress is kept on this device. Create your project to find it everywhere.', 'يُحفظ تقدمك على هذا الجهاز. أنشئ مشروعك لتجده في كل مكان.')}</p></section>
    <section class="pro-sec"><h2>${L('Documents et responsabilités', 'Documents and responsibilities', 'الوثائق والمسؤوليات')}</h2>
      <div class="who-grid">${who.map(([k, t, ic]) => `<div class="who"><span class="who-h">${icon(ic)}<b>${t}</b></span>${c.docs[k].length ? `<ul class="clean">${c.docs[k].map((d) => `<li>${esc(tx(d))}</li>`).join('')}</ul>` : `<p class="muted t-small">${L('Rien de particulier à cette étape.', 'Nothing specific at this stage.', 'لا شيء خاص في هذه المرحلة.')}</p>`}</div>`).join('')}</div></section>
    <section class="pro-sec"><h2>${L('Point de vigilance', 'Watch out', 'تنبيه')}</h2>${c.watch.map((w) => `<div class="note gold">${icon('alert')}<span>${esc(tx(w))}</span></div>`).join('')}</section>
    ${c.pros.length ? `<section class="pro-sec"><h2>${L('Professionnels utiles', 'Useful professionals', 'مهنيون مفيدون')}</h2><div class="row wrap">${c.pros.map((a) => `<button class="chip" data-act="${a}">${esc(tx(ACTIVITIES[a]))} ${icon('chevR', 'flip')}</button>`).join('')}</div></section>` : ''}
    ${[3, 7, 8, 12].includes(n) ? `<p class="t-small mt16">${icon('info', 'icon-sm')} ${L('Formalités indicatives (loi 90-29, DE 15-19 modifié). Elles évoluent : vérifiez-les auprès du guichet unique de votre commune.', 'Indicative formalities (Law 90-29, amended EO 15-19). They change: check them with your municipal one-stop shop.', 'إجراءات إرشادية (القانون 90-29، المرسوم 15-19 المعدّل). قد تتغير: تحقق منها لدى الشباك الوحيد لبلديتك.')}</p>` : ''}
    <nav class="ch-nav">${n > 1 ? `<a class="ch-prev" href="#chapitre-${n - 1}">${icon('arrowL', 'flip')}<span><span class="t-small">${L('Chapitre précédent', 'Previous chapter', 'الفصل السابق')}</span><b>${esc(tx(CHAPTERS[n - 2].title))}</b></span></a>` : '<span></span>'}
      ${n < 12 ? `<a class="ch-next" href="#chapitre-${n + 1}"><span><span class="t-small">${L('Chapitre suivant', 'Next chapter', 'الفصل التالي')}</span><b>${esc(tx(CHAPTERS[n].title))}</b></span>${icon('arrowR', 'flip')}</a>` : `<a class="ch-next" href="#construction-histoire"><span><span class="t-small">${L('Fin du livre', 'End of the book', 'نهاية الكتاب')}</span><b>${L('Écrire mon histoire', 'Write my story', 'اكتب حكايتي')}</b></span>${icon('key')}</a>`}</nav></div>`;
  on(view, 'change', '[data-ck]', () => {
    const vals = [...view.querySelectorAll('[data-ck]:checked')].map((i) => +i.dataset.ck);
    if (proj) api.updateProject(proj.id, { checks: { ...(proj.checks || {}), [n]: vals } });
    else { const all = ls.get(key, {}); all[n] = vals; ls.set(key, all); }
  });
  on(view, 'click', '[data-act]', (e, b) => { state.explore = { ...state.explore, q: '', tab: 'pros', filters: { activity: b.dataset.act }, extra: null }; go('explorer'); });
}

/* ---------------- Parcours personnalisé (formule 1) ---------------- */
const A = { step: 0, answers: { included: [] } };
const BUDGETS = [['b1', 8e6], ['b2', 15e6], ['b3', 25e6], ['b4', 40e6], ['b5', null], ['unknown', null]];
const budgetLabel = (k) => { const i = BUDGETS.findIndex((b) => b[0] === k); if (k === 'unknown') return L('Je ne sais pas encore', "I don't know yet", 'لا أعرف بعد'); if (k === 'b5') return `${L('Plus de', 'Over', 'أكثر من')} ${da(40e6)}`; const lo = i ? BUDGETS[i - 1][1] : 0; return `${lo ? da(lo) + ' – ' : L('Moins de ', 'Under ', 'أقل من ')}${da(BUDGETS[i][1])}`; };
const budgetSub = (k) => { const i = BUDGETS.findIndex((b) => b[0] === k); if (k === 'unknown') return ''; if (k === 'b5') return `${L('Plus de', 'Over', 'أكثر من')} ${centimes(40e6)}`; return `${i ? centimes(BUDGETS[i - 1][1]) + ' – ' : ''}${centimes(BUDGETS[i][1])}`; };
const INCLUDED = { architect: ['architecture', 'permis'], bet_full: ['architecture', 'structure', 'permis', 'suivi', 'gros_oeuvre'], engineer: ['structure'], company: ['gros_oeuvre', 'second_oeuvre'], soil: ['etude_sol'] };
const TYPES = { rdc: () => L('Maison de plain-pied', 'Single-storey house', 'منزل بطابق أرضي'), r1: () => L('Maison R+1', 'Two-storey house (R+1)', 'منزل R+1'), r2: () => L('Maison R+2 et plus', 'Three storeys or more', 'منزل R+2 فأكثر'), shop: () => L('Maison avec commerce au RDC', 'House with ground-floor shop', 'منزل مع محل بالطابق الأرضي'), patio: () => L('Maison à patio', 'Patio house', 'منزل بفناء') };

const QUESTIONS = () => [
  { k: 'type', ch: 1, story: L("Fermez les yeux un instant. Quelle maison voyez-vous ?", 'Close your eyes for a moment. Which house do you see?', 'أغمض عينيك لحظة. أي بيت تراه؟'), q: L('Quel type de maison imaginez-vous ?', 'What kind of house do you imagine?', 'ما نوع البيت الذي تتخيله؟'), opts: Object.entries(TYPES).map(([k, f]) => [k, f()]) },
  { k: 'land', ch: 2, story: L('Toute maison a besoin d\'un sol où s\'enraciner.', 'Every house needs ground to take root.', 'كل بيت يحتاج أرضًا يتجذر فيها.'), q: L('Où en est votre terrain ?', 'Where are you with your plot?', 'أين وصلت مع أرضك؟'), opts: [['titled', L('J\'ai un terrain avec un acte publié ou un livret foncier', 'I have a plot with a registered deed or land book', 'لدي أرض بعقد مشهر أو دفتر عقاري')], ['to_regularize', L('J\'ai un terrain, mais sa situation juridique reste à vérifier', 'I have a plot, but its legal status needs checking', 'لدي أرض لكن وضعيتها القانونية تحتاج تحققًا')], ['none', L('Je cherche encore un terrain', 'I am still looking for a plot', 'ما زلت أبحث عن أرض')]] },
  { k: 'wilaya', ch: 2, story: L('Chaque territoire a ses règles et ses artisans.', 'Every territory has its rules and its craftspeople.', 'لكل منطقة قواعدها وحرفيوها.'), q: L('Dans quelle wilaya ?', 'In which wilaya?', 'في أي ولاية؟'), select: true },
  { k: 'cu', ch: 3, story: L('Avant de dessiner, on lit les règles de la commune.', 'Before drawing, read the municipality\'s rules.', 'قبل الرسم، نقرأ قواعد البلدية.'), q: L("Avez-vous le certificat d'urbanisme ?", 'Do you have the planning certificate?', 'هل لديك شهادة التعمير؟'), opts: [['yes', L('Oui', 'Yes', 'نعم')], ['no', L('Non, pas encore', 'Not yet', 'ليس بعد')], ['unknown', L('Je ne sais pas ce que c\'est', "I don't know what it is", 'لا أعرف ما هي')]] },
  { k: 'plans', ch: 5, story: L('Les lignes de votre maison existent peut-être déjà.', 'The lines of your house may already exist.', 'ربما توجد خطوط بيتك بالفعل.'), q: L('Où en sont les plans ?', 'Where are the drawings?', 'أين وصلت المخططات؟'), opts: [['none', L('Aucun plan', 'No drawings', 'لا مخططات')], ['sketch', L('Une esquisse ou une idée dessinée', 'A sketch or rough idea', 'رسم أولي أو فكرة')], ['complete', L('Plans complets, permis non déposé', 'Complete drawings, permit not filed', 'مخططات كاملة، الرخصة لم تودع')], ['permit', L('Permis de construire obtenu', 'Building permit obtained', 'رخصة البناء متحصل عليها')]] },
  { k: 'included', ch: 4, multi: true, story: L('Certains compagnons de route sont peut-être déjà là.', 'Some companions may already be with you.', 'ربما بعض رفاق الطريق معك بالفعل.'), q: L('Avez-vous déjà engagé des professionnels ?', 'Have you already hired professionals?', 'هل تعاقدت مع مهنيين؟'), opts: [['architect', L('Un architecte (conception et dossier de permis)', 'An architect (design and permit file)', 'مهندس معماري (تصميم وملف الرخصة)')], ['bet_full', L("Un bureau d'études qui fait aussi la réalisation", 'An engineering firm that also builds', 'مكتب دراسات يتولى الإنجاز أيضًا')], ['engineer', L('Un ingénieur structure', 'A structural engineer', 'مهندس هيكل')], ['soil', L('Un laboratoire pour l\'étude de sol', 'A soil laboratory', 'مخبر لدراسة التربة')], ['company', L('Une entreprise de construction', 'A building company', 'مؤسسة بناء')]] },
  { k: 'budget', ch: 6, story: L('Un rêve bien chiffré est un rêve qui avance.', 'A well-costed dream is a dream that moves forward.', 'الحلم المحسوب جيدًا حلم يتقدم.'), q: L('Quelle enveloppe envisagez-vous ?', 'What budget are you considering?', 'ما الميزانية التي تتصورها؟'), opts: BUDGETS.map(([k]) => [k, budgetLabel(k), budgetSub(k)]) },
  { k: 'follow', ch: 10, story: L('Enfin, comment voulez-vous vivre le chantier ?', 'Finally, how do you want to experience the site?', 'أخيرًا، كيف تريد أن تعيش الورشة؟'), q: L('Votre rôle pendant les travaux', 'Your role during the works', 'دورك أثناء الأشغال'), opts: [['guided', L('Être accompagné de bout en bout', 'Be supported end to end', 'أن أُرافَق من البداية إلى النهاية')], ['self', L('Organiser et suivre moi-même', 'Organise and follow it myself', 'أن أنظم وأتابع بنفسي')]] },
];

function journey(view) {
  const Q = QUESTIONS(); const s = A.step;
  if (s >= Q.length) return result(view);
  const q = Q[s]; const a = A.answers;
  view.innerHTML = `<div class="page narrow journey">
    ${pageHead('', { back: 'construction', actions: `<span class="ch-count">${s + 1} / ${Q.length}</span>` })}
    <div class="steps">${Q.map((_, i) => `<i class="${i <= s ? 'on' : ''}"></i>`).join('')}</div>
    <p class="j-story">${q.story}</p><h1 class="t-title">${q.q}</h1>
    <div class="j-opts">${q.select ? `<select class="select" id="jw"><option value="">—</option>${WILAYAS.map((w) => `<option value="${w.code}" ${a.wilaya === w.code ? 'selected' : ''}>${w.code} · ${esc(wilayaName(w.code))}</option>`).join('')}</select>`
      : q.opts.map(([k, t, sub]) => `<button class="j-opt ${q.multi ? (a.included.includes(k) ? 'on' : '') : a[q.k] === k ? 'on' : ''}" data-o="${k}" aria-pressed="${q.multi ? a.included.includes(k) : a[q.k] === k}"><span><b>${esc(t)}</b>${sub ? `<span class="t-small">${esc(sub)}</span>` : ''}</span><span class="j-mark">${icon('check')}</span></button>`).join('')}</div>
    ${q.multi ? `<p class="t-small mt8">${L('Plusieurs choix possibles. Ne cochez rien si personne n\'est encore engagé.', 'Several choices possible. Leave empty if no one is hired yet.', 'يمكن اختيار عدة إجابات. اتركها فارغة إن لم تتعاقد مع أحد.')}</p>` : ''}
    <div class="row mt24 j-nav">${s > 0 ? `<button class="btn btn-line" data-prev>${L('Retour', 'Back', 'رجوع')}</button>` : ''}<button class="btn btn-ink" style="flex:1" data-next ${!q.multi && !a[q.k] ? 'disabled' : ''}>${s === Q.length - 1 ? L('Découvrir mon histoire', 'Reveal my story', 'اكتشف حكايتي') : L('Continuer', 'Continue', 'متابعة')}</button></div></div>`;
  on(view, 'click', '[data-o]', (e, b) => {
    if (q.multi) { const i = a.included.indexOf(b.dataset.o); i >= 0 ? a.included.splice(i, 1) : a.included.push(b.dataset.o); journey(view); }
    else { a[q.k] = b.dataset.o; A.step++; journey(view); }
  });
  $('#jw', view)?.addEventListener('change', (e) => { a.wilaya = e.target.value; $('[data-next]', view).disabled = !a.wilaya; });
  $('[data-next]', view).onclick = () => { A.step++; journey(view); };
  $('[data-prev]', view)?.addEventListener('click', () => { A.step--; journey(view); });
}

// Calcule l'état de chaque chapitre à partir des réponses (sans jamais promettre de résultat juridique).
export function roadmap(a) {
  const covered = new Set((a.included || []).flatMap((k) => INCLUDED[k] || []));
  const st = {};
  st[1] = 'done';
  st[2] = a.land === 'titled' ? 'done' : 'now';
  st[3] = a.cu === 'yes' || a.plans === 'permit' ? 'done' : a.land === 'none' ? 'later' : 'now';
  st[4] = covered.has('architecture') || covered.has('structure') ? 'covered' : 'todo';
  st[5] = a.plans === 'complete' || a.plans === 'permit' ? 'done' : a.plans === 'sketch' ? 'progress' : covered.has('architecture') ? 'covered' : 'todo';
  st[6] = a.budget && a.budget !== 'unknown' ? 'progress' : 'todo';
  st[7] = a.plans === 'permit' ? 'done' : covered.has('permis') ? 'covered' : 'todo';
  for (let i = 8; i <= 12; i++) st[i] = i === 9 && covered.has('gros_oeuvre') ? 'covered' : i === 10 && covered.has('suivi') ? 'covered' : 'later';
  const current = CHAPTERS.find((c) => st[c.id] === 'now' || st[c.id] === 'todo' || st[c.id] === 'progress')?.id || 8;
  // Prestations encore nécessaires (hors couvertes) pour les prochains chapitres
  const need = ['topo', 'etude_sol', 'architecture', 'structure', 'permis', 'gros_oeuvre', 'suivi'].filter((p) => !covered.has(p))
    .filter((p) => !(p === 'architecture' && (a.plans === 'complete' || a.plans === 'permit')) && !(p === 'permis' && a.plans === 'permit') && !(p === 'topo' && a.land === 'none'));
  return { st, current, covered, need };
}
const ST = { done: () => [L('Écrit', 'Written', 'مكتوب'), 'tag-ok'], now: () => [L('À écrire maintenant', 'Write now', 'اكتبه الآن'), 'tag-ink'], todo: () => [L('À écrire', 'To write', 'للكتابة'), ''], progress: () => [L('En cours', 'In progress', 'قيد التنفيذ'), 'tag-warn'], covered: () => [L('Couvert par votre équipe', 'Covered by your team', 'مغطى من فريقك'), 'tag-ok'], later: () => [L('Plus tard', 'Later', 'لاحقًا'), 'tag-demo'] };
export const stTag = (s) => { const [t, c] = ST[s](); return `<span class="tag ${c}">${t}</span>`; };

function recommend(need, wilaya, limit = 6) {
  const out = []; const used = new Set();
  for (const p of need) {
    const slot = TEAM_SLOTS.find((s) => s.prest === p);
    const cands = api.listBusinesses({ excludeShops: true }).filter((b) => b.prestations?.includes(p) && !used.has(b.id));
    cands.sort((x, y) => (y.wilaya === wilaya) - (x.wilaya === wilaya) || (y.prestations.filter((k) => need.includes(k)).length - x.prestations.filter((k) => need.includes(k)).length));
    const b = cands[0]; if (!b) continue;
    used.add(b.id); out.push({ b, why: b.prestations.filter((k) => need.includes(k)) });
    // un professionnel qui couvre plusieurs besoins évite d'en suggérer un second pour les mêmes
    b.prestations.forEach((k) => { const i = need.indexOf(k); if (i > need.indexOf(p)) need.splice(i, 1); });
    if (out.length >= limit) break;
  }
  return out;
}

function result(view) {
  const a = A.answers; const rm = roadmap(a);
  const recs = recommend([...rm.need], a.wilaya);
  const cur = CHAPTERS[rm.current - 1];
  const title = `${TYPES[a.type]?.() || L('Ma maison', 'My house', 'بيتي')} — ${wilayaName(a.wilaya)}`;
  view.innerHTML = `<div class="page narrow journey-result">
    ${pageHead('', { back: 'construction' })}
    <span class="kicker">${L('Votre histoire', 'Your story', 'حكايتك')}</span><h1 class="t-display">${esc(title)}</h1>
    <p class="t-body mt8">${L('Voici où vous en êtes, ce qui vient ensuite et qui peut vous aider — sans vous faire payer deux fois ce qui est déjà couvert.', 'Here is where you stand, what comes next and who can help — without paying twice for what is already covered.', 'هذا موقعك، وما يأتي بعده، ومن يمكنه مساعدتك — دون الدفع مرتين لما هو مغطى.')}</p>
    <section class="card card-pad mt24 now-card"><span class="kicker">${L('Chapitre', 'Chapter', 'الفصل')} ${cur.id}</span><h2 class="t-title">${esc(tx(cur.title))}</h2><p class="t-body mt8">${esc(tx(cur.story))}</p>
      <ol class="next-steps mt16">${cur.what.slice(0, 3).map((w) => `<li>${esc(tx(w))}</li>`).join('')}</ol><a class="link mt8" href="#chapitre-${cur.id}">${L('Lire le chapitre', 'Read the chapter', 'اقرأ الفصل')} ${icon('chevR', 'flip')}</a></section>
    <section class="sec"><h2 class="t-h mb16">${L('Votre fil, du terrain aux clés', 'Your thread, from plot to keys', 'خيطك من الأرض إلى المفاتيح')}</h2>
      <ol class="road">${CHAPTERS.map((c) => `<li class="road-i ${rm.st[c.id]} ${c.id === rm.current ? 'cur' : ''}"><span class="road-dot">${rm.st[c.id] === 'done' || rm.st[c.id] === 'covered' ? icon('check') : c.id}</span><a href="#chapitre-${c.id}"><b>${esc(tx(c.title))}</b>${stTag(rm.st[c.id])}</a></li>`).join('')}</ol></section>
    ${rm.covered.size ? `<div class="note mt16">${icon('checkCircle')}<span><b>${L('Déjà couvert :', 'Already covered:', 'مغطى مسبقًا:')}</b> ${[...rm.covered].map((k) => esc(tx(PRESTATIONS[k]))).join(' · ')}. ${L('Nous ne vous les reproposerons pas.', 'We will not suggest them again.', 'لن نقترحها عليك مجددًا.')}</span></div>` : ''}
    <section class="sec"><div class="sec-head"><h2>${L('Les professionnels utiles maintenant', 'Useful professionals now', 'المهنيون المفيدون الآن')}</h2></div>
      ${recs.length ? `<div class="rec-list">${recs.map(({ b, why }) => `<a class="rec" href="#pro-${esc(b.id)}">${avatar(b.name, null, 52)}<span class="rec-tx"><b>${esc(b.name)}</b><span class="t-small">${esc(api.activityLabel(b))} · ${esc(wilayaName(b.wilaya))}</span><span class="row wrap mt8">${why.map((k) => `<span class="tag">${esc(tx(PRESTATIONS[k]))}</span>`).join('')}</span></span>${icon('chevR', 'chev flip')}</a>`).join('')}</div>` : `<p class="muted">${L('Aucun professionnel approuvé ne correspond encore dans votre wilaya.', 'No approved professional matches in your wilaya yet.', 'لا يوجد مهني معتمد مطابق في ولايتك بعد.')}</p>`}</section>
    <div class="sticky-cta"><button class="btn btn-ink btn-block" data-save>${icon('bookmark')}${L('Enregistrer mon histoire', 'Save my story', 'احفظ حكايتي')}</button><button class="btn btn-ghost btn-block" data-restart>${L('Recommencer', 'Start over', 'البدء من جديد')}</button></div></div>`;
  $('[data-restart]', view).onclick = () => { A.step = 0; A.answers = { included: [] }; journey(view); };
  $('[data-save]', view).onclick = () => {
    if (!requireAuth(L('Créez un compte pour enregistrer votre histoire et retrouver votre feuille de route.', 'Create an account to save your story and roadmap.', 'أنشئ حسابًا لحفظ حكايتك وخارطة طريقك.'))) return;
    const budget = BUDGETS.find((b) => b[0] === a.budget)?.[1] || null;
    const p = api.createProject({ service: 'construction', formula: a.follow === 'self' ? 5 : 1, title: { fr: title, en: title, ar: title }, answers: structuredClone(a), chapter: rm.current, budget, expenses: [], checks: { 1: [0, 1, 2, 3] } });
    A.step = 0; A.answers = { included: [] };
    go('projet-' + p.id);
  };
}

/* ---------------- Formules 2 à 5 ---------------- */
function formula(view, n) {
  if (n === 1) { go('construction-histoire', { replace: true }); return; }
  const f = FORMULAS.find((x) => x.id === n); if (!f) return cover(view);
  let list = [], extra = '';
  if (n === 2) list = api.listBusinesses({ activity: 'bet' }).filter((b) => b.prestations?.includes('gros_oeuvre'));
  if (n === 3) list = api.listBusinesses({ activity: ['entreprise', 'entrepreneur'], domain: 'construction' });
  if (n === 4) return teamBuilder(view, f);
  if (n === 5) extra = `<div class="card card-pad"><h2 class="t-h">${L('Votre tableau de bord de chantier', 'Your site dashboard', 'لوحة قيادة ورشتك')}</h2><ul class="clean mt8"><li>${L('Les 12 chapitres en liste de contrôle', 'The 12 chapters as a checklist', 'الفصول 12 كقائمة تحقق')}</li><li>${L('Budget, dépenses et dépenses supplémentaires', 'Budget, expenses and extra costs', 'الميزانية والمصاريف والمصاريف الإضافية')}</li><li>${L('Calendrier des étapes', 'Milestone calendar', 'رزنامة المراحل')}</li><li>${L('Ajout ponctuel d\'artisans quand vous en avez besoin', 'Add craftsmen only when you need them', 'إضافة حرفيين عند الحاجة فقط')}</li></ul></div>`;
  view.innerHTML = `<div class="page narrow">${pageHead(esc(tx(f.title)), { back: 'construction', sub: esc(tx(f.sub)) })}
    ${n === 2 ? `<div class="note mb16">${icon('layers')}<span>${L("Une seule structure porte les études et la réalisation. Les prestations qu'elle inclut ne vous seront plus proposées séparément.", 'A single firm carries studies and delivery. The services it includes will not be suggested to you separately.', 'هيكل واحد يتولى الدراسات والإنجاز. الخدمات التي يشملها لن تُقترح عليك منفصلة.')}</span></div>` : ''}
    ${extra}
    ${list.length ? `<div class="rec-list">${list.map((b) => `<a class="rec" href="#pro-${esc(b.id)}">${avatar(b.name, null, 52)}<span class="rec-tx"><b>${esc(b.name)}</b><span class="t-small">${esc(api.activityLabel(b))} · ${esc(wilayaName(b.wilaya))}</span><span class="row wrap mt8">${(b.prestations || []).map((k) => `<span class="tag">${esc(tx(PRESTATIONS[k]))}</span>`).join('')}</span></span>${icon('chevR', 'chev flip')}</a>`).join('')}</div>` : n !== 5 ? empty('search', L('Aucun professionnel approuvé pour le moment', 'No approved professional yet', 'لا مهني معتمد حاليًا'), '') : ''}
    <button class="btn btn-ink btn-block mt24" data-create>${L('Créer mon projet avec cette formule', 'Create my project with this formula', 'أنشئ مشروعي بهذه الصيغة')}</button></div>`;
  $('[data-create]', view).onclick = () => createWithFormula(n);
}

function createWithFormula(n, extra = {}) {
  if (!requireAuth()) return;
  const t = { fr: `Ma maison · ${tx(FORMULAS[n - 1].title, 'fr')}`, en: `My house · ${FORMULAS[n - 1].title.en}`, ar: `بيتي · ${FORMULAS[n - 1].title.ar}` };
  const p = api.createProject({ service: 'construction', formula: n, title: { fr: `Ma maison · ${FORMULAS[n - 1].title.fr}`, en: t.en, ar: t.ar }, chapter: 1, answers: { included: [] }, budget: null, expenses: [], checks: {}, ...extra });
  go('projet-' + p.id);
}

// Formule 4 — composer son équipe ; un professionnel couvrant plusieurs rôles remplit automatiquement les autres.
const team = {};
function teamBuilder(view, f) {
  const coveredBy = {}; Object.entries(team).forEach(([slot, bid]) => { const b = api.getBusiness(bid); b?.prestations?.forEach((p) => { coveredBy[p] ||= b; }); });
  view.innerHTML = `<div class="page narrow">${pageHead(esc(tx(f.title)), { back: 'construction', sub: esc(tx(f.sub)) })}
    <div class="team">${TEAM_SLOTS.map((s) => { const chosen = team[s.id] && api.getBusiness(team[s.id]); const by = !chosen && coveredBy[s.prest];
      return `<div class="slot ${chosen ? 'filled' : by ? 'covered' : ''}"><span class="slot-ic">${icon(chosen || by ? 'check' : 'plus')}</span><span class="slot-tx"><b>${esc(tx(PRESTATIONS[s.prest]))}</b><span class="t-small">${chosen ? esc(chosen.name) : by ? `${L('Couvert par', 'Covered by', 'مغطى من')} ${esc(by.name)}` : esc(s.trade ? tx(TRADES[s.trade]) : tx(ACTIVITIES[s.act]))}</span></span>
        ${by ? '' : `<button class="btn btn-soft btn-sm" data-slot="${s.id}">${chosen ? L('Changer', 'Change', 'تغيير') : L('Choisir', 'Choose', 'اختيار')}</button>`}</div>`; }).join('')}</div>
    <button class="btn btn-ink btn-block mt24" data-create ${Object.keys(team).length ? '' : 'disabled'}>${L('Créer mon projet et envoyer les demandes', 'Create my project and send requests', 'أنشئ مشروعي وأرسل الطلبات')}</button>
    <p class="t-small mt8 center">${L("Chaque professionnel recevra une demande ; l'espace partagé s'ouvre après sa confirmation.", 'Each professional will receive a request; the shared space opens once they confirm.', 'سيتلقى كل مهني طلبًا؛ تُفتح المساحة المشتركة بعد تأكيده.')}</p></div>`;
  on(view, 'click', '[data-slot]', (e, b) => {
    const s = TEAM_SLOTS.find((x) => x.id === b.dataset.slot);
    const cands = api.listBusinesses({ excludeShops: true }).filter((x) => x.prestations?.includes(s.prest));
    sheet({ title: esc(tx(PRESTATIONS[s.prest])), body: cands.length ? `<div class="list">${cands.map((c) => `<button class="li" data-pick="${c.id}">${avatar(c.name, null, 44)}<span class="tx"><b>${esc(c.name)}</b><span>${esc(api.activityLabel(c))} · ${esc(wilayaName(c.wilaya))} · ${c.prestations.length} ${L('prestation(s)', 'service(s)', 'خدمة')}</span></span>${icon('chevR', 'chev flip')}</button>`).join('')}</div>` : empty('search', L('Aucun professionnel approuvé', 'No approved professional', 'لا مهني معتمد'), ''),
      onMount: (el, close) => on(el, 'click', '[data-pick]', (e2, x) => { team[s.id] = x.dataset.pick; close(); teamBuilder(view, f); }) });
  });
  $('[data-create]', view).onclick = () => {
    if (!requireAuth()) return;
    const p = api.createProject({ service: 'construction', formula: 4, title: { fr: 'Ma maison · mon équipe', en: 'My house · my team', ar: 'بيتي · فريقي' }, chapter: 4, answers: { included: [] }, budget: null, expenses: [], checks: {} });
    const sent = new Set();
    for (const bid of Object.values(team)) { if (sent.has(bid)) continue; sent.add(bid); const b = api.getBusiness(bid); api.requestCollab(p.id, bid, (b.prestations || []).filter((k) => !api.coveredPrestations(p).has(k))); }
    Object.keys(team).forEach((k) => delete team[k]);
    toast(L('Demandes envoyées', 'Requests sent', 'تم إرسال الطلبات')); go('projet-' + p.id);
  };
}
