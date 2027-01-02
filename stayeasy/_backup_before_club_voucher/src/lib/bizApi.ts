import { priceBizBooking, type BizBooking, type Company } from '../data/business'
import { hotels } from '../data/hotels'
import { addDays, nightsBetween, todayISO } from './format'

/*
 * Business bookings. Kept in this browser for now (demo), like personal bookings in demo mode.
 * When the company tables are added to Supabase, swap these functions for database calls —
 * the pages only use the functions below.
 */

const KEY = 'stayeasy.demo.bizbookings'

function readAll(): BizBooking[] {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as BizBooking[]) : []
  } catch {
    return []
  }
}
function writeAll(list: BizBooking[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    /* ignore */
  }
}

/** Two sample trips so a new company account isn't empty. */
function sampleTrips(c: Company): BizBooking[] {
  const make = (id: string, slug: string, inDays: number, nights: number, qty: Record<number, number>, travellers: string[], purpose: string, cc: string): BizBooking => {
    const h = hotels.find((x) => x.slug === slug)!
    const q: Record<string, number> = {}
    Object.entries(qty).forEach(([i, n]) => (q[h.rooms[Number(i)].id] = n))
    const checkIn = addDays(todayISO(), inDays)
    const p = priceBizBooking(c, h, q, nights)
    let t = 0
    const lines = p.lines.flatMap((l) =>
      Array.from({ length: l.qty }, () => ({ roomId: l.room.id, roomName: l.room.name, traveller: travellers[t++] ?? 'Guest', rate: l.rate, overLimit: l.rate > p.limit })),
    )
    return {
      id,
      companyId: c.id,
      bookedBy: 'Riya Sharma',
      hotelSlug: h.slug,
      hotelName: h.name,
      hotelCity: h.city,
      checkIn,
      checkOut: addDays(checkIn, nights),
      nights,
      lines,
      purpose,
      costCentre: cc,
      po: '',
      pay: 'credit',
      subtotal: p.subtotal,
      teamDiscount: p.teamDiscount,
      gst: p.gst,
      total: p.total,
      publicTotal: p.publicTotal,
      status: 'confirmed',
      createdAt: new Date().toISOString(),
    }
  }
  return [
    make('SEB-48213', 'prime-aerocity-delhi', 9, 2, { 0: 4, 1: 2 }, ['Riya Sharma', 'Karan Verma', 'Neha Gupta', 'Vikram Rao', 'Anita Rao', 'Arjun Mehta'], 'Client visit', c.costCentres[0]),
    make('SEB-52690', 'lite-whitefield-bengaluru', 23, 2, { 0: 1 }, ['Riya Sharma'], 'Project work', c.costCentres[3]),
  ]
}

export function listBizBookings(c: Company): BizBooking[] {
  let all = readAll()
  if (!all.some((b) => b.companyId === c.id)) {
    all = [...sampleTrips(c), ...all]
    writeAll(all)
  }
  return all.filter((b) => b.companyId === c.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function getBizBooking(c: Company, id: string) {
  return listBizBookings(c).find((b) => b.id === id) ?? null
}

export function saveBizBooking(b: BizBooking) {
  writeAll([b, ...readAll()])
}

export function cancelBizBooking(id: string) {
  writeAll(readAll().map((b) => (b.id === id ? { ...b, status: 'cancelled' } : b)))
}

/** Credit used = opening balance + confirmed bookings on company credit. */
export function creditUsed(c: Company, list: BizBooking[]) {
  return c.creditUsedOpening + list.filter((b) => b.status === 'confirmed' && b.pay === 'credit').reduce((s, b) => s + b.total, 0)
}
export function walletLeft(c: Company, list: BizBooking[]) {
  return c.walletBalance - list.filter((b) => b.status === 'confirmed' && b.pay === 'wallet').reduce((s, b) => s + b.total, 0)
}

export const roomNights = (b: BizBooking) => b.lines.length * nightsBetween(b.checkIn, b.checkOut)
