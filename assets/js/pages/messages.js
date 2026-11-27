// Messages — contacts simples séparés des espaces de collaboration par projet et par professionnel (§16).
import { $, esc, on, readFile, bus, isDesktop } from '../core/dom.js';
import { L, tx } from '../core/i18n.js';
import { ago, time, date } from '../core/format.js';
import { go } from '../core/router.js';
import * as api from '../data/api.js';
import { icon } from '../ui/icons.js';
import { avatar, empty, pageHead } from '../ui/components.js';
import { toast } from '../ui/shell.js';

export const meta = (r) => ({ title: L('Messages', 'Messages', 'الرسائل') });
let seg = 'projects';

const otherOf = (c) => { const me = api.currentUser(); const asBiz = me.businessId === c.bizId && c.clientId !== me.id; return asBiz ? { id: c.clientId, name: api.nameOf(c.clientId) } : { id: c.bizId, name: api.nameOf(c.bizId) }; };
const lastText = (c) => { const m = c.messages.at(-1); if (!m) return L('Nouvelle conversation', 'New conversation', 'محادثة جديدة'); return m.attachments?.length && !tx(m.text) ? `${icon('clip', 'icon-sm')} ${m.attachments[0].name}` : esc(tx(m.text)); };
const isUnread = (c) => { const me = api.currentUser(); const m = c.messages.at(-1); if (!m) return false; const mine = m.from === me.id || (m.from === me.businessId && c.clientId !== me.id); return !mine && (c.readBy?.[me.id] || 0) < m.at; };
let activeId = null;
const row = (c) => { const o = otherOf(c); return `<a class="conv ${isUnread(c) ? 'unread' : ''} ${c.id === activeId ? 'on' : ''}" href="#conv-${esc(c.id)}">${avatar(o.name, null, 48)}<span class="conv-tx"><b>${esc(o.name)}</b><span>${lastText(c)}</span></span><span class="conv-meta"><time>${ago(c.messages.at(-1)?.at || c.createdAt)}</time>${isUnread(c) ? '<i></i>' : ''}</span></a>`; };

export async function render(view, r) {
  if (!api.currentUser()) {
    view.innerHTML = `<div class="page"><h1 class="t-title page-title">${L('Messages', 'Messages', 'الرسائل')}</h1>${empty('chat', L('Vos échanges, au même endroit', 'All your conversations in one place', 'كل محادثاتك في مكان واحد'), L('Connectez-vous pour contacter des professionnels et suivre vos projets.', 'Sign in to contact professionals and follow your projects.', 'سجّل الدخول للتواصل مع المهنيين ومتابعة مشاريعك.'), `<a class="btn btn-ink mt8" href="#connexion">${L('Se connecter', 'Sign in', 'تسجيل الدخول')}</a>`)}</div>`;
    return;
  }
  activeId = r.name === 'conv' ? r.param : null;
  if (isDesktop()) {
    view.innerHTML = `<div class="page msg-split"><aside class="msg-aside" id="mlist"></aside><section class="msg-pane" id="mpane"></section></div>`;
    listInto($('#mlist', view), r, true);
    if (r.name === 'conv') return thread($('#mpane', view), r.param, true);
    $('#mpane', view).innerHTML = empty('chat', L('Sélectionnez une conversation', 'Select a conversation', 'اختر محادثة'), L('Vos échanges de projet restent séparés par professionnel.', 'Your project exchanges stay separate for each professional.', 'تبقى محادثات مشروعك منفصلة لكل مهني.'));
    return;
  }
  if (r.name === 'conv') return thread(view, r.param);
  listInto(view, r, false);
}

function listInto(host, r, split) {
  const all = api.conversations();
  const contacts = all.filter((c) => c.kind === 'contact');
  const proj = all.filter((c) => c.kind === 'project');
  const groups = {}; proj.forEach((c) => (groups[c.projectId] ||= []).push(c));
  const projects = Object.entries(groups).map(([pid, convs]) => ({ p: api.raw().projects.find((x) => x.id === pid), convs }));
  if (!proj.length && contacts.length) seg = seg === 'projects' && !proj.length ? 'contacts' : seg;
  host.innerHTML = `<div class="${split ? '' : 'page narrow'}"><h1 class="t-title page-title">${L('Messages', 'Messages', 'الرسائل')}</h1>
    <div class="seg glass" role="tablist"><button role="tab" data-seg="projects" aria-selected="${seg === 'projects'}">${L('Projets', 'Projects', 'المشاريع')} ${proj.length ? `· ${projects.length}` : ''}</button><button role="tab" data-seg="contacts" aria-selected="${seg === 'contacts'}">${L('Contacts', 'Contacts', 'جهات الاتصال')} ${contacts.length ? `· ${contacts.length}` : ''}</button></div>
    <div class="mt16">${seg === 'projects'
      ? (projects.length ? projects.map(({ p, convs }) => `<section class="pgroup"><a class="pgroup-head" href="#projet-${esc(p?.id)}"><span class="ic">${icon(p?.service === 'renovation' ? 'roller' : 'helmet')}</span><span><b>${esc(tx(p?.title))}</b><span class="t-small">${convs.length} ${L('professionnel(s) · une conversation chacun', 'professional(s) · one conversation each', 'مهني(ون) · محادثة لكل واحد')}</span></span>${icon('chevR', 'chev flip')}</a>${convs.map(row).join('')}</section>`).join('')
        : empty('team', L('Aucun espace projet', 'No project space yet', 'لا مساحة مشروع بعد'), L("Un espace s'ouvre automatiquement quand un professionnel confirme votre collaboration.", 'A space opens automatically once a professional confirms your collaboration.', 'تُفتح مساحة تلقائيًا عندما يؤكد مهني تعاونك.'), `<a class="btn btn-ink mt8" href="#construction">${L('Démarrer un projet', 'Start a project', 'ابدأ مشروعًا')}</a>`))
      : (contacts.length ? `<div class="group">${contacts.map(row).join('')}</div>` : empty('chat', L('Aucun contact', 'No contacts yet', 'لا جهات اتصال'), L('Contactez un professionnel ou un magasin depuis sa fiche.', 'Contact a professional or store from their profile.', 'تواصل مع مهني أو متجر من صفحته.'), `<a class="btn btn-ink mt8" href="#explorer">${L('Explorer', 'Explore', 'استكشف')}</a>`))}</div></div>`;
  on(host, 'click', '[data-seg]', (e, b) => { seg = b.dataset.seg; listInto(host, r, split); });
}

function bubble(m, c) {
  const me = api.currentUser();
  if (m.from === 'system') return `<div class="msg-sys">${esc(tx(m.text))}</div>`;
  const mine = m.from === me.id || (m.from === me.businessId && c.clientId !== me.id);
  const att = (m.attachments || []).map((a) => a.type?.startsWith('image') && a.data ? `<img class="msg-img" src="${esc(a.data)}" alt="${esc(a.name)}">` : `<span class="msg-file">${icon('file')}<span>${esc(a.name)}<br><small>${Math.round((a.size || 0) / 1024)} Ko</small></span></span>`).join('');
  return `<div class="msg ${mine ? 'me' : ''}">${att}${tx(m.text) ? `<p>${esc(tx(m.text))}</p>` : ''}<time>${time(m.at)}</time></div>`;
}

function thread(view, id, split = false) {
  const c = api.getConversation(id);
  if (!c) { view.innerHTML = `<div class="page">${pageHead('', { back: 'messages' })}${empty('lock', L('Conversation inaccessible', 'Conversation unavailable', 'محادثة غير متاحة'), L("Vous n'avez pas accès à cette conversation.", 'You do not have access to this conversation.', 'ليس لديك صلاحية على هذه المحادثة.'))}</div>`; return; }
  api.markConvRead(id);
  const o = otherOf(c); const p = c.projectId ? api.raw().projects.find((x) => x.id === c.projectId) : null;
  let pending = [];
  const days = (msgs) => { let last = ''; return msgs.map((m) => { const d = date(m.at, { weekday: 'long', day: 'numeric', month: 'long' }); const sep = d !== last ? `<div class="msg-day">${d}</div>` : ''; last = d; return sep + bubble(m, c); }).join(''); };
  view.innerHTML = `<div class="${split ? 'chat in-split' : 'page narrow chat'}">
    <header class="chat-head glass">${split ? '' : `<a class="iconbtn" href="#messages" data-back aria-label="${L('Retour', 'Back', 'رجوع')}">${icon('arrowL', 'flip')}</a>`}
      <a class="chat-who" href="${o.id.startsWith('b_') ? '#pro-' + esc(o.id) : '#messages'}">${avatar(o.name, null, 40)}<span><b>${esc(o.name)}</b><span class="t-small">${p ? `${L('Projet', 'Project', 'مشروع')} · ${esc(tx(p.title))}` : c.subject ? esc(c.subject) : L('Contact simple', 'Simple contact', 'تواصل بسيط')}</span></span></a>
      ${p ? `<a class="iconbtn" href="#projet-${esc(p.id)}" aria-label="${L("Ouvrir l'espace projet", 'Open project space', 'فتح مساحة المشروع')}">${icon('route')}</a>` : ''}</header>
    ${p ? `<div class="note mt12">${icon('lock')}<span>${L('Conversation privée entre vous et ce professionnel, au sein du projet. Les autres intervenants ne la voient pas.', 'Private conversation between you and this professional, inside the project. Other parties cannot see it.', 'محادثة خاصة بينك وبين هذا المهني داخل المشروع. لا يراها المتدخلون الآخرون.')}</span></div>` : ''}
    <div class="msgs" id="msgs">${c.messages.length ? days(c.messages) : `<p class="muted center mt24">${L('Écrivez votre premier message.', 'Write your first message.', 'اكتب رسالتك الأولى.')}</p>`}</div>
    <form class="composer chat-composer glass" id="cmp">
      <label class="iconbtn" aria-label="${L('Joindre un fichier', 'Attach a file', 'إرفاق ملف')}">${icon('clip')}<input type="file" id="att" hidden accept="image/*,.pdf,.dwg,.doc,.docx,.xls,.xlsx" multiple></label>
      <div class="cmp-mid"><div id="pend" class="pend"></div><label class="sr" for="mt">${L('Message', 'Message', 'رسالة')}</label><textarea id="mt" rows="1" maxlength="4000" placeholder="${L('Message…', 'Message…', 'رسالة…')}"></textarea></div>
      <button class="iconbtn send" aria-label="${L('Envoyer', 'Send', 'إرسال')}">${icon('send', 'flip')}</button></form></div>`;
  const box = $('#msgs', view); const ta = $('#mt', view);
  const scroll = () => (split ? (box.scrollTop = box.scrollHeight) : window.scrollTo({ top: document.body.scrollHeight }));
  setTimeout(scroll, 30);
  ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 140) + 'px'; });
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && window.matchMedia('(min-width:900px)').matches) { e.preventDefault(); $('#cmp', view).requestSubmit(); } });
  $('#att', view).onchange = async (e) => {
    for (const f of [...e.target.files].slice(0, 4)) { if (f.size > 8e6) { toast(L('Fichier trop lourd (8 Mo max).', 'File too large (8 MB max).', 'الملف كبير جدًا (8 ميغا كحد أقصى).')); continue; } pending.push(await readFile(f)); }
    $('#pend', view).innerHTML = pending.map((a, i) => `<span class="tag">${icon('file')}${esc(a.name)}<button type="button" data-unpend="${i}" aria-label="${L('Retirer', 'Remove', 'إزالة')}">×</button></span>`).join('');
    e.target.value = '';
  };
  on(view, 'click', '[data-unpend]', (e, b) => { pending.splice(+b.dataset.unpend, 1); $('#pend', view).innerHTML = pending.map((a, i) => `<span class="tag">${esc(a.name)}<button type="button" data-unpend="${i}">×</button></span>`).join(''); });
  $('#cmp', view).onsubmit = (e) => {
    e.preventDefault();
    try { const m = api.sendMessage(c.id, ta.value, pending); if (!m) return; ta.value = ''; ta.style.height = ''; pending = []; $('#pend', view).innerHTML = ''; box.innerHTML = days(c.messages); scroll(); }
    catch (er) { toast(er.message); }
  };
  const off = bus.on('notify', (n) => { if (n.link === 'conv-' + c.id) { box.innerHTML = days(api.getConversation(id).messages); scroll(); } });
  return off;
}
