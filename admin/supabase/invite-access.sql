-- TRPOTELS: give InnDesk access by email, with a link to send (26 Dec 2026).
-- Access now belongs to an email address, so an admin can approve someone before their first login. The person
-- opens their link (or types the same email on InnDesk) and signs in with a 6-digit code sent to that email.
-- Anyone else can only ask for access. Run once in the Supabase SQL editor, after team-access.sql. Safe to run
-- again. People who already have access keep it.

-- 1. One row per email: waiting (asked), approved or blocked. -------------------------------------
create table if not exists public.partner_people (
  email text primary key check (email = lower(trim(email))),
  full_name text,
  status text not null default 'waiting' check (status in ('waiting', 'approved', 'blocked')),
  token text unique,
  requested_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid
);
alter table public.partner_people enable row level security;
revoke all on public.partner_people from anon, authenticated;
-- No policies on purpose: the table is only read and written through the functions below.

-- Bring over the decisions made on the Team access page so far, then the old table is not needed.
do $$ begin
  if to_regclass('public.partner_access') is not null then
    insert into public.partner_people (email, full_name, status, requested_at, decided_at, decided_by)
      select lower(u.email), nullif(trim(o.full_name), ''), a.status, coalesce(o.created_at, a.decided_at), a.decided_at, a.decided_by
      from public.partner_access a join auth.users u on u.id = a.user_id left join public.partner_owners o on o.id = a.user_id
      on conflict (email) do nothing;
    drop table public.partner_access;
  end if;
end $$;

-- 2. Does the signed-in person have access? Only an email they have confirmed counts. --------------
create or replace function public.my_listing_access() returns text
language sql stable security definer set search_path = public as $$
  select case when public.is_admin() then 'approved' else coalesce((
    select p.status from auth.users u join public.partner_people p on p.email = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null), 'waiting') end
$$;
revoke all on function public.my_listing_access() from public, anon;
grant execute on function public.my_listing_access() to authenticated;

create or replace function public.can_list_hotels() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (
    select 1 from auth.users u join public.partner_people p on p.email = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null and p.status = 'approved')
$$;

-- 3. The admin's list: everyone who asked, was given access, or has signed in to InnDesk. ----------
drop function if exists public.admin_team();
create function public.admin_team()
returns table (id uuid, email text, full_name text, status text, requested_at timestamptz, decided_at timestamptz, last_sign_in_at timestamptz, token text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only an admin can see the team'; end if;
  return query
    with logins as (
      select o.id, lower(u.email) as email, coalesce(nullif(trim(o.full_name), ''), nullif(trim(u.raw_user_meta_data ->> 'full_name'), '')) as full_name,
        o.created_at, u.last_sign_in_at
      from public.partner_owners o join auth.users u on u.id = o.id
    )
    select l.id, coalesce(l.email, p.email), coalesce(p.full_name, l.full_name),
      case when exists (select 1 from public.admin_users m where m.user_id = l.id and m.role = 'admin') then 'admin' else coalesce(p.status, 'waiting') end,
      coalesce(p.requested_at, l.created_at), p.decided_at, l.last_sign_in_at, p.token
    from logins l full join public.partner_people p on p.email = l.email
    order by 5 desc;
end $$;
revoke all on function public.admin_team() from public, anon;
grant execute on function public.admin_team() to authenticated;

-- 4. Give access to an email. Returns the secret part of the person's link. ------------------------
create or replace function public.admin_give_access(p_email text, p_name text default null) returns text
language plpgsql security definer set search_path = public as $$
declare e text := lower(trim(p_email)); n text := nullif(left(trim(p_name), 80), ''); was public.partner_people; link text; who text;
begin
  if not public.is_admin() then raise exception 'Only an admin can give access'; end if;
  if e is null or length(e) > 200 or e !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then raise exception 'Enter a valid email address'; end if;
  if exists (select 1 from public.admin_users m join auth.users u on u.id = m.user_id where lower(u.email) = e and m.role = 'admin') then
    raise exception 'This is the admin login. It already has full access.';
  end if;
  select * into was from public.partner_people where email = e for update;
  -- Someone who already has access keeps the same link, so a link sent earlier goes on working.
  link := case when was.status = 'approved' and was.token is not null then was.token
    else replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') end;
  insert into public.partner_people as p (email, full_name, status, token, decided_at, decided_by)
    values (e, n, 'approved', link, now(), auth.uid())
    on conflict (email) do update set full_name = coalesce(n, p.full_name), status = 'approved', token = link,
      decided_at = case when p.status = 'approved' then p.decided_at else now() end,
      decided_by = case when p.status = 'approved' then p.decided_by else auth.uid() end;
  if was.status is distinct from 'approved' then
    select a.email into who from public.admin_users a where a.user_id = auth.uid();
    insert into public.admin_actions (admin_id, admin_email, action, note)
      values (auth.uid(), who, 'access_given', coalesce(coalesce(n, was.full_name) || ' · ', '') || e);
  end if;
  return link;
end $$;
revoke all on function public.admin_give_access(text, text) from public, anon;
grant execute on function public.admin_give_access(text, text) to authenticated;

-- 5. Refuse or remove access. The person's link stops working at once. -----------------------------
create or replace function public.admin_remove_access(p_email text) returns void
language plpgsql security definer set search_path = public as $$
declare e text := lower(trim(p_email)); person text; who text;
begin
  if not public.is_admin() then raise exception 'Only an admin can remove access'; end if;
  if exists (select 1 from public.admin_users m join auth.users u on u.id = m.user_id where lower(u.email) = e and m.role = 'admin') then
    raise exception 'An admin always has full access';
  end if;
  if not exists (select 1 from public.partner_people where email = e)
    and not exists (select 1 from public.partner_owners o join auth.users u on u.id = o.id where lower(u.email) = e) then
    raise exception 'No InnDesk person with this email';
  end if;
  insert into public.partner_people as p (email, status, decided_at, decided_by) values (e, 'blocked', now(), auth.uid())
    on conflict (email) do update set status = 'blocked', token = null, decided_at = now(), decided_by = auth.uid()
    returning coalesce(p.full_name || ' · ', '') || p.email into person;
  select a.email into who from public.admin_users a where a.user_id = auth.uid();
  insert into public.admin_actions (admin_id, admin_email, action, note) values (auth.uid(), who, 'access_removed', person);
end $$;
revoke all on function public.admin_remove_access(text) from public, anon;
grant execute on function public.admin_remove_access(text) to authenticated;

-- The admin panel used until now calls this one. Kept so it works until the new panel is uploaded.
create or replace function public.admin_set_access(p_user uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
declare e text;
begin
  if not public.is_admin() then raise exception 'Only an admin can change access'; end if;
  select u.email into e from public.partner_owners o join auth.users u on u.id = o.id where o.id = p_user;
  if e is null then raise exception 'This person has not signed in to InnDesk'; end if;
  if p_status = 'approved' then perform public.admin_give_access(e);
  elsif p_status = 'blocked' then perform public.admin_remove_access(e);
  else raise exception 'Unknown access %', p_status; end if;
end $$;
revoke all on function public.admin_set_access(uuid, text) from public, anon;
grant execute on function public.admin_set_access(uuid, text) to authenticated;

-- 6. What a visitor to InnDesk can do before signing in. -------------------------------------------
-- Opening a link: shows whose link it is. A wrong, old or removed link returns nothing.
create or replace function public.access_link(p_token text) returns table (email text, full_name text)
language sql stable security definer set search_path = public as $$
  select p.email, p.full_name from public.partner_people p where p.token = p_token and p.status = 'approved'
$$;
revoke all on function public.access_link(text) from public;
grant execute on function public.access_link(text) to anon, authenticated;

-- "Ask for access": answers 'approved' (send this email a code), 'waiting' (the admin has to decide) or 'blocked'.
create or replace function public.ask_access(p_email text, p_name text) returns text
language plpgsql security definer set search_path = public as $$
declare e text := lower(trim(p_email)); n text := nullif(left(trim(p_name), 80), ''); s text;
begin
  if e is null or length(e) > 200 or e !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then raise exception 'Enter a valid email address'; end if;
  if exists (select 1 from public.admin_users m join auth.users u on u.id = m.user_id where lower(u.email) = e and m.role = 'admin') then return 'approved'; end if;
  select p.status into s from public.partner_people p where p.email = e;
  if s is not null then return s; end if;
  if n is null then raise exception 'Enter your name, so the admin knows who is asking.'; end if;
  -- Stops a script from filling the admin's list with fake requests.
  if (select count(*) from public.partner_people p where p.status = 'waiting' and p.requested_at > now() - interval '1 hour') >= 30 then
    raise exception 'Too many requests right now. Please try again in an hour.';
  end if;
  insert into public.partner_people (email, full_name) values (e, n) on conflict (email) do nothing;
  return 'waiting';
end $$;
revoke all on function public.ask_access(text, text) from public;
grant execute on function public.ask_access(text, text) to anon, authenticated;

-- 7. Admin panel settings (for now only InnDesk's web address, used in the links). Admin only. -----
create table if not exists public.admin_settings (key text primary key, value text not null, updated_at timestamptz not null default now());
alter table public.admin_settings enable row level security;
revoke all on public.admin_settings from anon, authenticated;
grant select, insert, update on public.admin_settings to authenticated;
drop policy if exists "Admins manage settings" on public.admin_settings;
create policy "Admins manage settings" on public.admin_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
