-- TRPOTELS admin panel: admin accounts, hotel approval and admin read access.
-- Run once on the shared Supabase project (SQL editor), after StayEasy's schema.sql.
-- Safe to run again: every statement checks what already exists.

-- 1. Who is an admin --------------------------------------------------------------------------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  role text not null default 'admin' check (role in ('admin', 'viewer')),
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users a where a.user_id = auth.uid() and a.role = 'admin')
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users a where a.user_id = auth.uid())
$$;

drop policy if exists "Staff read admin list" on public.admin_users;
create policy "Staff read admin list" on public.admin_users for select using (public.is_staff());

-- To make someone an admin (they must have signed in to the admin panel once, or have any account):
--   insert into public.admin_users (user_id, email)
--   select id, email from auth.users where lower(email) = lower('you@example.com')
--   on conflict (user_id) do nothing;

-- 2. Hotel approval ---------------------------------------------------------------------------
alter table public.hotels add column if not exists approval text not null default 'pending';
alter table public.hotels add column if not exists approval_note text;
alter table public.hotels add column if not exists reviewed_at timestamptz;
alter table public.hotels add column if not exists reviewed_by text;
do $$ begin
  alter table public.hotels add constraint hotels_approval_check check (approval in ('pending', 'approved', 'changes', 'rejected'));
exception when duplicate_object then null; end $$;

-- Hotels already live when the approval step was added stay live.
update public.hotels set approval = 'approved', reviewed_at = now(), reviewed_by = 'existing listing'
where published and approval = 'pending' and reviewed_by is null;

-- Owners can never approve themselves: only an admin (or the server) can change the approval fields.
-- A brand-new hotel from InnDesk always starts as 'pending'.
create or replace function public.guard_hotel_approval() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(auth.role(), '') = 'service_role' or public.is_admin() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.approval := 'pending';
    new.approval_note := null;
    new.reviewed_at := null;
    new.reviewed_by := null;
  else
    new.approval := old.approval;
    new.approval_note := old.approval_note;
    new.reviewed_at := old.reviewed_at;
    new.reviewed_by := old.reviewed_by;
    -- An owner who fixes the asked changes sends the hotel back to the queue.
    if old.approval = 'changes' and new.data is distinct from old.data then
      new.approval := 'pending';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists hotels_guard_approval on public.hotels;
create trigger hotels_guard_approval before insert or update on public.hotels
  for each row execute function public.guard_hotel_approval();

-- Guests see a hotel only when the owner has published it AND an admin has approved it.
drop policy if exists "Anyone can read published hotels" on public.hotels;
create policy "Anyone can read published hotels" on public.hotels for select
  using (published and approval = 'approved');

-- 3. Admin access to every panel's data --------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['hotels', 'bookings', 'profiles', 'reviews', 'enquiries', 'partner_owners',
    'partner_listings', 'partner_verifications', 'partner_payout_accounts', 'agents', 'agent_members',
    'agent_ledger', 'agent_topups', 'agent_customers', 'agent_quotes'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop policy if exists "Staff read all" on public.%I', t);
      execute format('create policy "Staff read all" on public.%I for select using (public.is_staff())', t);
    end if;
  end loop;
end $$;

drop policy if exists "Admins update hotels" on public.hotels;
create policy "Admins update hotels" on public.hotels for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins manage verifications" on public.partner_verifications;
create policy "Admins manage verifications" on public.partner_verifications for all using (public.is_admin()) with check (public.is_admin());

-- 4. Activity log ------------------------------------------------------------------------------
create table if not exists public.admin_actions (
  id bigint generated always as identity primary key,
  admin_id uuid not null default auth.uid(),
  admin_email text,
  hotel_slug text,
  action text not null,
  note text,
  created_at timestamptz not null default now()
);
alter table public.admin_actions enable row level security;
drop policy if exists "Staff read actions" on public.admin_actions;
create policy "Staff read actions" on public.admin_actions for select using (public.is_staff());
drop policy if exists "Admins add actions" on public.admin_actions;
create policy "Admins add actions" on public.admin_actions for insert with check (public.is_admin() and admin_id = auth.uid());

-- 5. One call that approves / asks for changes / rejects and logs it --------------------------
create or replace function public.admin_review_hotel(p_slug text, p_decision text, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare who text;
begin
  if not public.is_admin() then raise exception 'Only an admin can review hotels'; end if;
  if p_decision not in ('approved', 'changes', 'rejected', 'pending') then raise exception 'Unknown decision %', p_decision; end if;
  select email into who from public.admin_users where user_id = auth.uid();
  update public.hotels set approval = p_decision, approval_note = nullif(trim(p_note), ''),
    reviewed_at = now(), reviewed_by = who where slug = p_slug;
  if not found then raise exception 'No hotel %', p_slug; end if;
  insert into public.admin_actions (admin_id, admin_email, hotel_slug, action, note)
  values (auth.uid(), who, p_slug, p_decision, nullif(trim(p_note), ''));
end $$;
revoke all on function public.admin_review_hotel(text, text, text) from public, anon;
grant execute on function public.admin_review_hotel(text, text, text) to authenticated;
