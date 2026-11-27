// Service 3 — « L'histoire de créer un espace qui nous ressemble » (§10). Grille 3×3 conforme aux références V1/V2.
import { $, esc, on } from '../core/dom.js';
import { L, tx } from '../core/i18n.js';
import { go } from '../core/router.js';
import * as api from '../data/api.js';
import { STYLES, SPACES } from '../data/content.js';
import { icon } from '../ui/icons.js';
import { pic, pageHead, productCard, proCard, postTile, favBtn } from '../ui/components.js';
import { requireAuth, sheet, toast } from '../ui/shell.js';

export const meta = (r) => ({ topbar: 'wordmark', title: r.name === 'style' ? tx(STYLES.find((s) => s.id === r.param)?.name) : L('Décoration', 'Decoration', 'الديكور') });

export async function render(view, r) {
  if (r.name === 'style') return gallery(view, r.param);
  grid(view);
}

function myBoard() { return api.myProjects().find((p) => p.service === 'decoration'); }

function grid(view) {
  const board = myBoard();
  view.innerHTML = `<div class="page deco">
    <header class="deco-head"><h1 class="deco-title">${L('Choisissez votre style', 'Choose your style', 'اختر نمطك')}</h1><p class="deco-sub">${L("Trouvez l'inspiration qui vous parle", 'Find the inspiration that speaks to you', 'اعثر على الإلهام الذي يخاطبك')}</p></header>
    <div class="style-grid">${STYLES.map((s) => `<a class="style-card" href="#style-${s.id}">${pic('style-' + s.id, tx(s.name), true)}<span class="style-bar glass"><b>${esc(tx(s.name))}</b><span class="style-go">${icon('arrowR')}</span></span></a>`).join('')}</div>
    <section class="sec deco-story"><span class="kicker">${L('Votre univers', 'Your world', 'عالمك')}</span><h2 class="t-title">${L("L'histoire de créer un espace qui nous ressemble", 'The story of creating a space that feels like us', 'حكاية مساحة تشبهنا')}</h2>
      <p class="t-body mt8">${L("Vous êtes l'auteur. Explorez un style, gardez ce qui vous touche, et ASAS vous aide à le concrétiser avec les bons produits et les bons professionnels.", 'You are the author. Explore a style, keep what moves you, and ASAS helps you make it real with the right products and professionals.', 'أنت المؤلف. استكشف نمطًا، احتفظ بما يلامسك، وأساس يساعدك على تحقيقه بالمنتجات والمهنيين المناسبين.')}</p>
      ${board ? `<a class="resume card mt16" href="#projet-${esc(board.id)}"><span class="ic">${icon('palette')}</span><span><span class="kicker">${L('Mon univers', 'My world', 'عالمي')}</span><b>${esc(tx(board.title))}</b><span class="t-small">${board.moodboard?.length || 0} ${L('inspiration(s) gardée(s)', 'saved inspiration(s)', 'إلهام محفوظ')}</span></span>${icon('chevR', 'chev flip')}</a>` : ''}
      <div class="grid g2 mt24 spaces">${Object.entries(SPACES).map(([k, list]) => `<div class="card card-pad"><b>${k === 'residentiel' ? L('Résidentiel', 'Residential', 'سكني') : L('Commercial', 'Commercial', 'تجاري')}</b><div class="row wrap mt8">${list.map((x) => `<span class="tag">${esc(tx(x))}</span>`).join('')}</div></div>`).join('')}</div>
      <div class="ai-card card card-pad mt16"><span class="role-ic">${icon('sparkle')}</span><div><b>${L('Visualisation IA de votre pièce', 'AI visualisation of your room', 'تصور غرفتك بالذكاء الاصطناعي')}</b><p class="t-small">${L('Bientôt : importez une photo et projetez un style. Fonction premium, en préparation.', 'Coming soon: upload a photo and project a style. Premium feature in preparation.', 'قريبًا: حمّل صورة وطبّق نمطًا. ميزة مميزة قيد التحضير.')}</p></div><span class="tag">${L('Bientôt', 'Soon', 'قريبًا')}</span></div></section></div>`;
}

function gallery(view, id) {
  const i = STYLES.findIndex((s) => s.id === id); const s = STYLES[i]; if (!s) return grid(view);
  const prev = STYLES[(i + 8) % 9], next = STYLES[(i + 1) % 9];
  const posts = api.listPosts({ style: s.id });
  const prods = api.listProducts({ style: s.id });
  const pros = api.listBusinesses({ domain: 'decoration', excludeShops: true });
  const board = myBoard(); const kept = board?.moodboard?.includes(s.id);
  view.innerHTML = `<div class="page style-page" style="--st1:${s.palette[0]};--st2:${s.palette[2]}">
    ${pageHead('', { back: 'decoration', actions: favBtn('style', s.id) })}
    <div class="sg-mosaic"><span class="sg-main">${pic('style-' + s.id, tx(s.name), true)}</span><span class="sg-a">${pic('style-' + s.id + '-a')}</span><span class="sg-b">${pic('style-' + s.id + '-b')}</span><span class="illus-note">${L('Visualisations originales ASAS', 'Original ASAS visualisations', 'تصورات أصلية لأساس')}</span></div>
    <header class="sg-head"><h1 class="t-display">${esc(tx(s.name))}</h1><p class="t-body">${esc(tx(s.desc))}</p>
      <div class="row wrap mt16"><button class="btn ${kept ? 'btn-line' : 'btn-ink'}" data-keep>${icon(kept ? 'check' : 'plus')}${kept ? L('Dans mon univers', 'In my world', 'في عالمي') : L('Ajouter à mon univers', 'Add to my world', 'أضف إلى عالمي')}</button></div></header>
    <section class="sg-grid">
      <div><h2 class="t-h">${L('Palette', 'Palette', 'الألوان')}</h2><div class="palette mt12">${s.palette.map((c) => `<span class="sw"><i style="background:${c}"></i><code>${c}</code></span>`).join('')}</div></div>
      <div><h2 class="t-h">${L('Matières', 'Materials', 'المواد')}</h2><ul class="clean mt12">${s.mat.map((m) => `<li>${esc(tx(m))}</li>`).join('')}</ul></div>
      <div><h2 class="t-h">${L('Sous-styles', 'Sub-styles', 'أنماط فرعية')}</h2><div class="row wrap mt12">${s.subs.map((x) => `<span class="chip">${esc(tx(x))}</span>`).join('')}</div></div></section>
    ${posts.length ? `<section class="sec"><div class="sec-head"><h2>${L('Inspirations', 'Inspirations', 'إلهام')}</h2></div><div class="mosaic">${posts.map((p) => postTile(p)).join('')}</div></section>` : ''}
    <section class="sec"><div class="sec-head"><h2>${L('Pièces pour ce style', 'Pieces for this style', 'قطع لهذا النمط')}</h2></div>${prods.length ? `<div class="pgrid">${prods.map(productCard).join('')}</div>` : `<p class="muted">${L('Aucun produit associé pour le moment.', 'No matching products yet.', 'لا منتجات مرتبطة حاليًا.')}</p>`}</section>
    <section class="sec"><div class="sec-head"><h2>${L('Pour le concrétiser', 'To make it real', 'لتحقيقه')}</h2></div><div class="progrid">${pros.slice(0, 6).map(proCard).join('')}</div></section>
    <div class="note mt24">${icon('image')}<span>${L('Les réalisations publiées par les professionnels rejoindront cette galerie après autorisation et modération.', 'Work published by professionals will join this gallery after authorisation and moderation.', 'ستنضم إنجازات المهنيين إلى هذا المعرض بعد الإذن والمراجعة.')}</span></div>
    <nav class="ch-nav mt24"><a class="ch-prev" href="#style-${prev.id}">${icon('arrowL', 'flip')}<span><span class="t-small">${L('Style précédent', 'Previous style', 'النمط السابق')}</span><b>${esc(tx(prev.name))}</b></span></a><a class="ch-next" href="#style-${next.id}"><span><span class="t-small">${L('Style suivant', 'Next style', 'النمط التالي')}</span><b>${esc(tx(next.name))}</b></span>${icon('arrowR', 'flip')}</a></nav></div>`;
  $('[data-keep]', view).onclick = () => keep(view, s);
}

function keep(view, s) {
  if (!requireAuth(L('Créez un compte pour composer votre univers.', 'Create an account to compose your world.', 'أنشئ حسابًا لتكوين عالمك.'))) return;
  let board = myBoard();
  if (board) {
    const mb = new Set(board.moodboard || []); mb.has(s.id) ? mb.delete(s.id) : mb.add(s.id);
    api.updateProject(board.id, { moodboard: [...mb] }); toast(mb.has(s.id) ? L('Ajouté à votre univers', 'Added to your world', 'أضيف إلى عالمك') : L('Retiré de votre univers', 'Removed from your world', 'أزيل من عالمك'));
    return gallery(view, s.id);
  }
  const all = [...SPACES.residentiel, ...SPACES.commercial];
  sheet({ title: L('Pour quel espace ?', 'For which space?', 'لأي مساحة؟'), body: `<div class="j-opts">${all.map((x, i) => `<button class="j-opt" data-sp="${i}"><span><b>${esc(tx(x))}</b></span><span class="j-mark">${icon('check')}</span></button>`).join('')}</div>`,
    onMount: (el, close) => on(el, 'click', '[data-sp]', (e, b) => {
      const sp = all[+b.dataset.sp];
      api.createProject({ service: 'decoration', title: { fr: `Mon univers · ${sp.fr}`, en: `My world · ${sp.en}`, ar: `عالمي · ${sp.ar}` }, space: sp, moodboard: [s.id], style: s.id, picks: [] });
      close(); toast(L('Votre univers est créé', 'Your world is created', 'تم إنشاء عالمك')); gallery(view, s.id);
    }) });
}
