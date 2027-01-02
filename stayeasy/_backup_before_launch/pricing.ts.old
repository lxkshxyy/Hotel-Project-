import { gstRate, site } from '../config/site'
import type { Room } from '../data/types'

export interface PriceInput {
  room: Room
  nights: number
  rooms: number
  coupon?: string | null
  payNow?: boolean
  pointsToUse?: number
  /** Club discount for the signed-in member (0 when signed out). */
  memberRate?: number
}

export interface CouponResult {
  ok: boolean
  message: string
}

export function checkCoupon(code: string, nights: number): CouponResult {
  const c = code.trim().toUpperCase()
  if (!c) return { ok: false, message: 'Enter a coupon code.' }
  if (c === 'FIRSTSTAY') return { ok: true, message: `FIRSTSTAY applied — ₹${site.firstStayDiscount} off.` }
  if (c === 'LONGSTAY') {
    return nights >= 5
      ? { ok: true, message: 'LONGSTAY applied — 10% off for 5+ nights.' }
      : { ok: false, message: 'LONGSTAY needs a stay of 5 nights or more.' }
  }
  if (c === 'PAYNOW') return { ok: false, message: 'No code needed — choose "Pay now" below to get 5% off.' }
  return { ok: false, message: 'This coupon code is not valid.' }
}

export function priceBreakdown({ room, nights, rooms, coupon, payNow, pointsToUse = 0, memberRate = 0 }: PriceInput) {
  const units = nights * rooms
  const mrpTotal = room.mrp * units
  const roomTotal = room.price * units
  const instant = mrpTotal - roomTotal

  let amount = roomTotal
  const member = Math.round(amount * memberRate)
  amount -= member

  let couponOff = 0
  const code = coupon?.toUpperCase()
  if (code === 'FIRSTSTAY') couponOff = Math.min(site.firstStayDiscount, amount)
  if (code === 'LONGSTAY' && nights >= 5) couponOff = Math.round(amount * 0.1)
  amount -= couponOff

  const payNowOff = payNow ? Math.round(amount * site.payNowDiscount) : 0
  amount -= payNowOff

  const points = Math.max(0, Math.min(pointsToUse, amount))
  amount -= points

  // GST slab is decided by the per-night tariff of one room.
  const rate = gstRate(room.price)
  const tax = Math.round(amount * rate)
  const total = amount + tax

  return {
    units,
    mrpTotal,
    roomTotal,
    instant,
    member,
    couponOff,
    payNowOff,
    points,
    taxRate: rate,
    tax,
    total,
    saved: instant + member + couponOff + payNowOff + points,
    discountTotal: member + couponOff + payNowOff + points,
  }
}
