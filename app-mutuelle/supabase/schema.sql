create extension if not exists "pgcrypto";

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.is_admin_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.user_id = auth.uid()
      and p.role = 'admin'
      and coalesce(p.statut, 'actif') = 'actif'
  );
$$;

create or replace function public.resolve_login_email(identifier text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select p.email
  from public.profiles p
  where lower(coalesce(p.email, '')) = lower(coalesce(identifier, ''))
     or regexp_replace(coalesce(p.phone, ''), '[^0-9+]', '', 'g')
      = regexp_replace(coalesce(identifier, ''), '[^0-9+]', '', 'g')
  order by p.created_at desc
  limit 1;
$$;

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete cascade,
  full_name text not null,
  role text not null default 'member' check (role in ('member', 'admin')),
  phone text unique,
  email text unique,
  community text not null default 'Mutuelle Communautaire de Yopougon',
  neighborhood text,
  beneficiary_count integer not null default 0,
  monthly_contribution integer not null default 5000,
  contribution_status text not null default 'À jour',
  next_due_date date,
  join_date date not null default current_date,
  solidarity_level text,
  avatar_initials text,
  member_number text unique,
  outstanding_balance text not null default '0 FCFA',
  statut text not null default 'actif' check (statut in ('actif', 'inactif')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_touch_updated_at on public.profiles;
create trigger trg_profiles_touch_updated_at
before update on public.profiles
for each row execute function public.touch_updated_at();

create table if not exists public.types_cotisation (
  id uuid primary key default gen_random_uuid(),
  libelle text not null unique,
  montant_fixe numeric not null default 0,
  periodicite text not null default 'Mensuelle',
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_types_cotisation_touch_updated_at on public.types_cotisation;
create trigger trg_types_cotisation_touch_updated_at
before update on public.types_cotisation
for each row execute function public.touch_updated_at();

create table if not exists public.cotisations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  member_name text not null,
  period text not null,
  type_id uuid references public.types_cotisation (id) on delete set null,
  montant numeric not null default 0,
  payment_type text,
  method text,
  reference text,
  proof_url text,
  statut_validation text not null default 'en_attente' check (statut_validation in ('en_attente', 'valide', 'refuse')),
  date date,
  validated_by uuid references auth.users (id) on delete set null,
  validated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_cotisations_touch_updated_at on public.cotisations;
create trigger trg_cotisations_touch_updated_at
before update on public.cotisations
for each row execute function public.touch_updated_at();

create table if not exists public.aides (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  requester text not null,
  title text not null,
  category text not null,
  motif text not null,
  montant numeric not null default 0,
  statut text not null default 'en_attente' check (statut in ('en_attente', 'approuve', 'refuse')),
  priority text not null default 'Normale',
  current_step text,
  notes text,
  summary text,
  piece_jointe_url text,
  commentaire_admin text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_aides_touch_updated_at on public.aides;
create trigger trg_aides_touch_updated_at
before update on public.aides
for each row execute function public.touch_updated_at();

create table if not exists public.annonces (
  id uuid primary key default gen_random_uuid(),
  titre text not null,
  contenu text not null,
  category text not null default 'Vie associative',
  summary text,
  audience text not null default 'Tous les adhérents',
  image_url text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_annonces_touch_updated_at on public.annonces;
create trigger trg_annonces_touch_updated_at
before update on public.annonces
for each row execute function public.touch_updated_at();

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  date text,
  time text,
  location text,
  description text,
  start_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_events_touch_updated_at on public.events;
create trigger trg_events_touch_updated_at
before update on public.events
for each row execute function public.touch_updated_at();

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  period text not null,
  summary text not null,
  report_type text not null default 'financier',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_reports_touch_updated_at on public.reports;
create trigger trg_reports_touch_updated_at
before update on public.reports
for each row execute function public.touch_updated_at();

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  title text not null,
  message text not null,
  kind text not null default 'info',
  related_table text,
  related_id uuid,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  message text not null,
  reference text not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (
    user_id,
    full_name,
    role,
    phone,
    email,
    avatar_initials,
    member_number
  )
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, 'Utilisateur'), '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'role', 'member'),
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    new.email,
    upper(left(coalesce(new.raw_user_meta_data ->> 'full_name', 'MC'), 2)),
    'MEM-' || substr(new.id::text, 1, 8)
  )
  on conflict (user_id) do update
  set
    full_name = excluded.full_name,
    role = excluded.role,
    phone = coalesce(excluded.phone, public.profiles.phone),
    email = coalesce(excluded.email, public.profiles.email),
    avatar_initials = coalesce(excluded.avatar_initials, public.profiles.avatar_initials),
    updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.notify_admins_new_cotisation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.notifications (user_id, title, message, kind, related_table, related_id)
  select p.user_id,
         'Paiement en attente',
         coalesce(new.member_name, 'Un membre') || ' a soumis une cotisation de ' || to_char(coalesce(new.montant, 0), 'FM999G999G999') || ' FCFA.',
         'payment',
         'cotisations',
         new.id
  from public.profiles p
  where p.role = 'admin'
    and p.user_id is not null
    and coalesce(p.statut, 'actif') = 'actif';

  return new;
end;
$$;

drop trigger if exists trg_cotisations_notify_admins on public.cotisations;
create trigger trg_cotisations_notify_admins
after insert on public.cotisations
for each row execute function public.notify_admins_new_cotisation();

create or replace function public.notify_user_cotisation_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.statut_validation is distinct from new.statut_validation then
    insert into public.notifications (user_id, title, message, kind, related_table, related_id)
    values (
      new.user_id,
      case
        when new.statut_validation = 'valide' then 'Paiement validé'
        when new.statut_validation = 'refuse' then 'Paiement refusé'
        else 'Paiement mis à jour'
      end,
      coalesce(new.period, 'Votre paiement') || ' : ' ||
      case
        when new.statut_validation = 'valide' then 'validation confirmée'
        when new.statut_validation = 'refuse' then 'demande refusée'
        else 'statut modifié'
      end,
      'payment',
      'cotisations',
      new.id
    );
  end if;

  return new;
end;
$$;

drop trigger if exists trg_cotisations_notify_user on public.cotisations;
create trigger trg_cotisations_notify_user
after update on public.cotisations
for each row execute function public.notify_user_cotisation_status();

create or replace function public.notify_admins_new_aide()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.notifications (user_id, title, message, kind, related_table, related_id)
  select p.user_id,
         'Nouvelle demande d’aide',
         coalesce(new.requester, 'Un membre') || ' a soumis une demande de ' || coalesce(new.montant, 0) || ' FCFA.',
         'support',
         'aides',
         new.id
  from public.profiles p
  where p.role = 'admin'
    and p.user_id is not null
    and coalesce(p.statut, 'actif') = 'actif';

  return new;
end;
$$;

drop trigger if exists trg_aides_notify_admins on public.aides;
create trigger trg_aides_notify_admins
after insert on public.aides
for each row execute function public.notify_admins_new_aide();

create or replace function public.notify_user_aide_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.statut is distinct from new.statut then
    insert into public.notifications (user_id, title, message, kind, related_table, related_id)
    values (
      new.user_id,
      case
        when new.statut = 'approuve' then 'Demande d’aide approuvée'
        when new.statut = 'refuse' then 'Demande d’aide refusée'
        else 'Demande d’aide mise à jour'
      end,
      coalesce(new.title, 'Votre demande') || ' : ' ||
      case
        when new.statut = 'approuve' then 'elle a été approuvée'
        when new.statut = 'refuse' then 'elle a été refusée'
        else 'statut modifié'
      end,
      'support',
      'aides',
      new.id
    );
  end if;

  return new;
end;
$$;

drop trigger if exists trg_aides_notify_user on public.aides;
create trigger trg_aides_notify_user
after update on public.aides
for each row execute function public.notify_user_aide_status();

create or replace function public.notify_all_users_new_announcement()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.notifications (user_id, title, message, kind, related_table, related_id)
  select p.user_id,
         coalesce(new.titre, 'Nouvelle annonce'),
         coalesce(new.summary, new.contenu, ''),
         'news',
         'annonces',
         new.id
  from public.profiles p
  where p.user_id is not null
    and coalesce(p.statut, 'actif') = 'actif';

  return new;
end;
$$;

drop trigger if exists trg_annonces_notify_users on public.annonces;
create trigger trg_annonces_notify_users
after insert on public.annonces
for each row execute function public.notify_all_users_new_announcement();

create or replace function public.notify_admins_new_contact()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.notifications (user_id, title, message, kind, related_table, related_id)
  select p.user_id,
         'Nouveau message de contact',
         new.name || ' a envoyé un message de contact.',
         'contact',
         'contact_messages',
         new.id
  from public.profiles p
  where p.role = 'admin'
    and p.user_id is not null
    and coalesce(p.statut, 'actif') = 'actif';

  return new;
end;
$$;

drop trigger if exists trg_contact_messages_notify_admins on public.contact_messages;
create trigger trg_contact_messages_notify_admins
after insert on public.contact_messages
for each row execute function public.notify_admins_new_contact();

alter table public.profiles enable row level security;
alter table public.types_cotisation enable row level security;
alter table public.cotisations enable row level security;
alter table public.aides enable row level security;
alter table public.annonces enable row level security;
alter table public.events enable row level security;
alter table public.reports enable row level security;
alter table public.notifications enable row level security;
alter table public.contact_messages enable row level security;

drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
on public.profiles
for select
using (user_id = auth.uid() or public.is_admin_user());

drop policy if exists "profiles_insert_own_or_admin" on public.profiles;
create policy "profiles_insert_own_or_admin"
on public.profiles
for insert
with check (user_id = auth.uid() or public.is_admin_user());

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin"
on public.profiles
for update
using (user_id = auth.uid() or public.is_admin_user())
with check (user_id = auth.uid() or public.is_admin_user());

drop policy if exists "profiles_delete_admin" on public.profiles;
create policy "profiles_delete_admin"
on public.profiles
for delete
using (public.is_admin_user());

drop policy if exists "types_cotisation_select_public" on public.types_cotisation;
create policy "types_cotisation_select_public"
on public.types_cotisation
for select
using (true);

drop policy if exists "types_cotisation_admin_write" on public.types_cotisation;
create policy "types_cotisation_admin_write"
on public.types_cotisation
for all
using (public.is_admin_user())
with check (public.is_admin_user());

drop policy if exists "cotisations_select_own_or_admin" on public.cotisations;
create policy "cotisations_select_own_or_admin"
on public.cotisations
for select
using (user_id = auth.uid() or public.is_admin_user());

drop policy if exists "cotisations_insert_own_or_admin" on public.cotisations;
create policy "cotisations_insert_own_or_admin"
on public.cotisations
for insert
with check (user_id = auth.uid() or public.is_admin_user());

drop policy if exists "cotisations_update_admin" on public.cotisations;
create policy "cotisations_update_admin"
on public.cotisations
for update
using (public.is_admin_user())
with check (public.is_admin_user());

drop policy if exists "cotisations_delete_admin" on public.cotisations;
create policy "cotisations_delete_admin"
on public.cotisations
for delete
using (public.is_admin_user());

drop policy if exists "aides_select_own_or_admin" on public.aides;
create policy "aides_select_own_or_admin"
on public.aides
for select
using (user_id = auth.uid() or public.is_admin_user());

drop policy if exists "aides_insert_own_or_admin" on public.aides;
create policy "aides_insert_own_or_admin"
on public.aides
for insert
with check (user_id = auth.uid() or public.is_admin_user());

drop policy if exists "aides_update_own_or_admin" on public.aides;
create policy "aides_update_own_or_admin"
on public.aides
for update
using (user_id = auth.uid() or public.is_admin_user())
with check (user_id = auth.uid() or public.is_admin_user());

drop policy if exists "aides_delete_admin" on public.aides;
create policy "aides_delete_admin"
on public.aides
for delete
using (public.is_admin_user());

drop policy if exists "annonces_select_public" on public.annonces;
create policy "annonces_select_public"
on public.annonces
for select
using (true);

drop policy if exists "annonces_admin_write" on public.annonces;
create policy "annonces_admin_write"
on public.annonces
for all
using (public.is_admin_user())
with check (public.is_admin_user());

drop policy if exists "events_select_public" on public.events;
create policy "events_select_public"
on public.events
for select
using (true);

drop policy if exists "events_admin_write" on public.events;
create policy "events_admin_write"
on public.events
for all
using (public.is_admin_user())
with check (public.is_admin_user());

drop policy if exists "reports_admin_select" on public.reports;
create policy "reports_admin_select"
on public.reports
for select
using (public.is_admin_user());

drop policy if exists "reports_admin_write" on public.reports;
create policy "reports_admin_write"
on public.reports
for all
using (public.is_admin_user())
with check (public.is_admin_user());

drop policy if exists "notifications_select_own_or_admin" on public.notifications;
create policy "notifications_select_own_or_admin"
on public.notifications
for select
using (user_id = auth.uid() or public.is_admin_user());

drop policy if exists "notifications_insert_own_or_admin" on public.notifications;
create policy "notifications_insert_own_or_admin"
on public.notifications
for insert
with check (user_id = auth.uid() or public.is_admin_user());

drop policy if exists "notifications_update_own_or_admin" on public.notifications;
create policy "notifications_update_own_or_admin"
on public.notifications
for update
using (user_id = auth.uid() or public.is_admin_user())
with check (user_id = auth.uid() or public.is_admin_user());

drop policy if exists "notifications_delete_admin" on public.notifications;
create policy "notifications_delete_admin"
on public.notifications
for delete
using (public.is_admin_user());

drop policy if exists "contact_messages_insert_authenticated" on public.contact_messages;
create policy "contact_messages_insert_authenticated"
on public.contact_messages
for insert
with check (auth.uid() is not null);

drop policy if exists "contact_messages_select_admin" on public.contact_messages;
create policy "contact_messages_select_admin"
on public.contact_messages
for select
using (public.is_admin_user());

drop policy if exists "contact_messages_delete_admin" on public.contact_messages;
create policy "contact_messages_delete_admin"
on public.contact_messages
for delete
using (public.is_admin_user());

grant usage on schema public to anon, authenticated;
grant execute on function public.resolve_login_email(text) to anon, authenticated;
grant execute on function public.is_admin_user() to authenticated;
grant execute on function public.touch_updated_at() to authenticated;
grant execute on function public.handle_new_user() to authenticated;

grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.types_cotisation to authenticated;
grant select, insert, update, delete on public.cotisations to authenticated;
grant select, insert, update, delete on public.aides to authenticated;
grant select, insert, update, delete on public.annonces to authenticated;
grant select, insert, update, delete on public.events to authenticated;
grant select, insert, update, delete on public.reports to authenticated;
grant select, insert, update, delete on public.notifications to authenticated;
grant select, insert, update, delete on public.contact_messages to authenticated;

grant select on public.annonces to anon;
grant select on public.events to anon;
grant select on public.types_cotisation to anon;

insert into public.types_cotisation (libelle, montant_fixe, periodicite, description)
select 'Cotisation mensuelle', 5000, 'Mensuelle', 'Contribution de base pour rester membre actif'
where not exists (select 1 from public.types_cotisation);

insert into public.types_cotisation (libelle, montant_fixe, periodicite, description)
select 'Fonds de solidarité', 2000, 'Ponctuelle', 'Participation volontaire pour les urgences'
where not exists (select 1 from public.types_cotisation where libelle = 'Fonds de solidarité');

insert into public.types_cotisation (libelle, montant_fixe, periodicite, description)
select 'Frais de carte', 1500, 'Annuelle', 'Renouvellement de la carte et du registre'
where not exists (select 1 from public.types_cotisation where libelle = 'Frais de carte');

insert into public.events (title, date, time, location, description)
select
  'Assemblée générale de la mutuelle',
  '30 avril 2026',
  '17:00',
  'Maison des associations, Yopougon',
  'Présentation du bilan trimestriel, validation des aides et échanges avec les adhérents.'
where not exists (select 1 from public.events);

insert into public.annonces (titre, contenu, category, summary, audience)
select
  'Campagne de consultation gratuite',
  'Journée de dépistage et de consultation de base avec nos partenaires médicaux.',
  'Santé communautaire',
  'Campagne de consultation gratuite le samedi 26 avril.',
  'Tous les adhérents'
where not exists (select 1 from public.annonces);

insert into public.reports (title, period, summary, report_type)
select
  'Rapport financier du mois',
  'Avril 2026',
  'Synthèse des cotisations, paiements validés et aides attribuées.',
  'financier'
where not exists (select 1 from public.reports);
