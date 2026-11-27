-- ASAS — couche API : sessions, fichiers en base (V1), colonnes d'affichage, instantané JSON sous RLS.

-- Sessions (cookie HttpOnly ; seul le hash du jeton est stocké)
create table if not exists auth.sessions (
  token_hash text primary key,
  user_id    uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists sessions_user on auth.sessions(user_id);

-- Colonnes nécessaires à l'interface
alter table products        add column if not exists art text;
alter table posts           add column if not exists image_key text;
alter table post_comments   add column if not exists author_name text;
alter table promotions      add column if not exists seed int;
alter table promotions      add column if not exists documents jsonb not null default '[]';
alter table businesses      add column if not exists portfolio_keys text[] not null default '{}';
alter table businesses      add column if not exists logo_file uuid;
alter table project_collabs add column if not exists client_id uuid references profiles on delete cascade;
alter table project_collabs add column if not exists client_name text;
alter table project_collabs add column if not exists project_title jsonb;
alter table project_collabs add column if not exists service service_kind;
alter table conversations   add column if not exists client_name text;
alter table profiles        add column if not exists avatar_file uuid;
alter table profiles        add column if not exists is_demo boolean not null default false;
alter table application_history add column if not exists is_demo boolean not null default false;
alter table posts           add column if not exists is_demo boolean not null default false;
alter table files           add column if not exists data bytea;     -- V1 : petits fichiers en base ; à migrer vers un stockage objet
alter table files           add column if not exists post_id uuid references posts on delete cascade;
alter table files           add column if not exists message_id uuid references messages on delete cascade;
alter table files           add column if not exists conversation_id uuid references conversations on delete cascade;
alter table files drop constraint if exists files_size_max;
alter table files add constraint files_size_max check (data is null or octet_length(data) <= 8 * 1024 * 1024);

-- Lecture des fichiers : documents (propriétaire/admin), portfolio public après approbation, pièces jointes des participants, images de publications approuvées, avatars.
drop policy if exists "files owner/admin" on files;
drop policy if exists "files read" on files;
create policy "files read" on files for select using (
  owner_id = auth.uid() or is_admin()
  or (project_id is not null and is_project_member(project_id))
  or (kind = 'portfolio' and exists (select 1 from businesses b where b.id = files.business_id and b.status = 'approved'))
  or (kind = 'post' and exists (select 1 from posts p where p.id = files.post_id and p.status = 'approved'))
  or (kind = 'avatar')
  or (conversation_id is not null and exists (select 1 from conversations c where c.id = files.conversation_id and (c.client_id = auth.uid() or c.business_id = my_business())))
);
drop policy if exists "files delete own" on files;
create policy "files delete own" on files for delete using (owner_id = auth.uid());

-- Les professionnels voient les demandes qui les concernent ; le client peut annuler une demande.
drop policy if exists "projects pro read" on projects;
drop policy if exists "settings read emails" on settings;

-- Étape et pièces d'un projet, pour un professionnel dont la collaboration est confirmée (jamais le budget).
create or replace function pro_project_info(p uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('chapter', pr.data->'chapter', 'rooms', coalesce((select jsonb_agg(jsonb_build_object('id', r->'id', 'type', r->'type', 'label', r->'label', 'works', r->'works')) from jsonb_array_elements(coalesce(pr.data->'rooms', '[]'::jsonb)) r), '[]'::jsonb))
  from projects pr join project_collabs c on c.project_id = pr.id
  where pr.id = p and c.business_id = my_business() and c.status = 'confirmed'
$$;
grant execute on function pro_project_info(uuid) to asas_app;

create or replace function ms(t timestamptz) returns bigint language sql immutable as $$ select (extract(epoch from t) * 1000)::bigint $$;
create or replace function file_json(f files) returns json language sql stable as $$
  select json_build_object('id', f.id, 'name', f.name, 'size', f.size, 'type', f.mime, 'data', '/api/files/' || f.id)
$$;

-- Instantané de tout ce que l'utilisateur courant a le droit de voir (RLS appliquées : à exécuter en asas_app).
create or replace function api_snapshot() returns json language sql stable security invoker set search_path = public as $$
select json_build_object(
  'me', (select json_build_object('id', p.id, 'role', p.role, 'name', p.name, 'email', p.email, 'phone', p.phone, 'lang', p.lang,
            'avatar', case when p.avatar_file is not null then '/api/files/' || p.avatar_file end, 'demo', p.is_demo,
            'businessId', (select b.id from businesses b where b.owner_id = p.id), 'createdAt', ms(p.created_at))
         from profiles p where p.id = auth.uid()),
  'users', (select coalesce(json_agg(json_build_object('id', p.id, 'name', p.name, 'email', p.email, 'role', p.role)), '[]') from profiles p),
  'businesses', (select coalesce(json_agg(json_build_object(
      'id', b.id, 'ownerId', b.owner_id, 'name', b.name, 'activity', b.activity, 'trade', b.trade, 'domains', b.domains, 'prestations', b.prestations,
      'description', b.description, 'services', b.services, 'specialties', b.specialties, 'wilaya', b.wilaya, 'zone', b.zone, 'address', b.address,
      'phone', b.phone, 'email', b.email, 'other', b.other, 'experience', b.experience, 'extra', b.extra, 'rightsDeclared', b.rights_declared,
      'status', b.status, 'submittedAt', ms(b.submitted_at), 'decidedAt', ms(b.decided_at), 'collabCount', b.collab_count, 'demo', b.is_demo,
      'createdAt', ms(b.created_at), 'reviews', '[]'::json, 'portfolio', b.portfolio_keys,
      'logo', case when b.logo_file is not null then '/api/files/' || b.logo_file end,
      'history', (select coalesce(json_agg(json_build_object('at', ms(h.at), 'status', h.status, 'by', case when h.is_demo then 'demo' else coalesce(h.by_user::text, 'system') end, 'note', h.note) order by h.at), '[]') from application_history h where h.business_id = b.id),
      'documents', (select coalesce(json_agg(file_json(f) order by f.created_at), '[]') from files f where f.business_id = b.id and f.kind = 'document'),
      'portfolioUploads', (select coalesce(json_agg(file_json(f) order by f.created_at), '[]') from files f where f.business_id = b.id and f.kind = 'portfolio')
    )), '[]') from businesses b),
  'products', (select coalesce(json_agg(json_build_object(
      'id', p.id, 'storeId', p.store_id, 'name', p.name, 'cat', p.cat, 'sub', p.sub, 'unit', p.unit, 'price', p.price, 'priceStatus', p.price_status,
      'delivery', p.delivery, 'style', p.style, 'tags', p.tags, 'art', coalesce(p.art, 'tile'), 'updatedAt', ms(p.updated_at), 'demo', p.is_demo)), '[]') from products p),
  'posts', (select coalesce(json_agg(json_build_object(
      'id', p.id, 'bizId', p.business_id, 'kind', p.kind, 'service', p.service, 'style', p.style, 'title', p.title, 'text', p.body,
      'img', p.image_key, 'at', ms(p.created_at), 'status', p.status, 'rightsDeclared', p.rights_declared, 'demo', p.is_demo,
      'upload', (select file_json(f) from files f where f.post_id = p.id limit 1),
      'likes', (select coalesce(json_agg(l.user_id), '[]') from post_likes l where l.post_id = p.id),
      'comments', (select coalesce(json_agg(json_build_object('id', c.id, 'userId', c.user_id, 'name', c.author_name, 'text', c.body, 'at', ms(c.created_at)) order by c.created_at), '[]') from post_comments c where c.post_id = p.id)
    )), '[]') from posts p),
  'promotions', (select coalesce(json_agg(json_build_object(
      'id', p.id, 'bizId', p.business_id, 'name', p.name, 'wilaya', p.wilaya, 'zone', p.zone, 'status', p.status, 'progress', p.progress,
      'delivery', p.delivery, 'floors', p.floors, 'amenities', p.amenities, 'payment', p.payment, 'seed', coalesce(p.seed, 7), 'documents', p.documents,
      'gallery', '[]'::json, 'demo', p.is_demo, 'updatedAt', ms(p.updated_at),
      'units', (select coalesce(json_agg(json_build_object('id', u.id, 'type', u.type, 'surface', u.surface, 'price', u.price, 'total', u.total, 'sold', u.sold, 'reserved', u.reserved) order by u.type), '[]') from promotion_units u where u.promotion_id = p.id)
    )), '[]') from promotions p),
  'projects', (select coalesce(json_agg(x), '[]') from (
      select (p.data || jsonb_build_object('id', p.id, 'ownerId', p.owner_id, 'service', p.service, 'formula', p.formula, 'title', p.title, 'budget', p.budget, 'createdAt', ms(p.created_at),
        'collabs', (select coalesce(jsonb_agg(jsonb_build_object('bizId', c.business_id, 'status', c.status, 'scope', c.scope, 'at', ms(c.requested_at), 'decidedAt', ms(c.decided_at))), '[]'::jsonb) from project_collabs c where c.project_id = p.id))) as x
      from projects p
      union all
      -- vue limitée du professionnel : titre, étape, pièces, son périmètre (jamais le budget ni les autres intervenants)
      select jsonb_build_object('id', c.project_id, 'ownerId', c.client_id, 'service', c.service, 'title', c.project_title, 'ownerName', c.client_name, 'proOnly', true, 'createdAt', ms(c.requested_at),
        'chapter', pi.i->'chapter', 'rooms', coalesce(pi.i->'rooms', '[]'::jsonb), 'expenses', '[]'::jsonb,
        'collabs', jsonb_build_array(jsonb_build_object('bizId', c.business_id, 'status', c.status, 'scope', c.scope, 'at', ms(c.requested_at), 'decidedAt', ms(c.decided_at))))
      from project_collabs c left join lateral (select pro_project_info(c.project_id) as i) pi on true
      where c.business_id = my_business() and c.client_id is distinct from auth.uid()
    ) s),
  'conversations', (select coalesce(json_agg(json_build_object(
      'id', c.id, 'kind', c.kind, 'projectId', c.project_id, 'clientId', c.client_id, 'bizId', c.business_id, 'subject', c.subject, 'createdAt', ms(c.created_at), 'clientName', c.client_name,
      'readBy', (select coalesce(json_object_agg(r.user_id, ms(r.read_at)), '{}') from conversation_reads r where r.conversation_id = c.id),
      'messages', (select coalesce(json_agg(json_build_object('id', m.id, 'from', case when m.sender_id is null then 'system' when m.as_business then c.business_id::text else m.sender_id::text end,
          'text', m.body, 'at', ms(m.created_at), 'attachments', (select coalesce(json_agg(file_json(f)), '[]') from files f where f.message_id = m.id)) order by m.created_at), '[]') from messages m where m.conversation_id = c.id)
    )), '[]') from conversations c),
  'notifications', (select coalesce(json_agg(json_build_object('id', n.id, 'userId', n.user_id, 'kind', n.kind, 'title', n.title, 'body', n.body, 'link', n.link, 'at', ms(n.at), 'read', n.read)), '[]') from notifications n),
  'favorites', (select coalesce(json_agg(json_build_object('type', f.item_type, 'id', f.item_id, 'at', ms(f.saved_at)) order by f.saved_at desc), '[]') from favorites f),
  'settings', (select json_build_object('emails', (select value from settings where key = 'emails'), 'emailsActive', coalesce((select value from settings where key = 'emails_active')::text = 'true', false)) where is_admin()),
  'outbox', (select coalesce(json_agg(json_build_object('id', o.id, 'at', ms(o.created_at), 'template', o.template, 'to', o.to_address, 'subject', o.subject, 'body', o.body, 'status', o.status) order by o.created_at), '[]') from email_outbox o)
)
$$;
grant execute on function api_snapshot(), ms(timestamptz), file_json(files) to asas_app;

-- Confirmation d'une collaboration avec identifiant de conversation fourni par le client (synchronisation hors ligne).
drop function if exists respond_collab(uuid, boolean);
create or replace function respond_collab(p uuid, accept boolean, conv_id uuid default gen_random_uuid()) returns uuid language plpgsql security definer set search_path = public as $$
declare me uuid := my_business(); conv uuid; owner uuid; cname text;
begin
  update project_collabs set status = case when accept then 'confirmed'::collab_status else 'declined' end, decided_at = now() where project_id = p and business_id = me and status = 'requested';
  if not found then raise exception 'forbidden'; end if;
  select owner_id into owner from projects where id = p;
  select name into cname from profiles where id = owner;
  if accept then
    insert into conversations (id, kind, project_id, client_id, business_id, client_name) values (conv_id, 'project', p, owner, me, cname) returning id into conv;
    insert into messages (conversation_id, body) values (conv, 'Collaboration confirmée. Cet espace est partagé uniquement entre vous deux.');
    update businesses set collab_count = coalesce(collab_count,0) + 1 where id = me;
  end if;
  perform notify(owner, 'collab', jsonb_build_object('fr', case when accept then 'Collaboration confirmée' else 'Demande déclinée' end, 'en', case when accept then 'Collaboration confirmed' else 'Request declined' end, 'ar', case when accept then 'تم تأكيد التعاون' else 'تم رفض الطلب' end),
    jsonb_build_object('fr', (select name from businesses where id = me)), case when accept then 'conv-' || conv else 'projet-' || p end);
  return conv;
end $$;
grant execute on function respond_collab(uuid, boolean, uuid) to asas_app;

-- Décision admin avec titres et messages localisés (FR/EN/AR).
create or replace function decide_application(b uuid, decision app_status, message text) returns void language plpgsql security definer set search_path = public as $$
declare biz businesses; t jsonb; body jsonb;
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  if decision in ('rejected','info_requested') and coalesce(char_length(trim(message)),0) < 5 then raise exception 'message required'; end if;
  update businesses set status = decision, decided_at = now() where id = b returning * into biz;
  if not found then raise exception 'forbidden'; end if;
  insert into application_history (business_id, status, by_user, note) values (b, decision, auth.uid(), nullif(trim(message),''));
  t := case decision when 'approved' then '{"fr":"Candidature approuvée","en":"Application approved","ar":"تمت الموافقة على الطلب"}'::jsonb
                     when 'rejected' then '{"fr":"Candidature refusée","en":"Application declined","ar":"تم رفض الطلب"}'::jsonb
                     else '{"fr":"Informations complémentaires demandées","en":"More information requested","ar":"مطلوب معلومات إضافية"}'::jsonb end;
  body := case when decision = 'approved' then '{"fr":"Votre profil, vos services et vos annonces sont désormais visibles.","en":"Your profile, services and listings are now visible.","ar":"ملفك وخدماتك وإعلاناتك أصبحت مرئية."}'::jsonb
               else jsonb_build_object('fr', trim(message), 'en', trim(message), 'ar', trim(message)) end;
  perform notify(biz.owner_id, 'application', t, body, 'espace-pro');
  if biz.email is not null then
    insert into email_outbox (template, to_address, subject, body, status) values ('decision', biz.email, '[ASAS] ' || (t->>'fr'), coalesce(nullif(trim(message),''), body->>'fr'),
      case when (select value::text from settings where key = 'emails_active') = 'true' then 'queued' else 'simulated' end);
  end if;
  insert into audit_log (by_user, kind, data) values (auth.uid(), 'decision', jsonb_build_object('business', b, 'decision', decision));
end $$;
