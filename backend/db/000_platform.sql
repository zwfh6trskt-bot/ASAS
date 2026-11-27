-- ASAS — socle PostgreSQL portable (Neon ou tout PostgreSQL ≥ 15), sans dépendance à Supabase.
-- L'API serveur ouvre chaque requête par : SET LOCAL ROLE asas_app; SELECT set_config('app.user_id', '<uuid>', true);
-- Les règles RLS lisent cet identifiant via auth.uid().
create schema if not exists auth;
create table if not exists auth.users (
  id            uuid primary key default gen_random_uuid(),
  email         text not null unique,
  password_hash text not null,            -- argon2id / bcrypt calculé par l'API, jamais en clair
  email_verified_at timestamptz,
  created_at    timestamptz not null default now()
);
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('app.user_id', true), '')::uuid
$$;
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'asas_app') then create role asas_app nologin; end if;
end $$;
grant usage on schema auth to asas_app;
grant asas_app to current_user;  -- permet à l'API (rôle propriétaire) de basculer sur asas_app par requête
grant execute on function auth.uid() to asas_app;
