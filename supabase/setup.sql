-- Run this once in Supabase SQL Editor for a fresh project.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'worker' check (role in ('admin', 'worker')),
  trade text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.homes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text,
  client_name text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.time_entries (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references public.profiles(id) on delete restrict,
  home_id uuid not null references public.homes(id) on delete restrict,
  start_time timestamptz not null,
  end_time timestamptz,
  notes text,
  approved boolean not null default false,
  created_at timestamptz not null default now(),
  constraint time_entries_valid_range check (end_time is null or end_time >= start_time)
);

create unique index if not exists one_running_entry_per_worker
  on public.time_entries(worker_id) where end_time is null;
create index if not exists time_entries_worker_start_idx on public.time_entries(worker_id, start_time desc);
create index if not exists time_entries_home_start_idx on public.time_entries(home_id, start_time desc);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin' and active = true);
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role, trade, active)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    'worker',
    nullif(new.raw_user_meta_data ->> 'trade', ''),
    true
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.create_profile_for_new_user();

alter table public.profiles enable row level security;
alter table public.homes enable row level security;
alter table public.time_entries enable row level security;

drop policy if exists "profiles_read_self_or_admin" on public.profiles;
create policy "profiles_read_self_or_admin" on public.profiles
for select to authenticated using (id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "profiles_admin_insert" on public.profiles;
create policy "profiles_admin_insert" on public.profiles
for insert to authenticated with check ((select public.is_admin()));
drop policy if exists "profiles_admin_update" on public.profiles;
create policy "profiles_admin_update" on public.profiles
for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "profiles_admin_delete" on public.profiles;
create policy "profiles_admin_delete" on public.profiles
for delete to authenticated using ((select public.is_admin()));

drop policy if exists "homes_read_active_or_admin" on public.homes;
create policy "homes_read_active_or_admin" on public.homes
for select to authenticated using (active = true or (select public.is_admin()));
drop policy if exists "homes_admin_insert" on public.homes;
create policy "homes_admin_insert" on public.homes
for insert to authenticated with check ((select public.is_admin()));
drop policy if exists "homes_admin_update" on public.homes;
create policy "homes_admin_update" on public.homes
for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "homes_admin_delete" on public.homes;
create policy "homes_admin_delete" on public.homes
for delete to authenticated using ((select public.is_admin()));

drop policy if exists "entries_read_own_or_admin" on public.time_entries;
create policy "entries_read_own_or_admin" on public.time_entries
for select to authenticated using (worker_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "entries_insert_own_or_admin" on public.time_entries;
create policy "entries_insert_own_or_admin" on public.time_entries
for insert to authenticated with check (
  (select public.is_admin()) or
  (worker_id = (select auth.uid()) and exists (
    select 1 from public.profiles p where p.id = (select auth.uid()) and p.active = true and p.role = 'worker'
  ))
);
drop policy if exists "entries_update_recent_own_or_admin" on public.time_entries;
create policy "entries_update_recent_own_or_admin" on public.time_entries
for update to authenticated using (
  (select public.is_admin()) or
  (worker_id = (select auth.uid()) and approved = false and created_at >= now() - interval '24 hours')
) with check (
  (select public.is_admin()) or
  (worker_id = (select auth.uid()) and approved = false and created_at >= now() - interval '24 hours')
);
drop policy if exists "entries_delete_recent_own_or_admin" on public.time_entries;
create policy "entries_delete_recent_own_or_admin" on public.time_entries
for delete to authenticated using (
  (select public.is_admin()) or
  (worker_id = (select auth.uid()) and approved = false and created_at >= now() - interval '24 hours')
);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles, public.homes, public.time_entries to authenticated;

/*
Optional starter profiles.
Create these accounts in Supabase Auth first, replace the example emails, then
run this block separately in the SQL Editor. It does not create passwords.
*/
do $$
declare
  admin_user_id uuid;
  worker_user_id uuid;
begin
  select id into admin_user_id
  from auth.users
  where lower(email) = lower('admin@example.com')
  limit 1;

  select id into worker_user_id
  from auth.users
  where lower(email) = lower('worker@example.com')
  limit 1;

  if admin_user_id is null or worker_user_id is null then
    raise notice 'Starter profiles skipped. Create both Supabase Auth accounts and update their emails in this block.';
    return;
  end if;

  insert into public.profiles (id, full_name, role, trade, active)
  values (admin_user_id, 'Business Admin', 'admin', null, true)
  on conflict (id) do update
  set full_name = excluded.full_name, role = excluded.role, active = true;

  insert into public.profiles (id, full_name, role, trade, active)
  values (worker_user_id, 'Default Worker', 'worker', 'Plumber', true)
  on conflict (id) do update
  set full_name = excluded.full_name, role = excluded.role, trade = excluded.trade, active = true;
end;
$$;
