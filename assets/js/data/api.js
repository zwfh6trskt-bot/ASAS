// Couche de services métier — seul point d'accès aux données pour les pages.
// Les règles de permission sont appliquées ici (et, en production, dupliquées côté base par RLS).
import { ls, uid, bus } from '../core/dom.js';
import { tx, L } from '../core/i18n.js';
import { CONFIG } from '../config.js';
import * as store from './store.js';
import { search as runSearch } from './search.js';
import { SERVICES, ACTIVITIES, TRADES } from './content.js';

const SESSION = 'asas.session';
let me = null;
const db = () => store.data();
const commit = () => store.save();
const err = (code, msg) => Object.assign(new Error(msg || code), { code });

/* ---------------- Mode serveur (API /api) ---------------- */
// En mode serveur, les lectures restent synchrones sur un cache (instantané filtré par RLS) ; chaque écriture est
// appliquée localement puis envoyée à l'API dans une file ordonnée. En cas de refus, le cache est rechargé.
let remote = false;
export const isRemote = () => remote;
const FIELD_MSG = { email: () => L('Adresse e-mail invalide.', 'Invalid email address.', 'بريد إلكتروني غير صالح.'), exists: () => L('Un compte existe déjà avec cet e-mail.', 'An account already uses this email.', 'يوجد حساب بهذا البريد.'), phone: () => L('Numéro algérien attendu (ex. 0550 12 34 56).', 'Algerian number expected (e.g. 0550 12 34 56).', 'رقم جزائري مطلوب.'), password: () => L('8 caractères minimum.', 'At least 8 characters.', '8 أحرف على الأقل.'), name: () => L('Indiquez votre nom.', 'Enter your name.', 'أدخل اسمك.') };
async function call(method, path, body) {
  let r;
  try { r = await fetch(path, { method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-ASAS': '1' }, body: body === undefined ? undefined : JSON.stringify(body) }); }
  catch { throw err('network', L('Connexion impossible. Vérifiez votre réseau.', 'Cannot connect. Check your network.', 'تعذر الاتصال. تحقق من الشبكة.')); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const fields = j.fields ? Object.fromEntries(Object.entries(j.fields).map(([k, v]) => [k, (FIELD_MSG[v] || FIELD_MSG[k] || (() => L('Valeur invalide.', 'Invalid value.', 'قيمة غير صالحة.')))()])) : undefined;
    const msg = j.error === 'credentials' ? L('E-mail ou mot de passe incorrect.', 'Incorrect email or password.', 'البريد الإلكتروني أو كلمة المرور غير صحيحة.') : j.error === 'rate' ? L('Trop de tentatives. Patientez quelques instants.', 'Too many attempts. Please wait a moment.', 'محاولات كثيرة. يرجى الانتظار قليلًا.') : L("L'action n'a pas pu être enregistrée.", 'The action could not be saved.', 'تعذر حفظ الإجراء.');
    throw Object.assign(err(j.error || 'server', msg), { fields, status: r.status });
  }
  return j;
}
let queue = Promise.resolve();
function push(method, path, body, { resync = false } = {}) {
  if (!remote) return;
  queue = queue.then(() => call(method, path, body)).then(() => resync && refresh()).catch((e) => { bus.emit('remote:error', e); return refresh().catch(() => {}); });
  return queue;
}
const flush = () => queue;
export async function refresh() {
  if (!remote) return;
  const before = new Set(db()?.notifications?.map((n) => n.id) || []);
  const snap = await call('GET', '/api/snapshot');
  store.loadRemote(snap);
  me = snap.me ? db().users.find((u) => u.id === snap.me.id) : null;
  if (before.size) for (const n of notifications()) if (!before.has(n.id) && !n.read) bus.emit('notify', { ...n, banner: true });
  bus.emit('remote:sync');
}

/* ---------------- Initialisation & session ---------------- */
export async function init() {
  if (CONFIG.backend !== 'local') {
    try { const h = await fetch('/api/health', { credentials: 'same-origin' }); remote = h.ok && (await h.json()).service === 'asas-api'; } catch { remote = false; }
    if (remote) { await refresh(); setInterval(() => { if (document.visibilityState === 'visible') refresh().catch(() => {}); }, 25000); return me; }
  }
  await store.load();
  const s = ls.get(SESSION);
  me = s && s.exp > Date.now() ? db().users.find((u) => u.id === s.userId) || null : null;
  return me;
}
export const currentUser = () => me;
export const isGuest = () => !me;
export const myBusiness = () => (me?.businessId ? db().businesses.find((b) => b.id === me.businessId) : null);

const throttle = new Map();
function guardRate(key, max = 5, windowMs = 30000) {
  const t = Date.now(); const arr = (throttle.get(key) || []).filter((x) => t - x < windowMs);
  if (arr.length >= max) throw err('rate', L('Trop de tentatives. Patientez quelques instants.', 'Too many attempts. Please wait a moment.', 'محاولات كثيرة. يرجى الانتظار قليلًا.'));
  arr.push(t); throttle.set(key, arr);
}
const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e || '').trim());
const phoneOk = (p) => !p || /^(\+213|0)(5|6|7)\d{8}$/.test(String(p).replace(/[\s.-]/g, '')) || /^(\+213|0)[2-4]\d{7}$/.test(String(p).replace(/[\s.-]/g, ''));
export const validators = { emailOk, phoneOk };

export async function login(email, password) {
  guardRate('login', 6, 60000);
  if (remote) { await call('POST', '/api/auth/login', { email, password }); await refresh(); bus.emit('auth', me); return me; }
  const u = db().users.find((x) => x.email.toLowerCase() === String(email).trim().toLowerCase());
  const c = u && db().creds[u.id];
  if (!u || !c) throw err('auth', L('E-mail ou mot de passe incorrect.', 'Incorrect email or password.', 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'));
  const { hash } = await store.hashPassword(password, c.salt);
  if (hash !== c.hash) throw err('auth', L('E-mail ou mot de passe incorrect.', 'Incorrect email or password.', 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'));
  me = u; ls.set(SESSION, { userId: u.id, exp: Date.now() + 30 * 86400000 });
  bus.emit('auth', me); return me;
}
export function logout() {
  if (remote) { me = null; call('POST', '/api/auth/logout').finally(() => refresh().then(() => bus.emit('auth', null))); return; }
  me = null; ls.del(SESSION); bus.emit('auth', null);
}

export async function signup({ role, name, email, phone, password, honeypot }) {
  if (honeypot) throw err('bot', 'Rejected');
  guardRate('signup', 3, 60000);
  const e = {};
  if (!name || name.trim().length < 2) e.name = L('Indiquez votre nom.', 'Enter your name.', 'أدخل اسمك.');
  if (!emailOk(email)) e.email = L('Adresse e-mail invalide.', 'Invalid email address.', 'بريد إلكتروني غير صالح.');
  else if (db().users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) e.email = L('Un compte existe déjà avec cet e-mail.', 'An account already uses this email.', 'يوجد حساب بهذا البريد.');
  if (!phoneOk(phone)) e.phone = L('Numéro algérien attendu (ex. 0550 12 34 56).', 'Algerian number expected (e.g. 0550 12 34 56).', 'رقم جزائري مطلوب (مثال 0550123456).');
  if (!password || password.length < 8) e.password = L('8 caractères minimum.', 'At least 8 characters.', '8 أحرف على الأقل.');
  if (Object.keys(e).length) throw Object.assign(err('validation'), { fields: e });
  if (remote) { await call('POST', '/api/auth/signup', { role, name, email, phone, password, lang: document.documentElement.lang }); await refresh(); bus.emit('auth', me); return me; }
  const u = { id: uid('u_'), role: role === 'business' ? 'business' : 'client', name: name.trim(), email: email.trim(), phone: phone?.trim() || null, avatar: null, createdAt: Date.now() };
  db().users.push(u); db().creds[u.id] = await store.hashPassword(password); commit();
  me = u; ls.set(SESSION, { userId: u.id, exp: Date.now() + 30 * 86400000 });
  notify(u.id, { kind: 'welcome', title: L('Bienvenue sur ASAS', 'Welcome to ASAS', 'مرحبًا بك في أساس'), body: role === 'business' ? L('Complétez votre dossier professionnel.', 'Complete your professional file.', 'أكمل ملفك المهني.') : L('Votre espace est prêt.', 'Your space is ready.', 'مساحتك جاهزة.'), link: role === 'business' ? 'inscription-pro' : 'profil' }, false);
  bus.emit('auth', me); return u;
}
export function updateMe(patch) {
  if (!me) throw err('auth');
  const e = {};
  if ('email' in patch && !emailOk(patch.email)) e.email = L('Adresse e-mail invalide.', 'Invalid email address.', 'بريد إلكتروني غير صالح.');
  if ('phone' in patch && !phoneOk(patch.phone)) e.phone = L('Numéro algérien attendu.', 'Algerian number expected.', 'رقم جزائري مطلوب.');
  if ('name' in patch && (!patch.name || patch.name.trim().length < 2)) e.name = L('Indiquez votre nom.', 'Enter your name.', 'أدخل اسمك.');
  if (Object.keys(e).length) throw Object.assign(err('validation'), { fields: e });
  Object.assign(me, patch); commit();
  if (remote) push('PATCH', '/api/me', { name: me.name, email: me.email, phone: me.phone, avatar: 'avatar' in patch ? patch.avatar : undefined, lang: document.documentElement.lang }, { resync: true });
  bus.emit('auth', me); return me;
}

/* ---------------- Visibilité des professionnels ---------------- */
export const visibleBiz = (b) => !!b && (b.status === 'approved' || me?.role === 'admin' || (me && b.ownerId === me.id));
export const publicBiz = (b) => !!b && b.status === 'approved';
export function getBusiness(id) { const b = db().businesses.find((x) => x.id === id); return visibleBiz(b) ? b : null; }
export function listBusinesses({ activity, trade, domain, wilaya, excludeShops = false } = {}) {
  return db().businesses.filter((b) => publicBiz(b)
    && (!activity || (Array.isArray(activity) ? activity.includes(b.activity) : b.activity === activity))
    && (!trade || b.trade === trade) && (!domain || b.domains?.includes(domain)) && (!wilaya || b.wilaya === wilaya)
    && (!excludeShops || (b.activity !== 'magasin' && b.activity !== 'promoteur')));
}
export function activityLabel(b) { return b.trade ? tx(TRADES[b.trade]) : tx(ACTIVITIES[b.activity]); }

/* ---------------- Candidature Business (§13) ---------------- */
export async function submitApplication(form) {
  if (!me || me.role !== 'business') throw err('auth');
  if (form.honeypot) throw err('bot');
  guardRate('apply', 3, 60000);
  const e = {};
  if (!form.name || form.name.trim().length < 2) e.name = L('Nom requis.', 'Name required.', 'الاسم مطلوب.');
  if (!form.activity) e.activity = L("Choisissez un type d'activité.", 'Choose an activity type.', 'اختر نوع النشاط.');
  if (!form.description || form.description.trim().length < 30) e.description = L('Décrivez votre activité (30 caractères minimum).', 'Describe your activity (min. 30 characters).', 'صف نشاطك (30 حرفًا على الأقل).');
  if (!form.wilaya) e.wilaya = L('Wilaya requise.', 'Wilaya required.', 'الولاية مطلوبة.');
  if (!form.phone || !phoneOk(form.phone)) e.phone = L('Téléphone algérien valide requis.', 'Valid Algerian phone required.', 'رقم هاتف جزائري صالح مطلوب.');
  if (!emailOk(form.email)) e.email = L('E-mail professionnel invalide.', 'Invalid business email.', 'بريد مهني غير صالح.');
  if (form.portfolio?.length && !form.rights) e.rights = L('Confirmez vos droits sur les photos déposées.', 'Confirm your rights to the uploaded photos.', 'أكّد حقوقك على الصور المرفوعة.');
  if (!form.consent) e.consent = L('Votre accord est nécessaire.', 'Your consent is required.', 'موافقتك ضرورية.');
  if (Object.keys(e).length) throw Object.assign(err('validation'), { fields: e });
  if (remote) {
    const r = await call('PUT', '/api/business', { ...form, id: myBusiness()?.id || uid(), portfolio: form.portfolio || [], documents: form.documents || [] });
    await refresh(); return db().businesses.find((b) => b.id === r.id);
  }
  const existing = myBusiness();
  const b = existing || { id: uid('b_'), ownerId: me.id, createdAt: Date.now(), reviews: [], collabCount: null, history: [] };
  const text = (s) => ({ fr: s, en: s, ar: s });
  Object.assign(b, {
    name: form.name.trim(), activity: form.activity, trade: form.trade || null, domains: form.domains || [], prestations: form.prestations || [],
    description: text(form.description.trim()), services: (form.services || '').split(/\n|,/).map((s) => s.trim()).filter(Boolean).map(text),
    specialties: (form.specialties || '').split(/\n|,/).map((s) => s.trim()).filter(Boolean).map(text),
    wilaya: form.wilaya, zone: null, address: form.address?.trim() || null, phone: form.phone, email: form.email.trim(), other: form.other?.trim() || null,
    experience: form.experience ? +form.experience : null, portfolioUploads: form.portfolio || [], portfolio: [], documents: form.documents || [], extra: form.extra?.trim() || null,
    rightsDeclared: !!form.rights, status: 'pending', submittedAt: Date.now(),
  });
  b.history.push({ at: Date.now(), status: 'pending', by: me.id, note: existing ? 'resubmitted' : 'submitted' });
  if (!existing) { db().businesses.push(b); me.businessId = b.id; }
  commit();
  const s = db().settings.emails;
  await sendMail('application_new', s.admin, `[ASAS] ${L('Nouvelle candidature Business', 'New Business application', 'طلب أعمال جديد')} — ${b.name}`, `${b.name}\n${tx(ACTIVITIES[b.activity])}\n${b.email} · ${b.phone}\n#admin-${b.id}`);
  db().users.filter((u) => u.role === 'admin').forEach((a) => notify(a.id, { kind: 'application', title: L('Nouvelle candidature Business', 'New Business application', 'طلب أعمال جديد'), body: b.name, link: 'admin-' + b.id }));
  notify(me.id, { kind: 'application', title: L('Candidature envoyée', 'Application sent', 'تم إرسال الطلب'), body: L('Votre profil sera publié après validation par ASAS.', 'Your profile will be published once ASAS approves it.', 'سيُنشر ملفك بعد موافقة أساس.'), link: 'espace-pro' });
  return b;
}

/* ---------------- Administration (§14) ---------------- */
const requireAdmin = () => { if (me?.role !== 'admin') throw err('forbidden', L('Accès réservé aux administrateurs.', 'Administrators only.', 'للمسؤولين فقط.')); };
export function listApplications(status) { requireAdmin(); return db().businesses.filter((b) => b.history?.some((h) => h.by !== 'demo') || b.status !== 'approved').filter((b) => !status || status === 'all' || b.status === status).sort((a, b) => (b.submittedAt || b.createdAt) - (a.submittedAt || a.createdAt)); }
export function getApplication(id) { requireAdmin(); return db().businesses.find((b) => b.id === id) || null; }
export async function decide(id, decision, message = '') {
  requireAdmin();
  const b = db().businesses.find((x) => x.id === id); if (!b) throw err('notfound');
  if ((decision === 'rejected' || decision === 'info_requested') && message.trim().length < 5) throw Object.assign(err('validation'), { fields: { message: L('Ajoutez un message pour le professionnel.', 'Add a message for the professional.', 'أضف رسالة للمهني.') } });
  if (remote) { await call('POST', '/api/admin/decide', { id, decision, message }); await refresh(); return db().businesses.find((x) => x.id === id); }
  b.status = decision; b.decidedAt = Date.now();
  b.history.push({ at: Date.now(), status: decision, by: me.id, note: message.trim() || null });
  commit();
  const title = { approved: L('Candidature approuvée', 'Application approved', 'تمت الموافقة على الطلب'), rejected: L('Candidature refusée', 'Application declined', 'تم رفض الطلب'), info_requested: L('Informations complémentaires demandées', 'More information requested', 'مطلوب معلومات إضافية') }[decision];
  const body = decision === 'approved' ? L('Votre profil, vos services et vos annonces sont désormais visibles.', 'Your profile, services and listings are now visible.', 'ملفك وخدماتك وإعلاناتك أصبحت مرئية.') : message.trim();
  if (b.ownerId) notify(b.ownerId, { kind: 'application', title, body, link: 'espace-pro' });
  if (b.email) await sendMail('decision', b.email, `[ASAS] ${title}`, body);
  audit('decision', { id, decision });
  return b;
}
export function getSettings() { requireAdmin(); return db().settings; }
export function saveEmails(emails) {
  requireAdmin(); const e = {};
  for (const k of ['contact', 'admin', 'support']) if (!emailOk(emails[k])) e[k] = L('Adresse invalide.', 'Invalid address.', 'عنوان غير صالح.');
  if (Object.keys(e).length) throw Object.assign(err('validation'), { fields: e });
  db().settings.emails = { contact: emails.contact.trim(), admin: emails.admin.trim(), support: emails.support.trim() };
  db().settings.emailsActive = !!emails.active; commit(); audit('emails', db().settings.emails);
  push('PUT', '/api/admin/emails', { ...db().settings.emails, active: !!emails.active }, { resync: true });
}
export function outbox() { requireAdmin(); return [...db().outbox].reverse(); }
export function pendingPosts() { requireAdmin(); return db().posts.filter((p) => p.status === 'pending'); }
export function moderatePost(id, ok) {
  requireAdmin(); const p = db().posts.find((x) => x.id === id); if (!p) return;
  p.status = ok ? 'approved' : 'rejected'; commit();
  push('POST', '/api/admin/posts/' + id, { ok: !!ok }, { resync: true });
  const b = db().businesses.find((x) => x.id === p.bizId);
  if (b?.ownerId) notify(b.ownerId, { kind: 'post', title: ok ? L('Publication validée', 'Post approved', 'تم قبول المنشور') : L('Publication non retenue', 'Post not approved', 'لم يُقبل المنشور'), body: tx(p.title), link: ok ? 'publication-' + p.id : 'espace-pro' });
}
function audit(kind, data) { db().audit.push({ at: Date.now(), by: me?.id, kind, data }); commit(); }
export const stats = () => { requireAdmin(); const b = db().businesses; return { pending: b.filter((x) => x.status === 'pending').length, info: b.filter((x) => x.status === 'info_requested').length, approved: b.filter((x) => x.status === 'approved').length, rejected: b.filter((x) => x.status === 'rejected').length, posts: db().posts.filter((p) => p.status === 'pending').length }; };

/* ---------------- Service e-mail (§15) ---------------- */
// Prototype : enregistré dans la file d'envoi. Production : Edge Function « send-email » (secrets côté serveur uniquement).
async function sendMail(template, to, subject, body) {
  db().outbox.push({ id: uid('mail_'), at: Date.now(), template, to, subject, body, status: db().settings.emailsActive ? 'queued' : 'simulated' });
  commit();
}
export async function sendSupport({ subject, message, email, honeypot }) {
  if (honeypot) throw err('bot'); guardRate('support', 3, 60000);
  const e = {};
  if (!subject || subject.trim().length < 3) e.subject = L('Objet requis.', 'Subject required.', 'الموضوع مطلوب.');
  if (!message || message.trim().length < 10) e.message = L('Décrivez votre demande.', 'Describe your request.', 'صف طلبك.');
  const from = me?.email || email; if (!emailOk(from)) e.email = L('E-mail invalide.', 'Invalid email.', 'بريد غير صالح.');
  if (Object.keys(e).length) throw Object.assign(err('validation'), { fields: e });
  if (remote) { await call('POST', '/api/support', { subject, message, email }); return; }
  await sendMail('support', db().settings.emails.support, `[ASAS Support] ${subject.trim()}`, `${from}\n\n${message.trim()}`);
}

/* ---------------- Produits & magasins (§18) ---------------- */
export function listProducts({ cat, sub, storeId, wilaya, confirmedOnly, delivery, style, q } = {}) {
  const biz = Object.fromEntries(db().businesses.map((b) => [b.id, b]));
  return db().products.filter((p) => publicBiz(biz[p.storeId]) || (me && biz[p.storeId]?.ownerId === me.id))
    .filter((p) => (!cat || p.cat === cat) && (!sub || p.sub === sub) && (!storeId || p.storeId === storeId) && (!wilaya || biz[p.storeId]?.wilaya === wilaya)
      && (!confirmedOnly || p.priceStatus === 'confirmed') && (!delivery || p.delivery === true) && (!style || p.style?.includes(style)));
}
export const getProduct = (id) => { const p = db().products.find((x) => x.id === id); return p && getBusiness(p.storeId) ? p : null; };
export function saveProduct(p) {
  const b = myBusiness(); if (!b || b.activity !== 'magasin') throw err('forbidden');
  const e = {}; if (!p.name || p.name.trim().length < 2) e.name = L('Nom requis.', 'Name required.', 'الاسم مطلوب.'); if (!p.unit) e.unit = L('Unité requise.', 'Unit required.', 'الوحدة مطلوبة.');
  if (p.price !== null && p.price !== '' && (isNaN(+p.price) || +p.price <= 0)) e.price = L('Prix invalide.', 'Invalid price.', 'سعر غير صالح.');
  if (Object.keys(e).length) throw Object.assign(err('validation'), { fields: e });
  const price = p.price === '' || p.price == null ? null : Math.round(+p.price);
  const rec = p.id ? db().products.find((x) => x.id === p.id && x.storeId === b.id) : { id: uid('p_'), storeId: b.id, art: 'tile', tags: [] };
  Object.assign(rec, { name: { fr: p.name, en: p.name, ar: p.name }, cat: p.cat, sub: p.sub || null, unit: p.unit, price, priceStatus: price == null ? 'request' : p.priceStatus || 'confirmed', delivery: p.delivery === '' ? null : p.delivery === 'yes', updatedAt: Date.now(), art: p.art || rec.art });
  if (!p.id) db().products.push(rec); commit();
  push('PUT', '/api/products', { id: rec.id, name: p.name, cat: p.cat, sub: p.sub, unit: p.unit, price, priceStatus: p.priceStatus, delivery: p.delivery, art: rec.art }, { resync: true });
  return rec;
}
export function confirmPrices() { const b = myBusiness(); if (!b) return; db().products.filter((p) => p.storeId === b.id && p.price != null).forEach((p) => { p.updatedAt = Date.now(); p.priceStatus = 'confirmed'; }); commit(); push('POST', '/api/products/confirm', {}); }
export function stalePrices() { const b = myBusiness(); if (!b) return []; return db().products.filter((p) => p.storeId === b.id && Date.now() - p.updatedAt > CONFIG.priceStaleDays * 86400000); }

/* ---------------- Publications (§6.4, §20) ---------------- */
export function listPosts({ bizId, service, style, kind } = {}) {
  return db().posts.filter((p) => p.status === 'approved' && publicBiz(db().businesses.find((b) => b.id === p.bizId)))
    .filter((p) => (!bizId || p.bizId === bizId) && (!service || p.service === service) && (!style || p.style === style) && (!kind || p.kind === kind)).sort((a, b) => b.at - a.at);
}
export const getPost = (id) => { const p = db().posts.find((x) => x.id === id); if (!p) return null; const b = db().businesses.find((x) => x.id === p.bizId); return p.status === 'approved' || me?.role === 'admin' || b?.ownerId === me?.id ? p : null; };
export function toggleLike(id) { if (!me) throw err('auth'); const p = getPost(id); const i = p.likes.indexOf(me.id); i >= 0 ? p.likes.splice(i, 1) : p.likes.push(me.id); commit(); push('POST', `/api/posts/${id}/like`, {}); return i < 0; }
export function addComment(id, text) {
  if (!me) throw err('auth'); guardRate('comment', 5, 30000);
  const t = String(text || '').trim(); if (t.length < 1 || t.length > 600) throw err('validation');
  const p = getPost(id); const cid = uid('cm_'); p.comments.push({ id: cid, userId: me.id, name: me.name, text: t, at: Date.now() }); commit();
  push('POST', `/api/posts/${id}/comments`, { id: cid, text: t });
  const b = db().businesses.find((x) => x.id === p.bizId); if (b?.ownerId && b.ownerId !== me.id) notify(b.ownerId, { kind: 'comment', title: me.name, body: t.slice(0, 90), link: 'publication-' + p.id });
}
export function createPost({ title, text, service, img, rights }) {
  const b = myBusiness(); if (!b || b.status !== 'approved') throw err('forbidden');
  if (!title?.trim()) throw Object.assign(err('validation'), { fields: { title: L('Titre requis.', 'Title required.', 'العنوان مطلوب.') } });
  if (img && !rights) throw Object.assign(err('validation'), { fields: { rights: L('Confirmez vos droits sur la photo.', 'Confirm your rights to the photo.', 'أكّد حقوقك على الصورة.') } });
  const t = (s) => ({ fr: s, en: s, ar: s });
  const p = { id: uid('po_'), bizId: b.id, kind: 'realisation', service, title: t(title.trim()), text: t((text || '').trim()), upload: img || null, img: img ? null : 'svc-' + (service || 'construction'), at: Date.now(), status: 'pending', likes: [], comments: [], rightsDeclared: !!rights };
  db().posts.push(p); commit();
  push('POST', '/api/posts', { id: p.id, title, text, service, img, rights }, { resync: true });
  db().users.filter((u) => u.role === 'admin').forEach((a) => notify(a.id, { kind: 'post', title: L('Publication à modérer', 'Post to moderate', 'منشور للمراجعة'), body: b.name, link: 'admin' }));
  return p;
}

/* ---------------- Promotions (§11) ---------------- */
export function listPromotions() { return db().promotions.filter((p) => publicBiz(db().businesses.find((b) => b.id === p.bizId))); }
export const getPromotion = (id) => listPromotions().find((p) => p.id === id) || null;
export function updateUnits(promoId, units) {
  const b = myBusiness(); const p = db().promotions.find((x) => x.id === promoId);
  if (!b || !p || p.bizId !== b.id) throw err('forbidden');
  for (const u of units) if (u.sold + u.reserved > u.total) throw err('validation', L('Vendus + réservés dépassent le total.', 'Sold + reserved exceed total.', 'المباع + المحجوز يتجاوز المجموع.'));
  p.units = units; p.updatedAt = Date.now(); commit();
  push('PUT', `/api/promotions/${promoId}/units`, { units }, { resync: true });
}
export async function contactPromoter(promoId, { message, phone, type, honeypot }) {
  if (!me) throw err('auth'); if (honeypot) throw err('bot'); guardRate('lead', 3, 60000);
  const p = getPromotion(promoId); const b = db().businesses.find((x) => x.id === p.bizId);
  if (!message || message.trim().length < 5) throw Object.assign(err('validation'), { fields: { message: L('Écrivez votre message.', 'Write your message.', 'اكتب رسالتك.') } });
  push('POST', `/api/promotions/${promoId}/lead`, { message: message.trim(), phone, type });
  db().leads.push({ id: uid('ld_'), promoId, bizId: b.id, userId: me.id, type: type || null, phone: phone || me.phone, message: message.trim(), at: Date.now() });
  const conv = startContact(b.id, `${p.name}${type ? ' · ' + type : ''}`, message.trim());
  if (b.email && !remote) await sendMail('lead', b.email, `[ASAS] ${L('Demande d\'information', 'Information request', 'طلب معلومات')} — ${p.name}`, `${me.name} · ${me.email}\n${message.trim()}`);
  return conv;
}

/* ---------------- Favoris (§7) ---------------- */
const favKey = () => me?.id;
export function favorites() { return me ? (db().favorites[favKey()] || []) : []; }
export const isFav = (type, id) => favorites().some((f) => f.type === type && f.id === id);
export function toggleFav(type, id) {
  if (!me) throw err('auth');
  const list = db().favorites[favKey()] || (db().favorites[favKey()] = []);
  const i = list.findIndex((f) => f.type === type && f.id === id);
  if (i >= 0) list.splice(i, 1); else list.unshift({ type, id, at: Date.now() });
  commit(); push('PUT', '/api/favorites', { type, id, on: i < 0 }); bus.emit('favs'); return i < 0;
}
// Résolution d'un favori : l'élément reste listé même s'il n'est plus disponible (§7).
export function resolveFav(f) {
  const d = db();
  const item = f.type === 'product' ? d.products.find((x) => x.id === f.id) : f.type === 'business' ? d.businesses.find((x) => x.id === f.id) : f.type === 'post' ? d.posts.find((x) => x.id === f.id) : f.type === 'promotion' ? d.promotions.find((x) => x.id === f.id) : f.type === 'style' ? { id: f.id } : null;
  const available = !!item && (f.type === 'business' ? publicBiz(item) : f.type === 'post' ? item.status === 'approved' : true);
  return { ...f, item, available };
}

/* ---------------- Projets & collaboration (§8.3, §9, §16) ---------------- */
export function myProjects() { return me ? db().projects.filter((p) => p.ownerId === me.id).sort((a, b) => b.createdAt - a.createdAt) : []; }
export function getProject(id) {
  const p = db().projects.find((x) => x.id === id); if (!p || !me) return null;
  if (p.ownerId === me.id) return { project: p, role: 'owner' };
  const c = p.collabs?.find((x) => x.bizId === me.businessId && x.status === 'confirmed');
  if (c) return { project: p, role: 'pro', collab: c }; // vue limitée au périmètre de la mission
  return null;
}
export function createProject(data) {
  if (!me) throw err('auth');
  const p = { id: uid('prj_'), ownerId: me.id, createdAt: Date.now(), collabs: [], expenses: [], checks: {}, ...data };
  db().projects.push(p); commit();
  push('POST', '/api/projects', p);
  notify(me.id, { kind: 'project', title: L('Projet créé', 'Project created', 'تم إنشاء المشروع'), body: tx(p.title), link: 'projet-' + p.id }, false);
  return p;
}
export function updateProject(id, patch) { const r = getProject(id); if (!r || r.role !== 'owner') throw err('forbidden'); Object.assign(r.project, patch); commit(); push('PATCH', '/api/projects/' + id, r.project); return r.project; }
export function deleteProject(id) { const r = getProject(id); if (!r || r.role !== 'owner') throw err('forbidden'); db().projects = db().projects.filter((p) => p.id !== id); db().conversations = db().conversations.filter((c) => c.projectId !== id); commit(); push('DELETE', '/api/projects/' + id); }
// Prestations déjà couvertes par des collaborations confirmées → jamais reproposées (§8.2).
export function coveredPrestations(project) { return new Set((project.collabs || []).filter((c) => c.status === 'confirmed' || c.status === 'requested').flatMap((c) => c.scope || [])); }
export function requestCollab(projectId, bizId, scope) {
  const r = getProject(projectId); if (!r || r.role !== 'owner') throw err('forbidden');
  const b = db().businesses.find((x) => x.id === bizId); if (!publicBiz(b)) throw err('notfound');
  const p = r.project; if (p.collabs.some((c) => c.bizId === bizId && c.status !== 'declined')) return p;
  p.collabs.push({ bizId, status: 'requested', scope: scope?.length ? scope : b.prestations || [], at: Date.now() }); commit();
  push('POST', `/api/projects/${projectId}/collabs`, { bizId, scope: p.collabs.at(-1).scope });
  if (b.ownerId) notify(b.ownerId, { kind: 'collab', title: L('Nouvelle demande de collaboration', 'New collaboration request', 'طلب تعاون جديد'), body: tx(p.title), link: 'espace-pro' });
  return p;
}
export function proRequests() {
  const b = myBusiness(); if (!b) return [];
  return db().projects.flatMap((p) => (p.collabs || []).filter((c) => c.bizId === b.id).map((c) => ({ project: p, collab: c, client: db().users.find((u) => u.id === p.ownerId) })));
}
// Confirmation par le professionnel : crée l'espace de collaboration (une conversation par professionnel).
export function respondCollab(projectId, accept) {
  const b = myBusiness(); const p = db().projects.find((x) => x.id === projectId);
  const c = p?.collabs.find((x) => x.bizId === b?.id); if (!c) throw err('forbidden');
  c.status = accept ? 'confirmed' : 'declined'; c.decidedAt = Date.now();
  let conv = null;
  if (accept) {
    conv = { id: uid('c_'), kind: 'project', projectId: p.id, clientId: p.ownerId, bizId: b.id, createdAt: Date.now(), messages: [{ id: uid('m'), from: 'system', text: { fr: 'Collaboration confirmée. Cet espace est partagé uniquement entre vous deux.', en: 'Collaboration confirmed. This space is shared only between you two.', ar: 'تم تأكيد التعاون. هذه المساحة مشتركة بينكما فقط.' }, at: Date.now() }] };
    db().conversations.push(conv);
    b.collabCount = (b.collabCount || 0) + 1;
  }
  commit();
  push('POST', `/api/projects/${projectId}/respond`, { accept: !!accept, convId: conv?.id }, { resync: true });
  notify(p.ownerId, { kind: 'collab', title: accept ? L('Collaboration confirmée', 'Collaboration confirmed', 'تم تأكيد التعاون') : L('Demande déclinée', 'Request declined', 'تم رفض الطلب'), body: `${b.name} · ${tx(p.title)}`, link: accept ? 'conv-' + conv.id : 'projet-' + p.id });
  return conv;
}

/* ---------------- Messages (§16) ---------------- */
const canSeeConv = (c) => me && (c.clientId === me.id || (me.businessId && c.bizId === me.businessId));
export function conversations() { return db().conversations.filter(canSeeConv).sort((a, b) => (b.messages.at(-1)?.at || b.createdAt) - (a.messages.at(-1)?.at || a.createdAt)); }
export const getConversation = (id) => { const c = db().conversations.find((x) => x.id === id); return c && canSeeConv(c) ? c : null; };
export function startContact(bizId, subject, text) {
  if (!me) throw err('auth');
  const b = db().businesses.find((x) => x.id === bizId); if (!publicBiz(b)) throw err('notfound');
  let c = db().conversations.find((x) => x.kind === 'contact' && x.clientId === me.id && x.bizId === bizId);
  if (!c) { c = { id: uid('c_'), kind: 'contact', clientId: me.id, bizId, subject: subject || null, createdAt: Date.now(), messages: [] }; db().conversations.push(c); push('POST', '/api/conversations', { id: c.id, bizId, subject: subject || null }); }
  if (text) sendMessage(c.id, text); else commit();
  return c;
}
export function sendMessage(convId, text, attachments = []) {
  const c = getConversation(convId); if (!c) throw err('forbidden'); guardRate('msg:' + convId, 8, 10000);
  const t = String(text || '').trim(); if (!t && !attachments.length) return null;
  if (t.length > 4000) throw err('validation');
  const asBiz = me.businessId && c.bizId === me.businessId && c.clientId !== me.id;
  const m = { id: uid('m'), from: asBiz ? c.bizId : me.id, text: t, attachments, at: Date.now() };
  c.messages.push(m); c.readBy = { ...(c.readBy || {}), [me.id]: Date.now() }; commit();
  push('POST', `/api/conversations/${c.id}/messages`, { id: m.id, text: t, attachments });
  const b = db().businesses.find((x) => x.id === c.bizId);
  const recipient = asBiz ? c.clientId : b?.ownerId;
  if (recipient) notify(recipient, { kind: 'message', title: asBiz ? b.name : me.name, body: t || L('Pièce jointe', 'Attachment', 'مرفق'), link: 'conv-' + c.id });
  return m;
}
export function markConvRead(id) { const c = getConversation(id); if (!c) return; const last = c.messages.at(-1)?.at || 0; if ((c.readBy?.[me.id] || 0) >= last) return; c.readBy = { ...(c.readBy || {}), [me.id]: Date.now() }; commit(); push('POST', `/api/conversations/${id}/read`, {}); }
export function unreadConvs() { return conversations().filter((c) => { const last = c.messages.at(-1); if (!last) return false; const mine = last.from === me.id || last.from === me.businessId && c.clientId !== me.id; return !mine && (c.readBy?.[me.id] || 0) < last.at; }).length; }
export const nameOf = (id) => db().users.find((u) => u.id === id)?.name || db().businesses.find((b) => b.id === id)?.name || 'ASAS';

/* ---------------- Notifications (§17) ---------------- */
export function notify(userId, n, banner = true) {
  const rec = { id: uid('n_'), userId, read: false, at: Date.now(), ...n };
  db().notifications.push(rec); commit();
  if (me && userId === me.id) bus.emit('notify', { ...rec, banner });
}
export const notifications = () => (me ? db().notifications.filter((n) => n.userId === me.id).sort((a, b) => b.at - a.at) : []);
export const unreadCount = () => notifications().filter((n) => !n.read).length;
export function markRead(id) { const n = db().notifications.find((x) => x.id === id && x.userId === me?.id); if (n && !n.read) { n.read = true; commit(); push('POST', '/api/notifications/read', { id }); bus.emit('notifs'); } }
export function markAllRead() { notifications().forEach((n) => (n.read = true)); commit(); push('POST', '/api/notifications/read', { all: true }); bus.emit('notifs'); }
export function clearNotif(id) { db().notifications = db().notifications.filter((n) => !(n.id === id && n.userId === me?.id)); commit(); push('POST', '/api/notifications/clear', { id }); bus.emit('notifs'); }
export function clearAll() { db().notifications = db().notifications.filter((n) => n.userId !== me?.id); commit(); push('POST', '/api/notifications/clear', { all: true }); bus.emit('notifs'); }

/* ---------------- Recherche ---------------- */
export const search = (q) => runSearch(db(), q, { visibleBiz: publicBiz });
export const raw = () => db(); // lecture seule pour l'affichage (listes complètes)
export const serviceById = (id) => SERVICES.find((s) => s.id === id);
export async function resetDemo() { if (remote) return refresh(); await store.reset(); logout(); }
export { flush };
