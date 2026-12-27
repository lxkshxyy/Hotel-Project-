import { supabase } from './supabase'

type Json = Record<string, any>

export type Approval = 'pending' | 'approved' | 'changes' | 'rejected'

export interface Hotel {
  slug: string
  name: string
  city: string
  published: boolean
  approval: Approval
  approvalNote: string | null
  reviewedAt: string | null
  reviewedBy: string | null
  /** false until supabase/admin.sql has been run: approval is then guessed from `published`. */
  approvalLive: boolean
  ownerId: string | null
  source: string | null
  updatedAt: string | null
  data: Json
}

export interface Listing {
  id: string
  ownerId: string
  slug: string | null
  status: string
  updatedAt: string | null
  data: Json
}

/** 'admin' has full access; everyone else who signs in to InnDesk waits until an admin approves them. */
export type Access = 'admin' | 'approved' | 'waiting' | 'blocked'

/** A login on InnDesk: the person who lists and updates hotels. */
export interface Owner {
  id: string
  /** Sign-in email and access need supabase/team-access.sql; null until it has been run. */
  email: string | null
  access: Access | null
  lastSignIn: string | null
  decidedAt: string | null
  fullName: string | null
  phone: string | null
  businessName: string | null
  gstin: string | null
  createdAt: string | null
}

/** Anyone on the Team access page: asked for access, was given it by email, or has signed in to InnDesk. */
export interface Person {
  /** Null until their first login. */
  id: string | null
  /** Null for the admin, whose email is never shown. */
  email: string | null
  fullName: string | null
  access: Access
  askedAt: string | null
  lastSignIn: string | null
  /** Secret part of the link that lets this person in. */
  token: string | null
}

/** Used until the admin saves another address on Team access. */
const INNDESK_URL = ((import.meta.env.VITE_INNDESK_URL as string | undefined) || 'https://partner.trphotels.com').replace(/\/+$/, '')

export interface Booking {
  id: string
  hotelSlug: string
  hotelName: string
  hotelCity: string
  checkIn: string
  checkOut: string
  nights: number
  rooms: number
  guests: number
  guestName: string
  payMode: string
  roomTotal: number
  tax: number
  amount: number
  paidAmount: number
  status: string
  source: string
  createdAt: string
}

export interface Verification {
  listingId: string
  kind: string
  status: string
  message: string | null
  checkedAt: string | null
}

export interface PayoutAccount {
  listingId: string
  status: string
  bankName: string | null
  last4: string | null
}

export interface Review {
  hotelSlug: string
  rating: number
  createdAt: string
}

export interface Action {
  id: number
  adminEmail: string | null
  hotelSlug: string | null
  action: string
  note: string | null
  createdAt: string
}

export interface AdminData {
  hotels: Hotel[]
  listings: Listing[]
  owners: Owner[]
  bookings: Booking[]
  verifications: Verification[]
  payouts: PayoutAccount[]
  reviews: Review[]
  actions: Action[]
  people: Person[]
  /** Web address of InnDesk, without a slash at the end. */
  inndeskUrl: string
  /** false until supabase/invite-access.sql has been run. */
  teamReady: boolean
  /** Tables the signed-in account could not read (before admin.sql, or a missing table). */
  blocked: string[]
}

async function read<T>(table: string, blocked: string[], map: (r: Json) => T, order?: string): Promise<T[]> {
  let q = supabase.from(table).select('*')
  if (order) q = q.order(order, { ascending: false })
  const { data, error } = await q
  if (error) {
    blocked.push(table)
    return []
  }
  return (data ?? []).map(map)
}

export async function loadAll(): Promise<AdminData> {
  const blocked: string[] = []
  const [team, hotels, listings, ownerRows, bookings, verifications, payouts, reviews, actions, settings] = await Promise.all([
    supabase.rpc('admin_team'),
    read<Hotel>('hotels', blocked, (r) => ({
      slug: r.slug,
      name: r.name ?? r.data?.name ?? r.slug,
      city: r.city ?? r.data?.city ?? '',
      published: !!r.published,
      approvalLive: 'approval' in r,
      approval: (r.approval ?? (r.published ? 'approved' : 'pending')) as Approval,
      approvalNote: r.approval_note ?? null,
      reviewedAt: r.reviewed_at ?? null,
      reviewedBy: r.reviewed_by ?? null,
      ownerId: r.owner_id,
      source: r.source,
      updatedAt: r.updated_at,
      data: r.data ?? {},
    }), 'updated_at'),
    read<Listing>('partner_listings', blocked, (r) => ({ id: r.id, ownerId: r.owner_id, slug: r.slug, status: r.status, updatedAt: r.updated_at, data: r.data ?? {} }), 'updated_at'),
    read<Owner>('partner_owners', blocked, (r) => ({ id: r.id, email: null, access: null, lastSignIn: null, decidedAt: null, fullName: r.full_name, phone: r.phone, businessName: r.business_name, gstin: r.gstin, createdAt: r.created_at }), 'created_at'),
    read<Booking>('bookings', blocked, (r) => ({
      id: r.id, hotelSlug: r.hotel_slug, hotelName: r.hotel_name, hotelCity: r.hotel_city, checkIn: r.check_in, checkOut: r.check_out,
      nights: r.nights ?? 1, rooms: r.rooms ?? 1, guests: r.guests ?? 1, guestName: r.guest_name ?? '', payMode: r.pay_mode ?? '',
      roomTotal: r.room_total ?? 0, tax: r.tax ?? 0, amount: r.amount ?? 0, paidAmount: r.paid_amount ?? 0,
      status: r.status ?? '', source: r.source ?? 'web', createdAt: r.created_at,
    }), 'created_at'),
    read<Verification>('partner_verifications', blocked, (r) => ({ listingId: r.listing_id, kind: r.kind, status: r.status, message: r.message, checkedAt: r.checked_at })),
    read<PayoutAccount>('partner_payout_accounts', blocked, (r) => ({ listingId: r.listing_id, status: r.status, bankName: r.bank_name, last4: r.account_last4 })),
    read<Review>('reviews', blocked, (r) => ({ hotelSlug: r.hotel_slug, rating: r.rating, createdAt: r.created_at })),
    read<Action>('admin_actions', blocked, (r) => ({ id: r.id, adminEmail: r.admin_email, hotelSlug: r.hotel_slug, action: r.action, note: r.note, createdAt: r.created_at }), 'created_at'),
    read<{ key: string; value: string }>('admin_settings', [], (r) => ({ key: r.key, value: r.value })),
  ])
  // Only a missing function means the setup is not done; any other failure must be seen, not hidden.
  if (team.error && !/could not find|does not exist/i.test(team.error.message)) throw new Error(team.error.message)
  const rows = (team.data ?? []) as Json[]
  const byId = new Map<string, Json>(rows.map((t) => [t.id, t]))
  const people = rows.map((t): Person => ({
    id: t.id, email: t.status === 'admin' ? null : t.email, fullName: t.full_name, access: t.status,
    askedAt: t.requested_at, lastSignIn: t.last_sign_in_at, token: t.token ?? null,
  }))
  const owners = ownerRows.map((o) => {
    const t = byId.get(o.id)
    // The admin's own email is never shown in the panel.
    return t ? { ...o, email: t.status === 'admin' ? null : t.email, fullName: t.full_name ?? o.fullName, access: t.status as Access, lastSignIn: t.last_sign_in_at, decidedAt: t.decided_at } : o
  })
  return { hotels, listings, owners, bookings, verifications, payouts, reviews, actions, people, inndeskUrl: settings.find((s) => s.key === 'inndesk_url')?.value ?? INNDESK_URL, teamReady: !team.error && rows.every((t) => 'token' in t), blocked }
}

export async function reviewHotel(slug: string, decision: Approval, note: string) {
  const { error } = await supabase.rpc('admin_review_hotel', { p_slug: slug, p_decision: decision, p_note: note })
  if (error) throw new Error(error.message)
}

/** Stays still to come. An unpaid online booking counts only while the guest may still be paying (same rule as delete-hotel.sql). */
export function upcomingBookings(slug: string, data: AdminData) {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
  return data.bookings.filter((b) => b.hotelSlug === slug && b.status !== 'cancelled' && b.checkOut >= today
    && (b.status !== 'pending' || Date.now() - new Date(b.createdAt).getTime() < 7_200_000)).length
}

export async function deleteHotel(slug: string) {
  const { error } = await supabase.rpc('admin_delete_hotel', { p_slug: slug })
  if (error) throw new Error(/could not find/i.test(error.message) ? 'Delete is not switched on yet. Run delete-hotel.sql once in the Supabase SQL editor.' : error.message)
}

/** Remembers InnDesk's address for the links. Accepts "partner.example.com" or a full link. */
export async function saveInndeskUrl(typed: string) {
  let host = ''
  try {
    host = new URL(/^https?:\/\//i.test(typed.trim()) ? typed.trim() : `https://${typed.trim()}`).host
  } catch {
    /* handled below */
  }
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host)) throw new Error('Enter the InnDesk web address, for example partner.trpotels.com')
  if (host === window.location.host) throw new Error('This is the admin panel’s address. Enter the InnDesk address.')
  const { error } = await supabase.from('admin_settings').upsert({ key: 'inndesk_url', value: `https://${host}`, updated_at: new Date().toISOString() })
  if (error) throw new Error(error.message)
}

/** Approves an email (new or already waiting) and returns the secret part of the link to send to that person. */
export async function giveAccess(email: string, name = '') {
  const { data, error } = await supabase.rpc('admin_give_access', { p_email: email, p_name: name })
  if (error) throw new Error(error.message)
  return data as string
}

export async function removeAccess(email: string) {
  const { error } = await supabase.rpc('admin_remove_access', { p_email: email })
  if (error) throw new Error(error.message)
}

/* ---------- Checks on what an owner filled in InnDesk ---------- */

const GSTIN = /^[0-3][0-9][A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/
const PAN = /^[A-Z]{5}[0-9]{4}[A-Z]$/
const IFSC = /^[A-Z]{4}0[A-Z0-9]{6}$/

export type CheckState = 'ok' | 'missing' | 'check'
export interface Check {
  label: string
  state: CheckState
  detail: string
}

const up = (v: unknown) => String(v ?? '').trim().toUpperCase()

export function gstinState(v: unknown): CheckState {
  const g = up(v)
  return !g ? 'missing' : GSTIN.test(g) ? 'ok' : 'check'
}

/** The 10 things an admin checks before a hotel goes live. Works from the InnDesk listing, else the hotel row. */
export function checklist(hotel: Hotel, listing: Listing | undefined, data: AdminData): Check[] {
  const l = listing?.data ?? {}
  const basics = l.basics ?? {}
  const loc = l.location ?? {}
  const legal = l.legal ?? {}
  const photos: unknown[] = l.photos ?? hotel.data.photos ?? []
  const rooms: Json[] = l.rooms ?? hotel.data.rooms ?? []
  const v = (kind: string) => data.verifications.find((x) => x.listingId === listing?.id && x.kind === kind)
  const payout = data.payouts.find((p) => p.listingId === listing?.id)
  const priced = rooms.filter((r) => Number(r.price) > 0)
  const latRaw = loc.lat ?? hotel.data.lat
  const lngRaw = loc.lng ?? hotel.data.lng
  const lat = latRaw == null || latRaw === '' ? null : Number(latRaw)
  const lng = lngRaw == null || lngRaw === '' ? null : Number(lngRaw)
  // Rough box around India, catches pins dropped in the wrong place (e.g. a minus sign)
  const inIndia = lat != null && lat >= 6 && lat <= 37.5 && (lng == null || (lng >= 68 && lng <= 97.5))

  const gst = gstinState(legal.gstin)
  const pan = up(legal.pan)
  const ifsc = up(legal.ifsc)

  const out: Check[] = [
    { label: 'Property name & description', state: (basics.name || hotel.name) && (basics.description || hotel.data.description) ? 'ok' : 'missing', detail: basics.propertyType || '' },
    { label: 'Address & map pin', state: !(loc.address || hotel.data.address) || lat == null ? 'missing' : !inIndia ? 'check' : loc.addressConfirmed === false ? 'check' : 'ok', detail: lat != null && !inIndia ? 'Map pin is outside India' : [loc.area, loc.city, loc.pincode].filter(Boolean).join(', ') },
    { label: 'Photos (at least 10)', state: photos.length >= 10 ? 'ok' : photos.length ? 'check' : 'missing', detail: `${photos.length} added` },
    { label: 'Room types & prices', state: rooms.length && priced.length === rooms.length ? 'ok' : rooms.length ? 'check' : 'missing', detail: `${rooms.length} room type${rooms.length === 1 ? '' : 's'}` },
    { label: 'Policies (check-in, cancellation)', state: l.policies?.checkIn && l.policies?.cancellation ? 'ok' : listing ? 'missing' : 'check', detail: l.policies?.checkIn ? `Check-in ${l.policies.checkIn}` : '' },
    { label: 'GSTIN', state: v('gstin')?.status === 'verified' ? 'ok' : gst, detail: up(legal.gstin) || 'Not given' },
    { label: 'PAN of owner / firm', state: !pan ? 'missing' : PAN.test(pan) ? (v('pan')?.status === 'verified' ? 'ok' : 'check') : 'check', detail: pan ? `${pan.slice(0, 3)}•••${pan.slice(-2)}` : 'Not given' },
    { label: 'Bank account for payouts', state: payout?.status === 'verified' ? 'ok' : legal.accountLast4 && IFSC.test(ifsc) ? 'check' : 'missing', detail: legal.accountLast4 ? `${legal.bankName || 'Bank'} ••${legal.accountLast4}` : 'Not given' },
    { label: 'Owner phone & email', state: basics.phone && basics.email ? 'ok' : 'missing', detail: basics.phone || '' },
    { label: 'Partner agreement accepted', state: legal.agreed ? 'ok' : 'missing', detail: legal.legalName || '' },
  ]
  return out
}

/** True when a GSTIN-shaped value sits in another legal field (e.g. typed into Legal name). */
export function misplacedGstin(legal: Json): boolean {
  const re = /\b\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/i
  return Object.entries(legal ?? {}).some(([k, v]) => k !== 'gstin' && typeof v === 'string' && re.test(v))
}

export const doneCount = (c: Check[]) => c.filter((x) => x.state === 'ok').length

export function listingFor(h: Hotel, data: AdminData) {
  return data.listings.find((l) => l.slug === h.slug) ?? data.listings.find((l) => l.id === h.slug)
}

export function ownerFor(h: Hotel, data: AdminData) {
  return data.owners.find((o) => o.id === h.ownerId)
}

/* ---------- Performance ---------- */

export interface Perf {
  bookings: number
  cancelled: number
  nights: number
  revenue: number
  rating: number | null
  reviews: number
}

const COUNTED = new Set(['confirmed', 'completed', 'checked_in', 'checked_out'])

export function perfFor(slug: string, data: AdminData, sinceDays = 3650): Perf {
  const since = Date.now() - sinceDays * 864e5
  const bs = data.bookings.filter((b) => b.hotelSlug === slug && new Date(b.createdAt).getTime() >= since)
  const ok = bs.filter((b) => COUNTED.has(b.status))
  const rs = data.reviews.filter((r) => r.hotelSlug === slug)
  return {
    bookings: ok.length,
    cancelled: bs.filter((b) => b.status === 'cancelled').length,
    nights: ok.reduce((s, b) => s + b.nights * b.rooms, 0),
    revenue: ok.reduce((s, b) => s + b.amount, 0),
    rating: rs.length ? rs.reduce((s, r) => s + r.rating, 0) / rs.length : null,
    reviews: rs.length,
  }
}

export const isCounted = (b: Booking) => COUNTED.has(b.status)
