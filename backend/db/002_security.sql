-- ASAS — sécurité : RLS sur toutes les tables, rôles et permissions par projet.

-- Helpers ---------------------------------------------------------------------
create or replace function is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;
create or replace function my_business() returns uuid language sql stable security definer set search_path = public as $$
  select id from businesses where owner_id = auth.uid();
$$;
create or replace function is_project_member(p uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from projects where id = p and owner_id = auth.uid())
      or exists (select 1 from project_collabs where project_id = p and business_id = my_business() and status = 'confirmed');
$$;

alter table profiles            enable row level security;
alter table businesses          enable row level security;
alter table application_history enable row level security;
alter table files               enable row level security;
alter table products            enable row level security;
alter table posts               enable row level security;
alter table post_likes          enable row level security;
alter table post_comments       enable row level security;
alter table promotions          enable row level security;
alter table promotion_units     enable row level security;
alter table zones               enable row level security;
alter table leads               enable row level security;
alter table favorites           enable row level security;
alter table projects            enable row level security;
alter table project_collabs     enable row level security;
alter table expenses            enable row level security;
alter table conversations       enable row level security;
alter table messages            enable row level security;
alter table conversation_reads  enable row level security;
alter table notifications       enable row level security;
alter table settings            enable row level security;
alter table email_outbox        enable row level security;
alter table audit_log           enable row level security;

-- Profils : chacun voit et modifie le sien ; le rôle ne peut pas être auto-promu.
create policy "own profile read"   on profiles for select using (id = auth.uid() or is_admin());
create policy "own profile update" on profiles for update using (id = auth.uid()) with check (id = auth.uid() and role = (select role from profiles where id = auth.uid()));
create policy "self insert"        on profiles for insert with check (id = auth.uid() and role in ('client','business'));

-- Entreprises : visibles publiquement uniquement après approbation (§13.1).
create policy "public approved"    on businesses for select using (status = 'approved' or owner_id = auth.uid() or is_admin());
create policy "owner creates"      on businesses for insert with check (owner_id = auth.uid() and status = 'pending');
create policy "owner edits"        on businesses for update using (owner_id = auth.uid()) with check (owner_id = auth.uid() and status in ('pending','info_requested','approved'));
-- Le changement de statut passe exclusivement par la fonction decide_application (admin).
create or replace function guard_business_status() returns trigger language plpgsql as $$
begin
  if new.status is distinct from old.status and not is_admin() then
    if not (old.status = 'info_requested' and new.status = 'pending') then raise exception 'status change not allowed'; end if;
  end if;
  return new;
end $$;
create trigger businesses_status_guard before update on businesses for each row execute function guard_business_status();

create policy "history read" on application_history for select using (is_admin() or business_id = my_business());

-- Documents de candidature : propriétaire + admin uniquement.
create policy "files owner/admin" on files for select using (owner_id = auth.uid() or is_admin() or (project_id is not null and is_project_member(project_id)) or (bucket = 'portfolio' and exists (select 1 from businesses b where b.id = files.business_id and b.status = 'approved')));
create policy "files insert own"  on files for insert with check (owner_id = auth.uid());

-- Produits : lisibles si magasin approuvé ; écrits par le magasin propriétaire.
create policy "products read"  on products for select using (exists (select 1 from businesses b where b.id = store_id and (b.status = 'approved' or b.owner_id = auth.uid())) or is_admin());
create policy "products write" on products for all using (store_id = my_business()) with check (store_id = my_business());

-- Publications : modération avant publication.
create policy "posts read"   on posts for select using (status = 'approved' or business_id = my_business() or is_admin());
create policy "posts create" on posts for insert with check (business_id = my_business() and status = 'pending' and exists (select 1 from businesses where id = my_business() and status = 'approved'));
create policy "posts moderate" on posts for update using (is_admin());
create policy "likes read"   on post_likes for select using (true);
create policy "likes own"    on post_likes for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "comments read" on post_comments for select using (exists (select 1 from posts p where p.id = post_id and p.status = 'approved'));
create policy "comments own"  on post_comments for insert with check (user_id = auth.uid());

-- Promotions : lecture publique si promoteur approuvé ; mise à jour par le promoteur.
create policy "promo read"   on promotions for select using (exists (select 1 from businesses b where b.id = business_id and b.status = 'approved') or business_id = my_business() or is_admin());
create policy "promo write"  on promotions for update using (business_id = my_business());
create policy "units read"   on promotion_units for select using (exists (select 1 from promotions p where p.id = promotion_id));
create policy "units write"  on promotion_units for all using (exists (select 1 from promotions p where p.id = promotion_id and p.business_id = my_business()));
create policy "zones read"   on zones for select using (true);
create policy "leads insert" on leads for insert with check (user_id = auth.uid());
create policy "leads read"   on leads for select using (user_id = auth.uid() or business_id = my_business() or is_admin());

-- Favoris : strictement personnels.
create policy "favorites own" on favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Projets : propriétaire complet ; professionnel confirmé = lecture limitée via la vue project_for_pro.
create policy "projects owner" on projects for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "collabs read"   on project_collabs for select using (exists (select 1 from projects p where p.id = project_id and p.owner_id = auth.uid()) or business_id = my_business());
create policy "collabs request" on project_collabs for insert with check (exists (select 1 from projects p where p.id = project_id and p.owner_id = auth.uid()) and status = 'requested');
create policy "collabs respond" on project_collabs for update using (business_id = my_business()) with check (business_id = my_business());
create policy "expenses owner" on expenses for all using (exists (select 1 from projects p where p.id = project_id and p.owner_id = auth.uid()));
-- Vue minimale pour le professionnel : pas de budget, pas d'autres intervenants.
create view project_for_pro with (security_invoker = true) as
  select p.id, p.service, p.title, p.data->'chapter' as chapter, p.data->'rooms' as rooms, c.scope
  from projects p join project_collabs c on c.project_id = p.id
  where c.business_id = my_business() and c.status = 'confirmed';

-- Conversations : uniquement les deux participants. Espace projet créé après confirmation.
create policy "conv participants" on conversations for select using (client_id = auth.uid() or business_id = my_business());
create policy "conv contact create" on conversations for insert with check (client_id = auth.uid() and kind = 'contact');
create policy "msg read"  on messages for select using (exists (select 1 from conversations c where c.id = conversation_id and (c.client_id = auth.uid() or c.business_id = my_business())));
create policy "msg write" on messages for insert with check (sender_id = auth.uid() and exists (select 1 from conversations c where c.id = conversation_id and (c.client_id = auth.uid() or c.business_id = my_business())));
create policy "reads own" on conversation_reads for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Notifications : personnelles.
create policy "notif own" on notifications for select using (user_id = auth.uid());
create policy "notif update own" on notifications for update using (user_id = auth.uid());
create policy "notif delete own" on notifications for delete using (user_id = auth.uid());

-- Paramètres / e-mails / audit : admin uniquement.
create policy "settings admin" on settings for all using (is_admin()) with check (is_admin());
create policy "outbox admin"   on email_outbox for select using (is_admin());
create policy "audit admin"    on audit_log for select using (is_admin());

-- RPC métier (security definer, contrôles explicites) ----------------------------
create or replace function notify(u uuid, k text, t jsonb, b jsonb, l text) returns void language sql security definer set search_path = public as $$
  insert into notifications (user_id, kind, title, body, link) values (u, k, t, b, l);
$$;
revoke all on function notify from public;

create or replace function submit_application(b uuid) returns void language plpgsql security definer set search_path = public as $$
declare biz businesses; adm text;
begin
  select * into biz from businesses where id = b and owner_id = auth.uid();
  if not found then raise exception 'forbidden'; end if;
  insert into application_history (business_id, status, by_user, note) values (b, 'pending', auth.uid(), 'submitted');
  select value->>'admin' into adm from settings where key = 'emails';
  insert into email_outbox (template, to_address, subject, body) values ('application_new', adm, '[ASAS] Nouvelle candidature Business — ' || biz.name, biz.name || E'\n' || coalesce(biz.email,'') || E'\n#admin-' || b);
  perform notify(p.id, 'application', '{"fr":"Nouvelle candidature Business"}', jsonb_build_object('fr', biz.name), 'admin-' || b) from profiles p where p.role = 'admin';
end $$;

create or replace function decide_application(b uuid, decision app_status, message text) returns void language plpgsql security definer set search_path = public as $$
declare biz businesses;
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  if decision in ('rejected','info_requested') and coalesce(char_length(trim(message)),0) < 5 then raise exception 'message required'; end if;
  update businesses set status = decision, decided_at = now() where id = b returning * into biz;
  insert into application_history (business_id, status, by_user, note) values (b, decision, auth.uid(), nullif(trim(message),''));
  perform notify(biz.owner_id, 'application', jsonb_build_object('fr', decision::text), jsonb_build_object('fr', coalesce(message,'')), 'espace-pro');
  if biz.email is not null then insert into email_outbox (template, to_address, subject, body) values ('decision', biz.email, '[ASAS] Décision sur votre candidature', coalesce(message,'')); end if;
  insert into audit_log (by_user, kind, data) values (auth.uid(), 'decision', jsonb_build_object('business', b, 'decision', decision));
end $$;

-- Confirmation d'une collaboration : crée la conversation dédiée (une par professionnel).
create or replace function respond_collab(p uuid, accept boolean) returns uuid language plpgsql security definer set search_path = public as $$
declare me uuid := my_business(); conv uuid; owner uuid;
begin
  update project_collabs set status = case when accept then 'confirmed'::collab_status else 'declined' end, decided_at = now() where project_id = p and business_id = me and status = 'requested';
  if not found then raise exception 'forbidden'; end if;
  select owner_id into owner from projects where id = p;
  if accept then
    insert into conversations (kind, project_id, client_id, business_id) values ('project', p, owner, me) returning id into conv;
    insert into messages (conversation_id, body) values (conv, 'Collaboration confirmée.');
    update businesses set collab_count = coalesce(collab_count,0) + 1 where id = me;
  end if;
  perform notify(owner, 'collab', jsonb_build_object('fr', case when accept then 'Collaboration confirmée' else 'Demande déclinée' end), '{}'::jsonb, case when accept then 'conv-' || conv else 'projet-' || p end);
  return conv;
end $$;

-- Notification automatique à chaque message (au destinataire uniquement).
create or replace function on_message() returns trigger language plpgsql security definer set search_path = public as $$
declare c conversations; target uuid;
begin
  select * into c from conversations where id = new.conversation_id;
  if new.sender_id is null then return new; end if;
  target := case when new.sender_id = c.client_id then (select owner_id from businesses where id = c.business_id) else c.client_id end;
  perform notify(target, 'message', '{"fr":"Nouveau message"}', jsonb_build_object('fr', left(coalesce(new.body,''), 90)), 'conv-' || c.id);
  return new;
end $$;
create trigger messages_notify after insert on messages for each row execute function on_message();

-- Rappel périodique de confirmation des prix (pg_cron, tous les lundis à 8 h).
-- select cron.schedule('price-reminders', '0 8 * * 1', $$
--   select notify(b.owner_id, 'price', '{"fr":"Confirmez vos prix"}', jsonb_build_object('fr', count(*) || ' prix à confirmer'), 'espace-pro')
--   from products p join businesses b on b.id = p.store_id where p.price is not null and p.updated_at < now() - interval '30 days' group by b.owner_id $$);

-- Droits du rôle applicatif (soumis aux RLS : il n'est pas propriétaire des tables)
grant usage on schema public to asas_app;
grant select, insert, update, delete on all tables in schema public to asas_app;
grant usage, select on all sequences in schema public to asas_app;
grant execute on function is_admin(), my_business(), is_project_member(uuid), submit_application(uuid), decide_application(uuid, app_status, text), respond_collab(uuid, boolean) to asas_app;
