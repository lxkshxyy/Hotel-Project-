import { hotels as localHotels } from '../data/hotels'
import type { Booking, Hotel } from '../data/types'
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
    if (isDemoMode || !supabase) return localHotels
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

/* ---------- bookings ---------- */

export type NewBooking = Omit<Booking, 'created_at' | 'status' | 'user_id'>

export async function createBooking(b: NewBooking, userId: string): Promise<Booking> {
  const row: Booking = { ...b, user_id: userId, status: 'confirmed', created_at: new Date().toISOString() }
  if (isDemoMode || !supabase) {
    const all = readLocal<Booking[]>(DEMO_BOOKINGS, [])
    writeLocal(DEMO_BOOKINGS, [row, ...all])
    const pts = readLocal<number>(DEMO_POINTS, 150)
    writeLocal(DEMO_POINTS, pts - b.points_used + Math.floor(b.amount / 100))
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
    writeLocal(
      DEMO_BOOKINGS,
      all.map((b) => (b.id === id ? { ...b, status: 'cancelled' } : b)),
    )
    return
  }
  const { error } = await supabase.rpc('cancel_booking', { booking_id: id })
  if (error) throw new Error(error.message)
}

/* ---------- Club points ---------- */

export async function getPoints(userId: string): Promise<number> {
  if (isDemoMode || !supabase) return readLocal<number>(DEMO_POINTS, 150)
  const { data, error } = await supabase.from('profiles').select('points').eq('id', userId).maybeSingle()
  if (error) return 0
  return (data?.points as number) ?? 0
}
