import { hotels as localHotels } from '../data/hotels'
import type { Booking, Hotel } from '../data/types'
import { bonusBetween, clubStatus, pointsFor } from './club'
import { fetchPartnerHotels, reportPartnerBooking } from './partner'
import { isDemoMode, supabase } from './supabase'

/* ---------- small localStorage helpers (demo mode) ---------- */

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeLocal(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage full or blocked — ignore */
  }
}

const DEMO_BOOKINGS = 'stayeasy.demo.bookings'
const DEMO_POINTS = 'stayeasy.demo.points'

/* ---------- hotels ---------- */

let hotelCache: Promise<Hotel[]> | null = null

export function getHotels(): Promise<Hotel[]> {
  if (hotelCache) return hotelCache
  hotelCache = (async () => {
    // Local mode: bundled StayEasy hotels plus live partner hotels from the InnDesk channel.
    if (isDemoMode || !supabase) return [...localHotels, ...(await fetchPartnerHotels())]
    const { data, error } = await supabase.from('hotels').select('data').eq('published', true)
    if (error || !data?.length) {
      if (error) console.warn('Falling back to bundled hotels:', error.message)
      return localHotels
    }
    return data.map((row) => row.data as Hotel)
  })()
  return hotelCache
}

export async function getHotel(slug: string) {
  const all = await getHotels()
  return all.find((h) => h.slug === slug) ?? null
}

const isPartnerSlug = (slug: string) => !localHotels.some((h) => h.slug === slug)

/* ---------- bookings ---------- */

export type NewBooking = Omit<Booking, 'created_at' | 'status' | 'user_id'>

export async function createBooking(b: NewBooking, userId: string): Promise<Booking> {
  const row: Booking = { ...b, user_id: userId, status: 'confirmed', created_at: new Date().toISOString() }
  if (isDemoMode || !supabase) {
    const all = readLocal<Booking[]>(DEMO_BOOKINGS, [])
    const mine = all.filter((x) => x.user_id === userId)
    const before = clubStatus(mine).tier
    const after = clubStatus([row, ...mine]).tier
    writeLocal(DEMO_BOOKINGS, [row, ...all])
    const pts = readLocal<number>(DEMO_POINTS, 0)
    writeLocal(DEMO_POINTS, pts - b.points_used + pointsFor(b.amount) + bonusBetween(before, after))
    if (isPartnerSlug(row.hotel_slug)) reportPartnerBooking(row)
    return row
  }
  const { data, error } = await supabase.from('bookings').insert(row).select().single()
  if (error) throw new Error(error.message)
  return data as Booking
}

export async function listBookings(userId: string): Promise<Booking[]> {
  if (isDemoMode || !supabase) {
    return readLocal<Booking[]>(DEMO_BOOKINGS, []).filter((b) => b.user_id === userId)
  }
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return (data ?? []) as Booking[]
}

export async function getBooking(id: string): Promise<Booking | null> {
  if (isDemoMode || !supabase) {
    return readLocal<Booking[]>(DEMO_BOOKINGS, []).find((b) => b.id === id) ?? null
  }
  const { data, error } = await supabase.from('bookings').select('*').eq('id', id).maybeSingle()
  if (error) throw new Error(error.message)
  return (data as Booking) ?? null
}

export async function cancelBooking(id: string): Promise<void> {
  if (isDemoMode || !supabase) {
    const all = readLocal<Booking[]>(DEMO_BOOKINGS, [])
    const b = all.find((x) => x.id === id)
    writeLocal(
      DEMO_BOOKINGS,
      all.map((x) => (x.id === id ? { ...x, status: 'cancelled' } : x)),
    )
    // Same as the database: refund points spent, take back points earned.
    if (b && b.status === 'confirmed') writeLocal(DEMO_POINTS, Math.max(0, readLocal<number>(DEMO_POINTS, 0) + b.points_used - pointsFor(b.amount)))
    if (b && isPartnerSlug(b.hotel_slug)) reportPartnerBooking({ ...b, status: 'cancelled' })
    return
  }
  const { error } = await supabase.rpc('cancel_booking', { booking_id: id })
  if (error) throw new Error(error.message)
}

/* ---------- Club points ---------- */

export async function getPoints(userId: string): Promise<number> {
  if (isDemoMode || !supabase) return readLocal<number>(DEMO_POINTS, 0)
  const { data, error } = await supabase.from('profiles').select('points').eq('id', userId).maybeSingle()
  if (error) return 0
  return (data?.points as number) ?? 0
}
