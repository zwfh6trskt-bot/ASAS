-- ASAS — schéma PostgreSQL (Neon / PostgreSQL standard). Miroir exact du modèle utilisé par l'adaptateur local.
-- Règle d'or : aucune donnée réelle inventée ; NULL = « Information non communiquée » / « Prix sur demande ».

create extension if not exists pgcrypto;
create extension if not exists unaccent;

-- Types ----------------------------------------------------------------------
create type user_role        as enum ('client','business','admin');
create type app_status       as enum ('pending','approved','rejected','info_requested');
create type price_status     as enum ('confirmed','indicative','request');
create type promo_status     as enum ('plan','construction','delivered');
create type collab_status    as enum ('requested','confirmed','declined');
create type conv_kind        as enum ('contact','project');
create type post_status      as enum ('pending','approved','rejected');
create type service_kind     as enum ('construction','renovation','decoration','promotion');

-- Profils (1-1 avec auth.users) ------------------------------------------------
create table profiles (
  id          uuid primary key references auth.users on delete cascade,
  role        user_role not null default 'client',
  name        text not null check (char_length(name) between 2 and 120),
  email       text not null,
  phone       text check (phone is null or phone ~ '^(\+213|0)[2-7][0-9]{7,8}$'),
  avatar_path text,
  lang        text not null default 'fr' check (lang in ('fr','ar','en')),
  created_at  timestamptz not null default now()
);

-- Entreprises / professionnels / magasins / promoteurs --------------------------
create table businesses (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null references profiles on delete cascade,
  name          text not null,
  activity      text not null,          -- architecte, bet, ingenieur, geotechnique, geometre, entreprise, entrepreneur, artisan, decorateur, magasin, promoteur
  trade         text,                   -- métier si artisan
  domains       service_kind[] not null default '{}',
  prestations   text[] not null default '{}',   -- sert à la déduplication des prestations (§8.2)
  description   jsonb not null,         -- {fr,en,ar}
  services      jsonb not null default '[]',
  specialties   jsonb not null default '[]',
  wilaya        char(2) not null,
  zone          text,
  address       text,
  phone         text,
  email         text,
  other         text,
  experience    smallint check (experience between 0 and 80),
  extra         text,
  rights_declared boolean not null default false,
  status        app_status not null default 'pending',
  submitted_at  timestamptz default now(),
  decided_at    timestamptz,
  collab_count  int,                    -- uniquement si donnée fiable (collaborations confirmées via ASAS)
  is_demo       boolean not null default false,
  created_at    timestamptz not null default now(),
  search        tsvector
);
create index on businesses (status, activity);
create index on businesses using gin (search);
create unique index one_business_per_owner on businesses(owner_id);

create table application_history (
  id          bigserial primary key,
  business_id uuid not null references businesses on delete cascade,
  status      app_status not null,
  by_user     uuid references profiles,
  note        text,
  at          timestamptz not null default now()
);

-- Fichiers (stockage Supabase Storage, chemins privés) -------------------------
create table files (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references profiles,
  bucket      text not null,            -- 'documents' (privé), 'portfolio', 'project', 'messages'
  path        text not null,
  name        text not null,
  mime        text,
  size        bigint,
  business_id uuid references businesses on delete cascade,
  project_id  uuid,
  kind        text,                     -- document | portfolio | plan | photo | devis …
  created_at  timestamptz not null default now()
);

-- Produits (§18) ---------------------------------------------------------------
create table products (
  id           uuid primary key default gen_random_uuid(),
  store_id     uuid not null references businesses on delete cascade,
  name         jsonb not null,
  cat          text not null check (cat in ('gros','technique','finition')),
  sub          text,
  unit         text not null,           -- sac50, kg, tonne, m3, piece, m2, ml, barre12, pot15, rouleau, couronne, ensemble
  price        bigint check (price is null or price > 0),   -- en DA, NULL = prix sur demande
  price_status price_status not null default 'request',
  delivery     boolean,                 -- NULL = non précisé
  style        text[] default '{}',
  tags         text[] default '{}',
  image_path   text,
  updated_at   timestamptz not null default now(),
  is_demo      boolean not null default false,
  constraint price_coherent check ((price is null) = (price_status = 'request'))
);

-- Publications (§6.4) ----------------------------------------------------------
create table posts (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses on delete cascade,
  kind        text not null default 'realisation' check (kind in ('realisation','inspiration','reel')),
  service     service_kind,
  style       text,
  title       jsonb not null,
  body        jsonb,
  image_path  text,
  rights_declared boolean not null default false,
  status      post_status not null default 'pending',
  created_at  timestamptz not null default now()
);
create table post_likes (post_id uuid references posts on delete cascade, user_id uuid references profiles on delete cascade, primary key (post_id, user_id));
create table post_comments (id uuid primary key default gen_random_uuid(), post_id uuid not null references posts on delete cascade, user_id uuid not null references profiles on delete cascade, body text not null check (char_length(body) between 1 and 600), created_at timestamptz not null default now());

-- Promotions immobilières (§11) -----------------------------------------------
create table promotions (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses on delete cascade,
  name        text not null,
  wilaya      char(2) not null,
  zone        text not null,
  status      promo_status,
  progress    smallint check (progress between 0 and 100),   -- seulement si communiqué et confirmé
  delivery    jsonb,
  floors      smallint,
  amenities   jsonb not null default '[]',
  payment     jsonb,
  is_demo     boolean not null default false,
  updated_at  timestamptz not null default now()
);
create table promotion_units (
  id           uuid primary key default gen_random_uuid(),
  promotion_id uuid not null references promotions on delete cascade,
  type         text not null,           -- F2, F3, F4…
  surface      numeric(6,1) not null,
  price        bigint,                  -- NULL = prix sur demande
  total        int not null check (total >= 0),
  sold         int not null default 0 check (sold >= 0),
  reserved     int not null default 0 check (reserved >= 0),
  constraint inventory_ok check (sold + reserved <= total)
);
create table zones (id text primary key, wilaya char(2) not null, name_fr text not null, name_ar text not null, lat double precision, lng double precision, kind char(1));
create table leads (id uuid primary key default gen_random_uuid(), promotion_id uuid references promotions, business_id uuid references businesses, user_id uuid references profiles, unit_type text, phone text, message text not null, created_at timestamptz default now());

-- Favoris (§7) -----------------------------------------------------------------
create table favorites (
  user_id   uuid references profiles on delete cascade,
  item_type text not null check (item_type in ('product','business','post','promotion','style')),
  item_id   text not null,
  saved_at  timestamptz not null default now(),
  primary key (user_id, item_type, item_id)          -- un élément n'apparaît qu'une fois dans « Tout »
);

-- Projets & collaboration (§8.3, §9, §16) --------------------------------------
create table projects (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references profiles on delete cascade,
  service    service_kind not null,
  formula    smallint check (formula between 1 and 5),
  title      jsonb not null,
  data       jsonb not null default '{}',   -- réponses du parcours, chapitre, pièces, moodboard…
  budget     bigint,
  created_at timestamptz not null default now()
);
create table project_collabs (
  project_id  uuid references projects on delete cascade,
  business_id uuid references businesses on delete cascade,
  status      collab_status not null default 'requested',
  scope       text[] not null default '{}',
  requested_at timestamptz default now(),
  decided_at  timestamptz,
  primary key (project_id, business_id)
);
create table expenses (id uuid primary key default gen_random_uuid(), project_id uuid not null references projects on delete cascade, room_id text, label text not null, amount bigint not null check (amount > 0), extra boolean not null default false, at timestamptz not null default now());

create table conversations (
  id          uuid primary key default gen_random_uuid(),
  kind        conv_kind not null,
  project_id  uuid references projects on delete cascade,
  client_id   uuid not null references profiles on delete cascade,
  business_id uuid not null references businesses on delete cascade,
  subject     text,
  created_at  timestamptz not null default now(),
  constraint one_project_thread_per_pro unique (project_id, business_id)
);
create table messages (
  id         uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations on delete cascade,
  sender_id  uuid references profiles,          -- NULL = message système
  as_business boolean not null default false,
  body       text check (char_length(body) <= 4000),
  attachments jsonb not null default '[]',
  created_at timestamptz not null default now()
);
create table conversation_reads (conversation_id uuid references conversations on delete cascade, user_id uuid references profiles on delete cascade, read_at timestamptz not null default now(), primary key (conversation_id, user_id));

-- Notifications (§17) ----------------------------------------------------------
create table notifications (
  id       uuid primary key default gen_random_uuid(),
  user_id  uuid not null references profiles on delete cascade,
  kind     text not null,
  title    jsonb not null,
  body     jsonb,
  link     text,
  read     boolean not null default false,
  at       timestamptz not null default now()
);
create index on notifications (user_id, read, at desc);

-- Paramètres & e-mails (§15) ---------------------------------------------------
create table settings (key text primary key, value jsonb not null);
insert into settings values ('emails', '{"contact":"contact@asas.dz","admin":"admin@asas.dz","support":"support@asas.dz"}'), ('emails_active', 'false');
create table email_outbox (id uuid primary key default gen_random_uuid(), template text not null, to_address text not null, subject text not null, body text not null, status text not null default 'queued', error text, created_at timestamptz default now(), sent_at timestamptz);
create table audit_log (id bigserial primary key, at timestamptz default now(), by_user uuid, kind text, data jsonb);

-- Recherche plein texte (FR/EN simple + arabe brut) ---------------------------
create or replace function businesses_search_trg() returns trigger language plpgsql as $$
begin
  new.search := to_tsvector('simple', unaccent(coalesce(new.name,'') || ' ' || coalesce(new.activity,'') || ' ' || coalesce(new.trade,'') || ' ' ||
    array_to_string(new.prestations,' ') || ' ' || coalesce(new.description->>'fr','') || ' ' || coalesce(new.description->>'ar','')));
  return new;
end $$;
create trigger businesses_search before insert or update on businesses for each row execute function businesses_search_trg();
