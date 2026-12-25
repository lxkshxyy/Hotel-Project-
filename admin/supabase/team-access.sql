-- TRPOTELS admin panel: access control for InnDesk logins (25 Dec 2026).
-- Everyone who signs in to InnDesk starts as "waiting" and can't add or change hotels until an admin approves
-- them on the Team access page. Admin accounts always have full access. Hotels already on trpotels.com stay live.
-- Run once in the Supabase SQL editor, after admin.sql. Safe to run again: decisions already made are kept.

-- 1. The decision for each login. No row = still waiting. ----------------------------------------
create table if not exists public.partner_access (
  user_id uuid primary key references auth.users (id) on delete cascade,
  status text not null check (status in ('approved', 'blocked')),
  decided_at timestamptz not null default now(),
  decided_by uuid
);
alter table public.partner_access enable row level security;
-- No policies on purpose: the table is only read and written through the functions below.

create or replace function public.can_list_hotels() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin()
    or exists (select 1 from public.partner_access a where a.user_id = auth.uid() and a.status = 'approved')
$$;

-- 2. What InnDesk asks after sign-in: 'approved', 'waiting' or 'blocked'. -------------------------
create or replace function public.my_listing_access() returns text
language sql stable security definer set search_path = public as $$
  select case when public.is_admin() then 'approved'
    else coalesce((select a.status from public.partner_access a where a.user_id = auth.uid()), 'waiting') end
$$;
revoke all on function public.my_listing_access() from public, anon;
grant execute on function public.my_listing_access() to authenticated;

-- 3. The admin's list: name, email and access of everyone who has signed in to InnDesk. ------------
create or replace function public.admin_team()
returns table (id uuid, email text, full_name text, status text, requested_at timestamptz, decided_at timestamptz, last_sign_in_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'Only an admin can see the team'; end if;
  return query
    select o.id, u.email::text, coalesce(nullif(trim(o.full_name), ''), nullif(trim(u.raw_user_meta_data ->> 'full_name'), '')),
      case when exists (select 1 from public.admin_users m where m.user_id = o.id and m.role = 'admin') then 'admin' else coalesce(a.status, 'waiting') end,
      o.created_at, a.decided_at, u.last_sign_in_at
    from public.partner_owners o
    join auth.users u on u.id = o.id
    left join public.partner_access a on a.user_id = o.id
    order by o.created_at desc;
end $$;
revoke all on function public.admin_team() from public, anon;
grant execute on function public.admin_team() to authenticated;

-- 4. Give or remove access, and log it. -----------------------------------------------------------
create or replace function public.admin_set_access(p_user uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
declare who text; person text;
begin
  if not public.is_admin() then raise exception 'Only an admin can change access'; end if;
  if p_status is null or p_status not in ('approved', 'blocked') then raise exception 'Unknown access %', p_status; end if;
  if exists (select 1 from public.admin_users m where m.user_id = p_user and m.role = 'admin') then
    raise exception 'An admin always has full access';
  end if;
  select coalesce(nullif(trim(o.full_name), '') || ' · ', '') || u.email into person
    from public.partner_owners o join auth.users u on u.id = o.id where o.id = p_user;
  if person is null then raise exception 'This person has not signed in to InnDesk'; end if;
  insert into public.partner_access (user_id, status, decided_at, decided_by) values (p_user, p_status, now(), auth.uid())
    on conflict (user_id) do update set status = excluded.status, decided_at = excluded.decided_at, decided_by = excluded.decided_by;
  select email into who from public.admin_users where user_id = auth.uid();
  insert into public.admin_actions (admin_id, admin_email, action, note)
    values (auth.uid(), who, case p_status when 'approved' then 'access_given' else 'access_removed' end, person);
end $$;
revoke all on function public.admin_set_access(uuid, text) from public, anon;
grant execute on function public.admin_set_access(uuid, text) to authenticated;

-- 5. The lock itself: without access, hotels and listings can't be added, changed or deleted. ------
create or replace function public.guard_listing_access() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- The server (edge functions) and the SQL editor have no signed-in person and are not limited.
  if coalesce(auth.role(), '') <> 'service_role' and auth.uid() is not null and not public.can_list_hotels() then
    raise exception 'Your login does not have access to list or update hotels yet. Ask the TRPOTELS admin to approve it.' using errcode = '42501';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;

drop trigger if exists a_guard_listing_access on public.hotels;
create trigger a_guard_listing_access before insert or update or delete on public.hotels
  for each row execute function public.guard_listing_access();
drop trigger if exists a_guard_listing_access on public.partner_listings;
create trigger a_guard_listing_access before insert or update or delete on public.partner_listings
  for each row execute function public.guard_listing_access();

drop policy if exists "Listing access to add files" on storage.objects;
create policy "Listing access to add files" on storage.objects as restrictive for insert to authenticated
  with check (bucket_id not in ('hotel-photos', 'partner-docs') or public.can_list_hotels());
drop policy if exists "Listing access to delete files" on storage.objects;
create policy "Listing access to delete files" on storage.objects as restrictive for delete to authenticated
  using (bucket_id not in ('hotel-photos', 'partner-docs') or public.can_list_hotels());

-- Guests' booking details at a hotel are shown only to a login that has access.
drop policy if exists "Owners read bookings at their hotels" on public.bookings;
create policy "Owners read bookings at their hotels" on public.bookings for select
  using (public.can_list_hotels() and exists (select 1 from public.hotels h where h.slug = bookings.hotel_slug and h.owner_id = auth.uid()));

-- 6. Keep the admin's email out of the hotel records that the public website reads. ----------------
-- Who decided is still kept in the activity log, which only admins can read.
create or replace function public.admin_review_hotel(p_slug text, p_decision text, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare who text;
begin
  if not public.is_admin() then raise exception 'Only an admin can review hotels'; end if;
  if p_decision not in ('approved', 'changes', 'rejected', 'pending') then raise exception 'Unknown decision %', p_decision; end if;
  select email into who from public.admin_users where user_id = auth.uid();
  update public.hotels set approval = p_decision, approval_note = nullif(trim(p_note), ''),
    reviewed_at = now(), reviewed_by = 'admin' where slug = p_slug;
  if not found then raise exception 'No hotel %', p_slug; end if;
  insert into public.admin_actions (admin_id, admin_email, hotel_slug, action, note)
  values (auth.uid(), who, p_slug, p_decision, nullif(trim(p_note), ''));
end $$;

-- The approval guard puts these fields back on normal edits, so it is paused for this one clean-up.
do $$ begin
  alter table public.hotels disable trigger hotels_guard_approval;
  update public.hotels set reviewed_by = 'admin' where reviewed_by like '%@%';
  alter table public.hotels enable trigger hotels_guard_approval;
end $$;
