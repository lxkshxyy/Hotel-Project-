-- TRPOTELS admin panel: let an admin edit any hotel's details (24 Dec 2026).
-- Saves the owner's InnDesk listing AND the hotel record trpotels.com shows, in one step, and logs it.
-- Safe to run more than once.
create or replace function public.admin_edit_hotel(
  p_slug text, p_name text, p_city text, p_hotel jsonb,
  p_listing_id text default null, p_listing jsonb default null, p_note text default null
) returns void language plpgsql security definer set search_path = public as $$
declare who text;
begin
  if not public.is_admin() then raise exception 'Only an admin can edit hotels'; end if;
  if coalesce(trim(p_name), '') = '' or p_hotel is null then raise exception 'Hotel name and details are required'; end if;
  select email into who from public.admin_users where user_id = auth.uid();
  update public.hotels set name = trim(p_name), city = trim(p_city), data = p_hotel, updated_at = now() where slug = p_slug;
  if not found then raise exception 'No hotel %', p_slug; end if;
  if p_listing_id is not null and p_listing is not null then
    update public.partner_listings set data = p_listing, updated_at = now() where id = p_listing_id;
    if not found then raise exception 'No InnDesk listing %', p_listing_id; end if;
  end if;
  insert into public.admin_actions (admin_id, admin_email, hotel_slug, action, note)
  values (auth.uid(), who, p_slug, 'edited', nullif(trim(p_note), ''));
end $$;
revoke all on function public.admin_edit_hotel(text, text, text, jsonb, text, jsonb, text) from public, anon;
grant execute on function public.admin_edit_hotel(text, text, text, jsonb, text, jsonb, text) to authenticated;
