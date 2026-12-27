-- TRPOTELS: let the admin delete a hotel for good (27 Dec 2026).
-- One step removes it from trpotels.com, TripDesk, the admin panel and the person's InnDesk. Guests' past bookings
-- stay in Bookings. A private copy of everything deleted is kept, so a mistake can be put right.
-- Run once in the Supabase SQL editor. Safe to run again.

-- 1. The private copy. No policies on purpose: nobody can read it from a website. ------------------
create table if not exists public.deleted_hotels (
  slug text primary key,
  name text,
  hotel jsonb not null,
  listings jsonb not null default '[]',
  verifications jsonb not null default '[]',
  payout_accounts jsonb not null default '[]',
  reviews jsonb not null default '[]',
  deleted_at timestamptz not null default now(),
  deleted_by uuid
);
alter table public.deleted_hotels enable row level security;
revoke all on public.deleted_hotels from anon, authenticated;

-- 2. A booking carries its own hotel name, city and dates, so it no longer needs the hotel to exist. --
alter table public.bookings drop constraint if exists bookings_hotel_slug_fkey;

-- 3. Delete. Refused while a guest still has a stay to come. ---------------------------------------
create or replace function public.admin_delete_hotel(p_slug text) returns void
language plpgsql security definer set search_path = public as $$
declare h public.hotels; n integer; who text;
begin
  if not public.is_admin() then raise exception 'Only an admin can delete hotels'; end if;
  select * into h from public.hotels where slug = p_slug for update;
  if not found then raise exception 'This hotel is already deleted'; end if;
  -- "pending" is an online payment that was started: it counts only while the guest may still be paying.
  select count(*) into n from public.bookings b
    where b.hotel_slug = p_slug and b.status <> 'cancelled' and b.check_out >= (now() at time zone 'Asia/Kolkata')::date
      and (b.status <> 'pending' or b.created_at > now() - interval '2 hours');
  if n > 0 then raise exception 'This hotel has % upcoming booking(s). Take it down first and delete it after the guests have stayed or been cancelled.', n; end if;

  insert into public.deleted_hotels as d (slug, name, hotel, listings, verifications, payout_accounts, reviews, deleted_by)
    select p_slug, h.name, to_jsonb(h),
      coalesce((select jsonb_agg(to_jsonb(l)) from public.partner_listings l where l.slug = p_slug), '[]'),
      coalesce((select jsonb_agg(to_jsonb(v)) from public.partner_verifications v join public.partner_listings l on l.id = v.listing_id where l.slug = p_slug), '[]'),
      coalesce((select jsonb_agg(to_jsonb(a)) from public.partner_payout_accounts a join public.partner_listings l on l.id = a.listing_id where l.slug = p_slug), '[]'),
      coalesce((select jsonb_agg(to_jsonb(r)) from public.reviews r where r.hotel_slug = p_slug), '[]'),
      auth.uid()
    on conflict (slug) do update set name = excluded.name, hotel = excluded.hotel, listings = excluded.listings, verifications = excluded.verifications,
      payout_accounts = excluded.payout_accounts, reviews = excluded.reviews, deleted_at = now(), deleted_by = excluded.deleted_by;
  -- Checks, payout details and reviews go with them.
  delete from public.partner_listings where slug = p_slug;
  delete from public.hotels where slug = p_slug;
  select a.email into who from public.admin_users a where a.user_id = auth.uid();
  insert into public.admin_actions (admin_id, admin_email, hotel_slug, action, note)
    values (auth.uid(), who, p_slug, 'deleted', concat_ws(' · ', h.name, nullif(h.city, '')));
end $$;
revoke all on function public.admin_delete_hotel(text) from public, anon;
grant execute on function public.admin_delete_hotel(text) to authenticated;

-- 4. An InnDesk page left open must not bring a deleted hotel back when it saves. ------------------
create or replace function public.guard_deleted_hotel() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() and exists (select 1 from public.deleted_hotels d where d.slug = new.slug) then
    raise exception 'The TRPOTELS admin has deleted this hotel.' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists b_guard_deleted_hotel on public.hotels;
create trigger b_guard_deleted_hotel before insert on public.hotels for each row execute function public.guard_deleted_hotel();
drop trigger if exists b_guard_deleted_hotel on public.partner_listings;
create trigger b_guard_deleted_hotel before insert on public.partner_listings for each row execute function public.guard_deleted_hotel();
