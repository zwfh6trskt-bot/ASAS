// Routes de l'API ASAS. Toutes les écritures passent par asUser() : les règles RLS de la base restent l'ultime garde-fou.
import { asUser, asSystem } from './db.mjs';
import { hashPassword, verifyPassword, createSession, destroySession } from './auth.mjs';

export class HttpError extends Error { constructor(status, code, fields) { super(code); this.status = status; this.fields = fields; } }
const bad = (fields) => { throw new HttpError(422, 'validation', fields); };
const need = (uid) => { if (!uid) throw new HttpError(401, 'auth'); };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const isId = (v) => typeof v === 'string' && UUID.test(v);
const id = (v) => (isId(v) ? v : bad({ id: 'invalid id' }));
const str = (v, max = 500) => (v == null ? null : String(v).trim().slice(0, max) || null);
const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e || '').trim());
const phoneNorm = (p) => String(p || '').replace(/[\s.-]/g, '');
const phoneOk = (p) => !p || /^(\+213|0)(5|6|7)\d{8}$/.test(phoneNorm(p)) || /^(\+213|0)[2-4]\d{7}$/.test(phoneNorm(p));
const T = (s) => ({ fr: s, en: s, ar: s });
const SERVICES = ['construction', 'renovation', 'decoration', 'promotion'];
const ACTIVITIES = ['architecte', 'bet', 'ingenieur', 'geotechnique', 'geometre', 'entreprise', 'entrepreneur', 'artisan', 'decorateur', 'magasin', 'promoteur'];
const UNITS = ['sac50', 'kg', 'tonne', 'm3', 'piece', 'm2', 'ml', 'barre12', 'pot15', 'rouleau', 'couronne', 'ensemble'];
const ART = ['cement', 'rebar', 'brick', 'sand', 'gravel', 'concrete', 'plaster', 'membrane', 'insulation', 'pipe', 'cable', 'door', 'window', 'tile', 'paint', 'basin', 'faucet', 'kitchen', 'sofa', 'table', 'lamp', 'chair', 'mirror', 'vase'];
const MIME_OK = /^(image\/(webp|png|jpeg|gif)|application\/pdf|application\/vnd\.openxmlformats-officedocument\.[a-z.]+|application\/msword|application\/vnd\.ms-excel|image\/vnd\.dwg|application\/acad|application\/octet-stream)$/;

// Fichier envoyé en data: URL → { mime, buf } (taille et type contrôlés)
function decodeFile(f, maxBytes = 8 * 1024 * 1024) {
  if (!f || typeof f.data !== 'string') return null;
  const m = /^data:([\w/.+-]+);base64,(.+)$/s.exec(f.data); if (!m) return null;
  if (!MIME_OK.test(m[1])) bad({ file: 'type de fichier non autorisé' });
  const buf = Buffer.from(m[2], 'base64'); if (buf.length > maxBytes) bad({ file: 'fichier trop lourd' });
  return { mime: m[1], buf, name: str(f.name, 160) || 'fichier', size: buf.length };
}
async function insertFile(q, uid, f, extra) {
  const d = decodeFile(f); if (!d) return null;
  const r = await q(`insert into files (owner_id, bucket, path, name, mime, size, data, kind, business_id, post_id, message_id, conversation_id, project_id)
    values ($1, 'db', '-', $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) returning id`,
    [uid, d.name, d.mime, d.size, d.buf, extra.kind, extra.business_id || null, extra.post_id || null, extra.message_id || null, extra.conversation_id || null, extra.project_id || null]);
  return r[0].id;
}
const notify = (sys, userId, kind, title, body, link) => userId && sys('insert into notifications (user_id, kind, title, body, link) values ($1, $2, $3::jsonb, $4::jsonb, $5) returning id', [userId, kind, JSON.stringify(title), JSON.stringify(body ?? {}), link]);
const mail = (sys, to, template, subject, body) => to && sys(`insert into email_outbox (template, to_address, subject, body, status) values ($1, $2, $3, $4,
  case when (select value::text from settings where key = 'emails_active') = 'true' then 'queued' else 'simulated' end) returning id`, [template, to, subject, body]);
const setting = async (sys, key) => (await sys('select value from settings where key = $1', [key]))[0]?.value;

/* ======================== Table des routes ======================== */
export const routes = [];
const R = (method, path, handler, opts = {}) => routes.push({ method, re: new RegExp('^' + path.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), handler, ...opts });

R('GET', '/api/health', async () => ({ ok: true, service: 'asas-api' }));

R('GET', '/api/snapshot', async ({ uid }) => (await asUser(uid, (q) => q('select api_snapshot() as s')))[0].s);

/* ---------------- Authentification ---------------- */
R('POST', '/api/auth/signup', async ({ body, setSession }) => {
  const e = {};
  const name = str(body.name, 120), email = str(body.email, 200)?.toLowerCase(), phone = str(body.phone, 20);
  if (!name || name.length < 2) e.name = 'name';
  if (!emailOk(email)) e.email = 'email';
  if (!phoneOk(phone)) e.phone = 'phone';
  if (!body.password || String(body.password).length < 8 || String(body.password).length > 200) e.password = 'password';
  if (body.honeypot) e.name = 'bot';
  if (Object.keys(e).length) bad(e);
  const role = body.role === 'business' ? 'business' : 'client';
  const hash = await hashPassword(String(body.password));
  const userId = await asSystem(async (q) => {
    if ((await q('select id from auth.users where lower(email) = $1', [email])).length) bad({ email: 'exists' });
    const u = (await q('insert into auth.users (email, password_hash) values ($1, $2) returning id', [email, hash]))[0].id;
    await q('insert into profiles (id, role, name, email, phone, lang) values ($1, $2, $3, $4, $5, $6) returning id', [u, role, name, email, phone ? phoneNorm(phone) : null, ['fr', 'ar', 'en'].includes(body.lang) ? body.lang : 'fr']);
    await q('insert into notifications (user_id, kind, title, body, link) values ($1, $2, $3::jsonb, $4::jsonb, $5) returning id', [u, 'welcome', JSON.stringify({ fr: 'Bienvenue sur ASAS', en: 'Welcome to ASAS', ar: 'مرحبًا بك في أساس' }),
      JSON.stringify(role === 'business' ? { fr: 'Complétez votre dossier professionnel.', en: 'Complete your professional file.', ar: 'أكمل ملفك المهني.' } : { fr: 'Votre espace est prêt.', en: 'Your space is ready.', ar: 'مساحتك جاهزة.' }), role === 'business' ? 'inscription-pro' : 'profil']);
    return u;
  });
  await setSession(userId);
  return { ok: true };
}, { rate: [5, 600] });

R('POST', '/api/auth/login', async ({ body, setSession }) => {
  const email = str(body.email, 200)?.toLowerCase();
  const row = (await asSystem((q) => q('select id, password_hash from auth.users where lower(email) = $1', [email || ''])))[0];
  const ok = row && (await verifyPassword(String(body.password || ''), row.password_hash));
  if (!ok) throw new HttpError(401, 'credentials');
  await setSession(row.id);
  return { ok: true };
}, { rate: [8, 600] });

R('POST', '/api/auth/logout', async ({ token, clearSession }) => { await destroySession(token); clearSession(); return { ok: true }; });

R('PATCH', '/api/me', async ({ uid, body }) => {
  need(uid);
  const e = {}; const name = str(body.name, 120), email = str(body.email, 200)?.toLowerCase(), phone = str(body.phone, 20);
  if (!name || name.length < 2) e.name = 'name'; if (!emailOk(email)) e.email = 'email'; if (!phoneOk(phone)) e.phone = 'phone';
  if (Object.keys(e).length) bad(e);
  await asUser(uid, async (q, sys) => {
    if ((await sys('select id from auth.users where lower(email) = $1 and id <> $2', [email, uid])).length) bad({ email: 'exists' });
    await sys('update auth.users set email = $1 where id = $2 returning id', [email, uid]);
    let avatar;
    if (body.avatar === null) avatar = null; else if (typeof body.avatar === 'string' && body.avatar.startsWith('data:')) avatar = await insertFile(q, uid, { data: body.avatar, name: 'avatar' }, { kind: 'avatar' });
    await q(`update profiles set name = $1, email = $2, phone = $3, lang = coalesce($4, lang) ${avatar !== undefined ? ', avatar_file = $6' : ''} where id = $5 returning id`,
      avatar !== undefined ? [name, email, phone ? phoneNorm(phone) : null, ['fr', 'ar', 'en'].includes(body.lang) ? body.lang : null, uid, avatar] : [name, email, phone ? phoneNorm(phone) : null, ['fr', 'ar', 'en'].includes(body.lang) ? body.lang : null, uid]);
  });
  return { ok: true };
});

/* ---------------- Candidature Business (§13) ---------------- */
R('PUT', '/api/business', async ({ uid, body: b }) => {
  need(uid);
  const e = {};
  if (!str(b.name) || str(b.name).length < 2) e.name = 'name';
  if (!ACTIVITIES.includes(b.activity)) e.activity = 'activity';
  if (!str(b.description, 1500) || str(b.description, 1500).length < 30) e.description = 'description';
  if (!/^\d{2}$/.test(b.wilaya || '')) e.wilaya = 'wilaya';
  if (!phoneOk(b.phone) || !b.phone) e.phone = 'phone';
  if (!emailOk(b.email)) e.email = 'email';
  if (!b.consent) e.consent = 'consent';
  if (Object.keys(e).length) bad(e);
  const lines = (s) => String(s || '').split(/\n|,/).map((x) => x.trim()).filter(Boolean).slice(0, 30).map(T);
  return asUser(uid, async (q, sys) => {
    const me = (await q('select role, name from profiles where id = $1', [uid]))[0];
    if (me?.role !== 'business') throw new HttpError(403, 'forbidden');
    const existing = (await q('select id, status from businesses where owner_id = $1', [uid]))[0];
    const vals = [str(b.name, 160), b.activity, str(b.trade, 40), (b.domains || []).filter((d) => SERVICES.includes(d)), (b.prestations || []).map((x) => str(x, 40)).filter(Boolean).slice(0, 20),
      JSON.stringify(T(str(b.description, 1500))), JSON.stringify(lines(b.services)), JSON.stringify(lines(b.specialties)), b.wilaya, str(b.address, 300), phoneNorm(b.phone), str(b.email, 200),
      str(b.other, 300), b.experience === '' || b.experience == null ? null : Math.max(0, Math.min(80, parseInt(b.experience, 10) || 0)), str(b.extra, 2000), !!b.rights];
    let bizId;
    if (existing) {
      if (!['pending', 'info_requested'].includes(existing.status)) throw new HttpError(409, 'locked');
      bizId = existing.id;
      await q(`update businesses set name=$1, activity=$2, trade=$3, domains=$4::service_kind[], prestations=$5, description=$6::jsonb, services=$7::jsonb, specialties=$8::jsonb, wilaya=$9, address=$10, phone=$11, email=$12, other=$13, experience=$14, extra=$15, rights_declared=$16,
        status='pending', submitted_at=now() where id=$17 returning id`, [...vals, bizId]);
    } else {
      bizId = isId(b.id) ? b.id : null;
      bizId = (await q(`insert into businesses (id, owner_id, name, activity, trade, domains, prestations, description, services, specialties, wilaya, address, phone, email, other, experience, extra, rights_declared, status)
        values (coalesce($18::uuid, gen_random_uuid()), $17, $1,$2,$3,$4::service_kind[],$5,$6::jsonb,$7::jsonb,$8::jsonb,$9,$10,$11,$12,$13,$14,$15,$16,'pending') returning id`, [...vals, uid, bizId]))[0].id;
    }
    // Fichiers : on garde ceux déjà en base (référencés par URL), on ajoute les nouveaux.
    const keep = [...(b.documents || []), ...(b.portfolio || [])].map((f) => /^\/api\/files\/([0-9a-f-]{36})$/.exec(f?.data || '')?.[1]).filter(Boolean);
    await q('delete from files where business_id = $1 and owner_id = $2 and kind in (\'document\', \'portfolio\') and not (id = any($3::uuid[])) returning id', [bizId, uid, keep]);
    for (const f of (b.documents || []).slice(0, 8)) await insertFile(q, uid, f, { kind: 'document', business_id: bizId });
    for (const f of (b.portfolio || []).slice(0, 6)) await insertFile(q, uid, f, { kind: 'portfolio', business_id: bizId });
    await q('select 1 as ok from submit_application($1)', [bizId]);
    await notify(sys, uid, 'application', { fr: 'Candidature envoyée', en: 'Application sent', ar: 'تم إرسال الطلب' }, { fr: 'Votre profil sera publié après validation par ASAS.', en: 'Your profile will be published once ASAS approves it.', ar: 'سيُنشر ملفك بعد موافقة أساس.' }, 'espace-pro');
    return { id: bizId };
  });
}, { rate: [6, 600], maxBody: 60e6 });

/* ---------------- Administration (§14) ---------------- */
R('POST', '/api/admin/decide', async ({ uid, body }) => {
  need(uid);
  if (!['approved', 'rejected', 'info_requested'].includes(body.decision)) bad({ decision: 'decision' });
  if (body.decision !== 'approved' && String(body.message || '').trim().length < 5) bad({ message: 'message' });
  await asUser(uid, (q) => q('select 1 as ok from decide_application($1, $2::app_status, $3)', [id(body.id), body.decision, str(body.message, 1000) || '']));
  return { ok: true };
});
R('PUT', '/api/admin/emails', async ({ uid, body }) => {
  need(uid);
  for (const k of ['contact', 'admin', 'support']) if (!emailOk(body[k])) bad({ [k]: 'email' });
  await asUser(uid, async (q) => {
    const r = await q("update settings set value = $1::jsonb where key = 'emails' returning key", [JSON.stringify({ contact: body.contact.trim(), admin: body.admin.trim(), support: body.support.trim() })]);
    if (!r.length) throw new HttpError(403, 'forbidden');
    await q("update settings set value = $1::jsonb where key = 'emails_active' returning key", [JSON.stringify(!!body.active)]);
    await q("insert into audit_log (by_user, kind, data) values ($1, 'emails', $2::jsonb) returning id", [uid, JSON.stringify(body)]).catch(() => {});
  });
  return { ok: true };
});
R('POST', '/api/admin/posts/:id', async ({ uid, params, body }) => {
  need(uid);
  await asUser(uid, async (q, sys) => {
    const r = await q('update posts set status = $1 where id = $2 returning business_id, title', [body.ok ? 'approved' : 'rejected', id(params.id)]);
    if (!r.length) throw new HttpError(403, 'forbidden');
    const owner = (await sys('select owner_id from businesses where id = $1', [r[0].business_id]))[0]?.owner_id;
    await notify(sys, owner, 'post', body.ok ? { fr: 'Publication validée', en: 'Post approved', ar: 'تم قبول المنشور' } : { fr: 'Publication non retenue', en: 'Post not approved', ar: 'لم يُقبل المنشور' }, r[0].title, body.ok ? 'publication-' + params.id : 'espace-pro');
  });
  return { ok: true };
});

/* ---------------- Assistance (§15) ---------------- */
R('POST', '/api/support', async ({ uid, body }) => {
  const subject = str(body.subject, 120), message = str(body.message, 3000);
  if (!subject || subject.length < 3) bad({ subject: 'subject' }); if (!message || message.length < 10) bad({ message: 'message' });
  await asUser(uid, async (q, sys) => {
    const from = uid ? (await q('select email from profiles where id = $1', [uid]))[0]?.email : body.email;
    if (!emailOk(from)) bad({ email: 'email' });
    const to = (await setting(sys, 'emails'))?.support;
    await mail(sys, to, 'support', `[ASAS Support] ${subject}`, `${from}\n\n${message}`);
  });
  return { ok: true };
}, { rate: [4, 600] });

/* ---------------- Produits (§18) ---------------- */
R('PUT', '/api/products', async ({ uid, body: p }) => {
  need(uid);
  const e = {}; if (!str(p.name) || str(p.name).length < 2) e.name = 'name'; if (!UNITS.includes(p.unit)) e.unit = 'unit'; if (!['gros', 'technique', 'finition'].includes(p.cat)) e.cat = 'cat';
  const price = p.price === '' || p.price == null ? null : Math.round(+p.price); if (price !== null && !(price > 0)) e.price = 'price';
  if (Object.keys(e).length) bad(e);
  return asUser(uid, async (q) => {
    const status = price == null ? 'request' : p.priceStatus === 'indicative' ? 'indicative' : 'confirmed';
    const delivery = p.delivery === 'yes' || p.delivery === true ? true : p.delivery === 'no' || p.delivery === false ? false : null;
    const args = [JSON.stringify(T(str(p.name, 160))), p.cat, str(p.sub, 40), p.unit, price, status, delivery, ART.includes(p.art) ? p.art : 'tile'];
    const r = isId(p.id) && (await q('select id from products where id = $1 and store_id = my_business()', [p.id])).length
      ? await q('update products set name=$1::jsonb, cat=$2, sub=$3, unit=$4, price=$5, price_status=$6::price_status, delivery=$7, art=$8, updated_at=now() where id=$9 and store_id = my_business() returning id', [...args, p.id])
      : await q('insert into products (id, store_id, name, cat, sub, unit, price, price_status, delivery, art) values (coalesce($9::uuid, gen_random_uuid()), my_business(), $1::jsonb,$2,$3,$4,$5,$6::price_status,$7,$8) returning id', [...args, isId(p.id) ? p.id : null]);
    if (!r.length) throw new HttpError(403, 'forbidden');
    return { id: r[0].id };
  });
});
R('POST', '/api/products/confirm', async ({ uid }) => { need(uid); await asUser(uid, (q) => q("update products set updated_at = now(), price_status = 'confirmed' where store_id = my_business() and price is not null returning id")); return { ok: true }; });

/* ---------------- Publications ---------------- */
R('POST', '/api/posts', async ({ uid, body: p }) => {
  need(uid);
  if (!str(p.title, 90)) bad({ title: 'title' }); if (p.img && !p.rights) bad({ rights: 'rights' });
  return asUser(uid, async (q, sys) => {
    const r = await q(`insert into posts (id, business_id, kind, service, title, body, image_key, rights_declared, status) values (coalesce($1::uuid, gen_random_uuid()), my_business(), 'realisation', $2::service_kind, $3::jsonb, $4::jsonb, $5, $6, 'pending') returning id`,
      [isId(p.id) ? p.id : null, SERVICES.includes(p.service) ? p.service : null, JSON.stringify(T(str(p.title, 90))), JSON.stringify(T(str(p.text, 800) || '')), p.img ? null : 'svc-' + (SERVICES.includes(p.service) ? p.service : 'construction'), !!p.rights]);
    if (p.img) await insertFile(q, uid, p.img, { kind: 'post', post_id: r[0].id });
    for (const a of await sys("select id from profiles where role = 'admin'")) await notify(sys, a.id, 'post', { fr: 'Publication à modérer', en: 'Post to moderate', ar: 'منشور للمراجعة' }, T(str(p.title, 90)), 'admin');
    return { id: r[0].id };
  });
}, { maxBody: 12e6 });
R('POST', '/api/posts/:id/like', async ({ uid, params }) => {
  need(uid);
  return asUser(uid, async (q) => {
    const del = await q('delete from post_likes where post_id = $1 and user_id = $2 returning post_id', [id(params.id), uid]);
    if (!del.length) await q('insert into post_likes (post_id, user_id) values ($1, $2) returning post_id', [params.id, uid]);
    return { liked: !del.length };
  });
});
R('POST', '/api/posts/:id/comments', async ({ uid, params, body }) => {
  need(uid); const text = str(body.text, 600); if (!text) bad({ text: 'text' });
  return asUser(uid, async (q, sys) => {
    const me = (await q('select name from profiles where id = $1', [uid]))[0];
    await q('insert into post_comments (id, post_id, user_id, body, author_name) values (coalesce($1::uuid, gen_random_uuid()), $2, $3, $4, $5) returning id', [isId(body.id) ? body.id : null, id(params.id), uid, text, me.name]);
    const owner = (await sys('select b.owner_id from posts p join businesses b on b.id = p.business_id where p.id = $1', [params.id]))[0]?.owner_id;
    if (owner !== uid) await notify(sys, owner, 'comment', T(me.name), T(text.slice(0, 90)), 'publication-' + params.id);
    return { ok: true };
  });
}, { rate: [10, 60] });

/* ---------------- Promotions (§11) ---------------- */
R('PUT', '/api/promotions/:id/units', async ({ uid, params, body }) => {
  need(uid);
  await asUser(uid, async (q) => {
    for (const u of body.units || []) {
      const t = Math.max(0, +u.total | 0), s = Math.max(0, +u.sold | 0), r = Math.max(0, +u.reserved | 0);
      if (s + r > t) bad({ form: 'inventory' });
      const ok = await q('update promotion_units set total=$1, sold=$2, reserved=$3, price=$4 where id=$5 and promotion_id=$6 returning id', [t, s, r, u.price == null || u.price === '' ? null : Math.round(+u.price), id(u.id), id(params.id)]);
      if (!ok.length) throw new HttpError(403, 'forbidden');
    }
    await q('update promotions set updated_at = now() where id = $1 returning id', [params.id]);
  });
  return { ok: true };
});
R('POST', '/api/promotions/:id/lead', async ({ uid, params, body }) => {
  need(uid); const message = str(body.message, 2000); if (!message || message.length < 5) bad({ message: 'message' });
  await asUser(uid, async (q, sys) => {
    const p = (await q('select p.name, p.business_id, b.email from promotions p join businesses b on b.id = p.business_id where p.id = $1', [id(params.id)]))[0];
    if (!p) throw new HttpError(404, 'notfound');
    await q('insert into leads (promotion_id, business_id, user_id, unit_type, phone, message) values ($1,$2,$3,$4,$5,$6) returning id', [params.id, p.business_id, uid, str(body.type, 5), str(body.phone, 20), message]);
    const me = (await q('select name, email from profiles where id = $1', [uid]))[0];
    await mail(sys, p.email, 'lead', `[ASAS] Demande d'information — ${p.name}`, `${me.name} · ${me.email}\n${message}`);
  });
  return { ok: true };
}, { rate: [5, 600] });

/* ---------------- Favoris (§7) ---------------- */
R('PUT', '/api/favorites', async ({ uid, body }) => {
  need(uid);
  if (!['product', 'business', 'post', 'promotion', 'style'].includes(body.type)) bad({ type: 'type' });
  const itemId = str(body.id, 60); if (!itemId) bad({ id: 'id' });
  await asUser(uid, (q) => (body.on
    ? q('insert into favorites (user_id, item_type, item_id) values ($1,$2,$3) on conflict do nothing returning item_id', [uid, body.type, itemId])
    : q('delete from favorites where user_id=$1 and item_type=$2 and item_id=$3 returning item_id', [uid, body.type, itemId])));
  return { ok: true };
});

/* ---------------- Projets & collaboration (§8.3, §9, §16) ---------------- */
const projectData = (d) => { const x = { ...(d || {}) }; for (const k of ['id', 'ownerId', 'service', 'formula', 'title', 'budget', 'collabs', 'createdAt', 'proOnly']) delete x[k]; const s = JSON.stringify(x); if (s.length > 2e6) bad({ data: 'too large' }); return s; };
R('POST', '/api/projects', async ({ uid, body: p }) => {
  need(uid); if (!SERVICES.includes(p.service) || p.service === 'promotion') bad({ service: 'service' });
  return asUser(uid, async (q, sys) => {
    const r = await q('insert into projects (id, owner_id, service, formula, title, data, budget) values (coalesce($1::uuid, gen_random_uuid()), $2, $3::service_kind, $4, $5::jsonb, $6::jsonb, $7) returning id',
      [isId(p.id) ? p.id : null, uid, p.service, p.formula >= 1 && p.formula <= 5 ? p.formula : null, JSON.stringify(p.title || T('Projet')), projectData(p), p.budget > 0 ? Math.round(p.budget) : null]);
    await notify(sys, uid, 'project', { fr: 'Projet créé', en: 'Project created', ar: 'تم إنشاء المشروع' }, p.title || {}, 'projet-' + r[0].id);
    return { id: r[0].id };
  });
}, { maxBody: 4e6 });
R('PATCH', '/api/projects/:id', async ({ uid, params, body: p }) => {
  need(uid);
  await asUser(uid, async (q) => {
    const r = await q('update projects set title = $1::jsonb, data = $2::jsonb, budget = $3, formula = coalesce($4, formula) where id = $5 and owner_id = $6 returning id',
      [JSON.stringify(p.title), projectData(p), p.budget > 0 ? Math.round(p.budget) : null, p.formula >= 1 && p.formula <= 5 ? p.formula : null, id(params.id), uid]);
    if (!r.length) throw new HttpError(403, 'forbidden');
    await q('update project_collabs set project_title = $1::jsonb where project_id = $2 returning project_id', [JSON.stringify(p.title), params.id]);
  });
  return { ok: true };
}, { maxBody: 4e6 });
R('DELETE', '/api/projects/:id', async ({ uid, params }) => { need(uid); await asUser(uid, (q) => q('delete from projects where id = $1 and owner_id = $2 returning id', [id(params.id), uid])); return { ok: true }; });
R('POST', '/api/projects/:id/collabs', async ({ uid, params, body }) => {
  need(uid);
  await asUser(uid, async (q, sys) => {
    const p = (await q('select title, service from projects where id = $1 and owner_id = $2', [id(params.id), uid]))[0]; if (!p) throw new HttpError(403, 'forbidden');
    const b = (await q("select id, owner_id from businesses where id = $1 and status = 'approved'", [id(body.bizId)]))[0]; if (!b) throw new HttpError(404, 'notfound');
    const me = (await q('select name from profiles where id = $1', [uid]))[0];
    await q(`insert into project_collabs (project_id, business_id, status, scope, client_id, client_name, project_title, service) values ($1,$2,'requested',$3,$4,$5,$6::jsonb,$7::service_kind)
      on conflict (project_id, business_id) do update set status = 'requested', scope = excluded.scope, requested_at = now() where project_collabs.status = 'declined' returning project_id`,
      [params.id, b.id, (body.scope || []).map((x) => str(x, 40)).filter(Boolean), uid, me.name, JSON.stringify(p.title), p.service]);
    await notify(sys, b.owner_id, 'collab', { fr: 'Nouvelle demande de collaboration', en: 'New collaboration request', ar: 'طلب تعاون جديد' }, p.title, 'espace-pro');
  });
  return { ok: true };
});
R('POST', '/api/projects/:id/respond', async ({ uid, params, body }) => {
  need(uid);
  const r = await asUser(uid, (q) => q('select respond_collab($1, $2, coalesce($3::uuid, gen_random_uuid())) as conv', [id(params.id), !!body.accept, isId(body.convId) ? body.convId : null]));
  return { convId: r[0].conv };
});

/* ---------------- Messages (§16) ---------------- */
R('POST', '/api/conversations', async ({ uid, body }) => {
  need(uid);
  return asUser(uid, async (q) => {
    const b = (await q("select id from businesses where id = $1 and status = 'approved'", [id(body.bizId)]))[0]; if (!b) throw new HttpError(404, 'notfound');
    const ex = (await q("select id from conversations where kind = 'contact' and client_id = $1 and business_id = $2", [uid, b.id]))[0];
    if (ex) return { id: ex.id };
    const me = (await q('select name from profiles where id = $1', [uid]))[0];
    const r = await q("insert into conversations (id, kind, client_id, business_id, subject, client_name) values (coalesce($1::uuid, gen_random_uuid()), 'contact', $2, $3, $4, $5) returning id", [isId(body.id) ? body.id : null, uid, b.id, str(body.subject, 160), me.name]);
    return { id: r[0].id };
  });
});
R('POST', '/api/conversations/:id/messages', async ({ uid, params, body }) => {
  need(uid); const text = str(body.text, 4000);
  if (!text && !(body.attachments || []).length) bad({ text: 'empty' });
  return asUser(uid, async (q) => {
    const c = (await q('select id, client_id, business_id from conversations where id = $1', [id(params.id)]))[0]; if (!c) throw new HttpError(403, 'forbidden');
    const asBiz = c.client_id !== uid;
    const m = (await q('insert into messages (id, conversation_id, sender_id, as_business, body) values (coalesce($1::uuid, gen_random_uuid()), $2, $3, $4, $5) returning id', [isId(body.id) ? body.id : null, c.id, uid, asBiz, text]))[0];
    for (const a of (body.attachments || []).slice(0, 4)) await insertFile(q, uid, a, { kind: 'attachment', message_id: m.id, conversation_id: c.id });
    await q('insert into conversation_reads (conversation_id, user_id) values ($1, $2) on conflict (conversation_id, user_id) do update set read_at = now() returning user_id', [c.id, uid]);
    return { id: m.id };
  });
}, { rate: [30, 60], maxBody: 40e6 });
R('POST', '/api/conversations/:id/read', async ({ uid, params }) => {
  need(uid);
  await asUser(uid, (q) => q('insert into conversation_reads (conversation_id, user_id) values ($1, $2) on conflict (conversation_id, user_id) do update set read_at = now() returning user_id', [id(params.id), uid]));
  return { ok: true };
});

/* ---------------- Notifications (§17) ---------------- */
R('POST', '/api/notifications/read', async ({ uid, body }) => { need(uid); await asUser(uid, (q) => (body.all ? q('update notifications set read = true where user_id = $1 returning id', [uid]) : q('update notifications set read = true where id = $1 returning id', [id(body.id)]))); return { ok: true }; });
R('POST', '/api/notifications/clear', async ({ uid, body }) => { need(uid); await asUser(uid, (q) => (body.all ? q('delete from notifications where user_id = $1 returning id', [uid]) : q('delete from notifications where id = $1 returning id', [id(body.id)]))); return { ok: true }; });

/* ---------------- Fichiers ---------------- */
R('GET', '/api/files/:id', async ({ uid, params }) => {
  const f = (await asUser(uid, (q) => q("select name, mime, encode(data, 'base64') as b64 from files where id = $1", [id(params.id)])))[0];
  if (!f) throw new HttpError(404, 'notfound');
  return { __file: { name: f.name, mime: f.mime, buf: Buffer.from(f.b64 || '', 'base64') } };
});
