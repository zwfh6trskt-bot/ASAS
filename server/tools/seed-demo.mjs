// Génère backend/db/005_demo_seed.sql à partir de assets/js/data/seed.js (contenu fictif, is_demo = true).
// Suppression complète du contenu démo plus tard : voir backend/db/README (delete ... where is_demo).
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import * as S from '../../assets/js/data/seed.js';
import { hashPassword } from '../auth.mjs';

const uuid = (k) => { const h = createHash('sha1').update('asas-demo:' + k).digest('hex'); return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${((parseInt(h[16], 16) & 3) | 8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`; };
const q = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : typeof v === 'boolean' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const j = (v) => `${q(JSON.stringify(v ?? null))}::jsonb`;
const arr = (a, t = 'text') => `ARRAY[${(a || []).map(q).join(',')}]::${t}[]`;
const ts = (ms) => `to_timestamp(${Math.round(ms / 1000)})`;
const out = ['-- Contenu de démonstration ASAS (fictif). Généré par server/tools/seed-demo.mjs — ne pas modifier à la main.', 'begin;'];
const ID = (k) => uuid(k);
const remap = (link) => link?.replace(/(conv|promo|admin|projet|publication|pro)-([\w]+)/, (m, p, x) => `${p}-${ID(x)}`);

const demoHash = await hashPassword(S.DEMO_PASSWORD);
const lockedHash = 'scrypt$00$00'; // propriétaires fictifs : connexion impossible
// Sécurité : le compte admin de démonstration est verrouillé en base (aucun mot de passe connu). Créez un vrai admin via server/tools/make-admin.mjs.
const users = [...S.USERS.map((u) => ({ ...u, hash: u.role === 'admin' ? lockedHash : demoHash }))];
for (const b of S.BUSINESSES) if (!b.ownerId) users.push({ id: 'owner_' + b.id, role: 'business', name: b.name, email: `owner-${b.id.replace(/_/g, '-')}@demo.asas`, phone: null, businessId: b.id, hash: lockedHash });
for (const u of users) {
  out.push(`insert into auth.users (id, email, password_hash) values (${q(ID(u.id))}, ${q(u.email)}, ${q(u.hash)}) on conflict do nothing;`);
  out.push(`insert into profiles (id, role, name, email, phone, is_demo) values (${q(ID(u.id))}, ${q(u.role)}, ${q(u.name)}, ${q(u.email)}, ${q(u.phone)}, true) on conflict do nothing;`);
}
for (const b of S.BUSINESSES) {
  const owner = b.ownerId || 'owner_' + b.id;
  out.push(`insert into businesses (id, owner_id, name, activity, trade, domains, prestations, description, services, specialties, wilaya, zone, address, phone, email, other, experience, status, submitted_at, decided_at, is_demo, portfolio_keys, created_at)
values (${q(ID(b.id))}, ${q(ID(owner))}, ${q(b.name)}, ${q(b.activity)}, ${q(b.trade || null)}, ${arr(b.domains, 'service_kind')}, ${arr(b.prestations)}, ${j(b.description)}, ${j(b.services)}, ${j(b.specialties)}, ${q(b.wilaya)}, ${q(b.zone)}, ${q(b.address)}, ${q(b.phone)}, ${q(b.email)}, ${q(b.other)}, ${q(b.experience ?? null)}, ${q(b.status)}, ${ts(b.createdAt)}, ${b.status === 'approved' ? ts(b.createdAt + 86400e3) : 'NULL'}, true, ${arr(b.portfolio)}, ${ts(b.createdAt)}) on conflict do nothing;`);
  for (const h of b.history || []) out.push(`insert into application_history (business_id, status, note, at, is_demo) values (${q(ID(b.id))}, ${q(h.status)}, ${q(h.by === 'demo' ? 'demo' : null)}, ${ts(h.at)}, ${h.by === 'demo'});`);
  for (const d of b.documents || []) out.push(`insert into files (owner_id, bucket, path, name, mime, size, kind, business_id) values (${q(ID(owner))}, 'db', '-', ${q(d.name)}, ${q(d.type)}, ${q(d.size)}, 'document', ${q(ID(b.id))});`);
}
for (const p of S.PRODUCTS) out.push(`insert into products (id, store_id, name, cat, sub, unit, price, price_status, delivery, style, tags, art, updated_at, is_demo) values (${q(ID(p.id))}, ${q(ID(p.storeId))}, ${j(p.name)}, ${q(p.cat)}, ${q(p.sub)}, ${q(p.unit)}, ${q(p.price)}, ${q(p.priceStatus)}, ${q(p.delivery)}, ${arr(p.style)}, ${arr(p.tags)}, ${q(p.art)}, ${ts(p.updatedAt)}, true) on conflict do nothing;`);
for (const p of S.POSTS) out.push(`insert into posts (id, business_id, kind, service, style, title, body, image_key, rights_declared, status, created_at, is_demo) values (${q(ID(p.id))}, ${q(ID(p.bizId))}, ${q(p.kind)}, ${q(p.service)}, ${q(p.style || null)}, ${j(p.title)}, ${j(p.text)}, ${q(p.img)}, true, 'approved', ${ts(p.at)}, true) on conflict do nothing;`);
for (const p of S.PROMOTIONS) {
  out.push(`insert into promotions (id, business_id, name, wilaya, zone, status, progress, delivery, floors, amenities, payment, seed, documents, is_demo, updated_at) values (${q(ID(p.id))}, ${q(ID(p.bizId))}, ${q(p.name)}, ${q(p.wilaya)}, ${q(p.zone)}, ${q(p.status)}, ${q(p.progress)}, ${p.delivery ? j(p.delivery) : 'NULL'}, ${q(p.floors)}, ${j(p.amenities)}, ${p.payment ? j(p.payment) : 'NULL'}, ${q(p.seed)}, ${j(p.documents)}, true, ${ts(p.updatedAt)}) on conflict do nothing;`);
  p.units.forEach((u, i) => out.push(`insert into promotion_units (id, promotion_id, type, surface, price, total, sold, reserved) values (${q(ID(p.id + ':' + i))}, ${q(ID(p.id))}, ${q(u.type)}, ${u.surface}, ${q(u.price)}, ${u.total}, ${u.sold}, ${u.reserved}) on conflict do nothing;`));
}
for (const p of S.PROJECTS) {
  const data = { ...p }; for (const k of ['id', 'ownerId', 'service', 'formula', 'title', 'budget', 'collabs', 'createdAt']) delete data[k];
  out.push(`insert into projects (id, owner_id, service, formula, title, data, budget, created_at) values (${q(ID(p.id))}, ${q(ID(p.ownerId))}, ${q(p.service)}, ${q(p.formula)}, ${j(p.title)}, ${j(data)}, ${q(p.budget)}, ${ts(p.createdAt)}) on conflict do nothing;`);
  const owner = S.USERS.find((u) => u.id === p.ownerId);
  for (const c of p.collabs) out.push(`insert into project_collabs (project_id, business_id, status, scope, requested_at, decided_at, client_id, client_name, project_title, service) values (${q(ID(p.id))}, ${q(ID(c.bizId))}, ${q(c.status)}, ${arr(c.scope)}, ${ts(c.at)}, ${ts(c.at)}, ${q(ID(p.ownerId))}, ${q(owner.name)}, ${j(p.title)}, ${q(p.service)}) on conflict do nothing;`);
}
for (const c of S.CONVERSATIONS) {
  const client = S.USERS.find((u) => u.id === c.clientId);
  const bizOwner = S.BUSINESSES.find((b) => b.id === c.bizId).ownerId || 'owner_' + c.bizId;
  out.push(`insert into conversations (id, kind, project_id, client_id, business_id, client_name, created_at) values (${q(ID(c.id))}, ${q(c.kind)}, ${c.projectId ? q(ID(c.projectId)) : 'NULL'}, ${q(ID(c.clientId))}, ${q(ID(c.bizId))}, ${q(client.name)}, ${ts(c.createdAt)}) on conflict do nothing;`);
  out.push('alter table messages disable trigger messages_notify;');
  for (const m of c.messages) { const asBiz = m.from === c.bizId; out.push(`insert into messages (id, conversation_id, sender_id, as_business, body, created_at) values (${q(ID(m.id + c.id))}, ${q(ID(c.id))}, ${q(ID(asBiz ? bizOwner : m.from))}, ${asBiz}, ${q(m.text.fr)}, ${ts(m.at)}) on conflict do nothing;`); }
  out.push('alter table messages enable trigger messages_notify;');
}
for (const n of S.NOTIFICATIONS) out.push(`insert into notifications (user_id, kind, title, body, link, read, at) values (${q(ID(n.userId))}, ${q(n.kind)}, ${j(n.title)}, ${j(n.body)}, ${q(remap(n.link))}, ${n.read}, ${ts(n.at)});`);
out.push('commit;');
writeFileSync(new URL('../../backend/db/005_demo_seed.sql', import.meta.url), out.join('\n') + '\n');
console.log('005_demo_seed.sql :', out.length, 'instructions');
