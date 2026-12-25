import { supabase } from './supabase'
import type { Hotel, Listing } from './data'
import { allAmenities, bedCatalog, cancellationOptions, mealPlans, multiRoomTypes, SHARED_BATH } from '../inndesk/options'
import { houseRuleLines, policyGroups } from '../inndesk/policyRules'

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Json = Record<string, any>

/**
 * The admin edits the hotel's InnDesk listing itself (the same object InnDesk saves), so every field
 * InnDesk has can be changed here and the owner sees the same details. On save, the parts of the
 * trpotels.com hotel record that InnDesk builds from the listing are rebuilt the same way.
 *
 * One older hotel has no InnDesk listing. For it a listing-shaped draft is made from the hotel record
 * (`lite`), only the fields the hotel record has are shown, and only the hotel record is saved.
 */
export interface Draft {
  L: Json
  lite: boolean
}

const s = (v: unknown) => (v == null ? '' : String(v))
const EXTRAS = /\n\nAlso at the property: ([\s\S]*?)\.?$/

function withDefaults(l: Json): Json {
  l.basics = { name: '', propertyType: '', stars: 0, description: '', highlights: [], phone: '', email: '', ...(l.basics ?? {}) }
  if (!Array.isArray(l.basics.highlights)) l.basics.highlights = []
  l.location = { city: '', area: '', address: '', pincode: '', ...(l.location ?? {}) }
  if (!Array.isArray(l.location.landmarks)) l.location.landmarks = []
  l.policies = { checkIn: '12:00 PM', checkOut: '11:00 AM', cancellation: 'free24', payAtHotel: true, coupleFriendly: false, localIds: true, pets: false, smoking: false, childrenFreeAge: 5, extraBed: 0, rules: [], ...(l.policies ?? {}) }
  if (!Array.isArray(l.policies.rules)) l.policies.rules = []
  l.policies.house = { ...(l.policies.house ?? {}) }
  l.legal = { legalName: '', gstin: '', pan: '', ...(l.legal ?? {}) }
  l.amenities = Array.isArray(l.amenities) ? l.amenities : []
  l.amenityDetails = { ...(l.amenityDetails ?? {}) }
  l.amenityEntries = { ...(l.amenityEntries ?? {}) }
  l.rooms = Array.isArray(l.rooms) ? l.rooms : []
  l.photos = (Array.isArray(l.photos) ? l.photos : []).filter((p: Json) => p && typeof p.url === 'string' && p.url)
  l.photos.forEach((p: Json, i: number) => { if (!p.id) p.id = `p${i}`; if (!p.tag) p.tag = 'Other' })
  l.inclusions = Array.isArray(l.inclusions) ? l.inclusions : []
  return l
}

export function draftFrom(hotel: Hotel, listing?: Listing): Draft {
  if (listing) return { L: withDefaults(structuredClone(listing.data ?? {})), lite: false }
  const h = hotel.data ?? {}
  const extras = s(h.description).match(EXTRAS)?.[1]?.split(/,\s*/) ?? []
  const cancel = cancellationOptions.find((o) => `${o.label}.` === h.partner?.cancellation)?.id ?? 'free24'
  const L: Json = {
    slug: hotel.slug,
    basics: { name: s(h.name ?? hotel.name), propertyType: s(h.partner?.propertyType), stars: Number(h.partner?.stars) || 0, description: s(h.description).replace(EXTRAS, ''), highlights: Array.isArray(h.highlights) ? [...h.highlights] : [] },
    location: { address: s(h.address), area: s(h.area), city: s(h.city ?? hotel.city), lat: h.lat ?? null, lng: h.lng ?? null },
    policies: { checkIn: s(h.partner?.checkIn), checkOut: s(h.partner?.checkOut), cancellation: cancel, payAtHotel: h.payAtHotel !== false, coupleFriendly: !!h.coupleFriendly },
    amenities: allAmenities.filter((a) => (a.key && (h.amenities ?? []).includes(a.key)) || (!a.key && extras.includes(a.label))).map((a) => a.id),
    rooms: (h.rooms ?? []).map((r: Json) => ({ id: s(r.id), name: s(r.name), price: Number(r.price) || 0, mrp: Number(r.mrp) > Number(r.price) ? Number(r.mrp) : undefined, count: Number(r.count) || 0, maxGuests: Number(r.maxGuests) || 1 })),
    photos: (h.photos ?? []).map((u: unknown, i: number) => ({ id: `p${i}`, url: s(u), tag: ['Photo', ''].includes(s(h.photoTags?.[i])) ? 'Other' : s(h.photoTags[i]) })).filter((p: Json) => /^https:\/\//.test(p.url)),
  }
  return { L: withDefaults(L), lite: true }
}

/* ---------- room helpers, as InnDesk works them out ---------- */

const SQM = 10.7639
export const isMulti = (r: Json) => multiRoomTypes.includes(s(r.roomType))
export function roomCounts(r: Json) {
  return isMulti(r) ? { bedrooms: Math.max(1, r.bedrooms ?? 1), living: Math.max(0, r.livingRooms ?? 0) } : { bedrooms: 1, living: 0 }
}
/** Beds per bedroom and living room, with one empty line where nothing is set yet. */
export function bedsOf(r: Json): { bedrooms: Json[][]; living: Json[][] } {
  const c = roomCounts(r)
  const fill = (a: Json[][] | undefined, n: number) => Array.from({ length: n }, (_, i) => (a?.[i]?.length ? a[i] : [{ type: '', count: 0 }]))
  return { bedrooms: fill(r.beds?.bedrooms, c.bedrooms), living: fill(r.beds?.living, c.living) }
}
const sleeps = (t: string) => bedCatalog.find((b) => b.name === t)?.sleeps ?? 0
export function bedSummary(r: Json) {
  const b = bedsOf(r)
  const n: Record<string, number> = {}
  for (const x of [...b.bedrooms, ...b.living].flat()) if (x.type && x.count) n[x.type] = (n[x.type] ?? 0) + x.count
  return Object.entries(n).map(([t, c]) => `${c} ${t}${c > 1 ? 's' : ''}`).join(' + ') || s(r.bed)
}
/** Occupancy InnDesk pre-fills from the beds (capped at 10 adults / 10 children). */
export function autoOccupancy(r: Json) {
  const b = bedsOf(r)
  const all = [...b.bedrooms, ...b.living]
  const n = all.flat().reduce((a, x) => a + sleeps(x.type) * (x.count || 0), 0)
  const rooms = all.filter((g) => g.some((x) => x.type && x.count)).length
  const extra = r.extraBed ? r.extraBedMax ?? 0 : 0
  const cap = (v: number) => Math.min(10, v)
  const baseChildren = cap(Math.max(rooms, n ? 1 : 0))
  const maxChildren = cap(Math.max(baseChildren, Math.ceil(n / 2) + extra))
  const maxAdults = cap(n + extra)
  return { baseAdults: cap(n), maxAdults, baseChildren, maxChildren, maxOccupancy: Math.min(maxAdults + maxChildren, maxAdults + baseChildren) }
}
/** Fields InnDesk keeps in step whenever a room changes. */
export function syncRoom(r: Json, changed: Json): Json {
  const x = { ...r, ...changed }
  const has = (k: string) => k in changed
  if (x.size) x.sizeSqft = Math.round(x.sizeUnit === 'sqm' ? x.size * SQM : x.size)
  if (has('beds') || has('bedrooms') || has('livingRooms') || has('roomType')) x.bed = bedSummary(x)
  // Occupancy follows the beds only when the beds change (or the admin asks for it again), as in InnDesk.
  const bedsMoved = has('beds') || has('bedrooms') || has('livingRooms') || has('extraBed') || has('extraBedMax') || (has('occupancyManual') && !changed.occupancyManual)
  if (bedsMoved && !x.occupancyManual) x.occupancy = autoOccupancy(x)
  if ((bedsMoved || has('occupancy')) && x.occupancy?.maxOccupancy) x.maxGuests = x.occupancy.maxOccupancy
  if (has('mealPlan')) x.breakfast = x.mealPlan !== mealPlans[0]
  if (has('baths')) { x.bathrooms = x.baths.length; x.bathroomType = x.baths.some((b: Json) => b.attached === SHARED_BATH) ? 'Shared' : 'Private' }
  return x
}
export const newRoom = (): Json => ({ id: Math.random().toString(36).slice(2, 8), name: '', bed: '', sizeSqft: 0, maxGuests: 1, count: 1, price: 0, breakfast: false, amenities: [], bedrooms: 1, livingRooms: 0, extraBed: null, mealPlan: mealPlans[0] })

/* ---------- checks ---------- */

export type Errors = Partial<Record<string, string>>
const num = (v: unknown) => (v === '' || v == null ? NaN : Number(v))

export function validate({ L, lite }: Draft): Errors {
  const e: Errors = {}
  const b = L.basics, loc = L.location, g = L.legal
  if (s(b.name).trim().length < 3) e['basics.name'] = 'Enter the hotel name.'
  if (b.yearBuilt && b.bookingSince && b.bookingSince < b.yearBuilt) e['basics.bookingSince'] = 'This can’t be before the year the property was built.'
  if (b.channelManager && !s(b.channelManagerName).trim()) e['basics.channelManagerName'] = 'Enter the channel manager’s name.'
  if (!lite) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s(b.email).trim())) e['contact.email'] = 'Enter a valid email ID.'
    if (!/^[6-9]\d{9}$/.test(s(b.phone))) e['contact.phone'] = 'Enter a 10-digit mobile number.'
    if (b.whatsappSame === false && b.whatsapp && !/^[6-9]\d{9}$/.test(s(b.whatsapp))) e['contact.whatsapp'] = 'Enter a 10-digit WhatsApp number.'
    if (loc.pincode && !/^\d{6}$/.test(s(loc.pincode).trim())) e['location.pincode'] = 'Pin code has 6 digits.'
    if (s(loc.directions).trim() && s(loc.directions).trim().length < 100) e['location.directions'] = 'Directions need at least 100 characters, or leave them empty.'
    if (g.gstin && !/^[0-3][0-9][A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(s(g.gstin).trim().toUpperCase())) e['finance.gstin'] = 'This GSTIN is not in the right format (15 characters, e.g. 23ABCDE1234F1Z5).'
    if (g.pan && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(s(g.pan).trim().toUpperCase())) e['finance.pan'] = 'PAN has 10 characters, e.g. ABCDE1234F.'
    if (g.msme && g.udyam && !/^UDYAM-[A-Z]{2}-\d{2}-\d{7}$/.test(s(g.udyam).trim().toUpperCase())) e['finance.udyam'] = 'A Udyam number looks like UDYAM-DL-01-0001234.'
  }
  if (s(loc.city).trim().length < 2) e['location.city'] = 'Enter the city.'
  if (s(loc.address).trim().length < 5) e['location.address'] = 'Enter the full address.'
  if (loc.lat != null || loc.lng != null) {
    const lat = num(loc.lat), lng = num(loc.lng)
    if (!(lat >= 6 && lat <= 37.5) || !(lng >= 68 && lng <= 97.5)) e['location.lat'] = 'The map pin must be in India (latitude 6 to 37.5, longitude 68 to 97.5).'
  }
  ;(L.rooms as Json[]).forEach((r, i) => {
    const k = `rooms.${i}`
    if (s(r.name).trim().length < 2) e[k] = 'Enter the room name.'
    else if (!(num(r.price) > 0)) e[k] = 'Enter a price above ₹0.'
    else if (r.mrp != null && r.mrp !== '' && !(num(r.mrp) >= num(r.price))) e[k] = 'MRP must be the same as or more than the price.'
    else if (!(num(r.count) >= 0) || !Number.isInteger(num(r.count))) e[k] = 'Enter how many rooms of this type (0 or more).'
    else if (!(num(r.maxGuests) >= 1)) e[k] = 'Set at least 1 guest (beds or occupancy).'
    else if (r.saleFrom && r.saleTo && r.saleTo < r.saleFrom) e[k] = 'The sale end date is before the start date.'
  })
  return e
}

/** Which section an error belongs to (the part before the first dot). */
export const sectionOf = (key: string) => key.split('.')[0]

/* ---------- what changed ---------- */

const pick = (o: Json, keys: string[]) => JSON.stringify(keys.map((k) => o?.[k] ?? null))
const CONTACT = ['email', 'phone', 'landline', 'whatsappSame', 'whatsapp', 'customerCare', 'phoneList', 'emailList', 'websiteList']
const BASICS = ['name', 'displayName', 'propertyType', 'category', 'stars', 'starsChosen', 'yearBuilt', 'bookingSince', 'channelManager', 'channelManagerName', 'chain', 'floors', 'description', 'highlights']
export const SECTION_LABEL: Record<string, string> = {
  photos: 'photos', basics: 'basic info', contact: 'contact details', rules: 'guest rules', location: 'location',
  policies: 'policies', rooms: 'rooms & prices', amenities: 'amenities', inclusions: 'inclusions', finance: 'tax details',
}
export function changedSections(a: Json, b: Json): string[] {
  const out: string[] = []
  const pol = (p: Json) => { const { house: _h, ...rest } = p ?? {}; return JSON.stringify(rest) }
  if (JSON.stringify(a.photos) !== JSON.stringify(b.photos)) out.push('photos')
  if (pick(a.basics, BASICS) !== pick(b.basics, BASICS)) out.push('basics')
  if (pick(a.basics, CONTACT) !== pick(b.basics, CONTACT)) out.push('contact')
  if (JSON.stringify(a.policies?.house ?? {}) !== JSON.stringify(b.policies?.house ?? {})) out.push('rules')
  if (JSON.stringify(a.location) !== JSON.stringify(b.location)) out.push('location')
  if (pol(a.policies) !== pol(b.policies)) out.push('policies')
  if (JSON.stringify(a.rooms) !== JSON.stringify(b.rooms)) out.push('rooms')
  if (JSON.stringify([a.amenities, a.amenityDetails, a.amenityEntries]) !== JSON.stringify([b.amenities, b.amenityDetails, b.amenityEntries])) out.push('amenities')
  if (JSON.stringify(a.inclusions ?? []) !== JSON.stringify(b.inclusions ?? [])) out.push('inclusions')
  if (JSON.stringify(a.legal) !== JSON.stringify(b.legal)) out.push('finance')
  return out
}

/* ---------- save ---------- */

const hueOf = (slug: string) => [...slug].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7)
const CANCEL_HOURS: Record<string, number> = { freeCheckin: 0, free24: 24, free48: 48, free72: 72, nonref: -1 }

/** The rule lines guests read on trpotels.com, built as InnDesk builds them. */
function guestRules(L: Json): string[] {
  const p = L.policies
  return [
    p.localIds ? 'Guests with local IDs are allowed.' : 'Guests with local IDs are not allowed.',
    p.pets ? 'Pets are allowed.' : 'Pets are not allowed.',
    p.smoking ? 'Smoking is allowed in designated areas.' : 'Smoking is not allowed anywhere on the property.',
    ...houseRuleLines(p.house),
    `Children up to ${p.childrenFreeAge} years stay free using existing beds.`,
    ...(p.extraBed > 0 ? [`Extra bed: ₹${p.extraBed} per night.`] : ['Extra beds are not available.']),
    ...(p.rulesReview?.approved ?? []),
  ]
}

/** Listing as it will be saved: tidied, and the policy flags kept in step with the house rules (as InnDesk does). */
function finishListing(before: Json, L: Json): Json {
  const l = structuredClone(L)
  const t = (o: Json, k: string) => { if (typeof o[k] === 'string') o[k] = o[k].trim() }
  ;['name', 'displayName', 'description', 'email', 'channelManagerName', 'chain', 'customerCare', 'landline'].forEach((k) => t(l.basics, k))
  ;['address', 'area', 'city', 'state', 'pincode', 'directions'].forEach((k) => t(l.location, k))
  l.basics.highlights = (l.basics.highlights ?? []).map((x: string) => x.trim()).filter(Boolean)
  l.location.landmarks = (l.location.landmarks ?? []).filter((x: Json) => s(x.name).trim() || s(x.distance).trim())
  l.legal.gstin = s(l.legal.gstin).trim().toUpperCase()
  l.legal.pan = s(l.legal.pan).trim().toUpperCase()
  if (l.legal.udyam) l.legal.udyam = s(l.legal.udyam).trim().toUpperCase()
  l.rooms = l.rooms.map((r: Json) => ({ ...r, name: s(r.name).trim(), price: Number(r.price), mrp: r.mrp === '' || r.mrp == null ? undefined : Number(r.mrp), count: Number(r.count) }))
  const h = l.policies.house ?? {}
  // A follow-up question is kept only while its parent answer still asks it.
  for (const g of policyGroups) for (const r of g.rules) if (r.follow && !(typeof h[r.id] === 'string' && r.follow.when.includes(h[r.id] as string))) delete h[r.follow.rule.id]
  if (h.couples) l.policies.coupleFriendly = h.couples === 'yes' && h.coupleTag !== 'no'
  if (h.localIds) l.policies.localIds = h.localIds === 'yes'
  if (h.petsAllowed) l.policies.pets = h.petsAllowed === 'yes'
  if (h.smoking) l.policies.smoking = h.smoking === 'yes'
  // House rules the admin typed are approved by the admin, so they show to guests straight away.
  const lines = (l.policies.rules ?? []).map((x: string) => x.trim()).filter(Boolean)
  if (JSON.stringify(lines) !== JSON.stringify((before.policies?.rules ?? []).map((x: string) => x.trim()).filter(Boolean))) {
    l.policies.rules = lines
    if (lines.length) l.policies.rulesReview = { ...(l.policies.rulesReview ?? {}), status: 'approved', lines, approved: lines, submittedAt: new Date().toISOString() }
    else delete l.policies.rulesReview
  }
  if (!l.inclusions?.length) delete l.inclusions
  l.updatedAt = new Date().toISOString()
  return l
}

/** The trpotels.com hotel record: what InnDesk's toHotel builds from the listing, over the record's other fields. */
function hotelFrom(hotel: Hotel, before: Json, l: Json, lite: boolean): Json {
  const h: Json = structuredClone(hotel.data ?? {})
  const b = l.basics, loc = l.location, p = l.policies
  const t = (v: unknown) => s(v).trim()
  h.name = t(b.name)
  if (t(loc.city) !== t(before.location.city)) h.city = t(loc.city)
  if (lite) {
    h.area = t(loc.area)
    h.address = t(loc.address)
  } else {
    // Keep a nearby-town tail InnDesk may have added to the area ("…, Greater Noida").
    const oldArea = t(before.location.area)
    const tail = oldArea && s(h.area).startsWith(oldArea) ? s(h.area).slice(oldArea.length) : ''
    h.area = t(loc.area) + tail
    h.address = [t(loc.address), t(loc.area), `${t(loc.city)} ${t(loc.pincode)}`.trim(), t(loc.state)].filter(Boolean).join(', ')
    const near = (loc.landmarks ?? []).filter((x: Json) => x.name && x.distance)
    h.nearby = near
    h.distance = near[0] ? `${near[0].distance} from ${near[0].name}` : t(loc.area)
  }
  if (loc.lat != null && loc.lng != null && loc.lat !== '' && loc.lng !== '') { h.lat = Number(loc.lat); h.lng = Number(loc.lng) }
  const cancel = cancellationOptions.find((o) => o.id === p.cancellation) ?? cancellationOptions[1]
  if (!lite) h.tags = [b.stars ? `${b.stars}-star ${s(b.propertyType).toLowerCase()}` : b.propertyType, p.coupleFriendly ? 'Couple friendly' : '', cancel.id === 'nonref' ? '' : cancel.short].filter(Boolean).slice(0, 3)
  h.highlights = (b.highlights ?? []).filter(Boolean).slice(0, 4)
  const picked = (l.amenities as string[]).map((id) => allAmenities.find((a) => a.id === id)).filter(Boolean) as { id: string; label: string; key?: string }[]
  h.amenities = picked.filter((a) => a.key).map((a) => a.key)
  const extras = picked.filter((a) => !a.key).map((a) => a.label)
  h.description = t(b.description) + (extras.length ? `\n\nAlso at the property: ${extras.join(', ')}.` : '')
  const kept = new Set((l.photos as Json[]).map((x) => x.url))
  h.photos = l.photos.map((x: Json) => x.url)
  h.photoTags = l.photos.map((x: Json) => (x.tag === 'Other' ? 'Photo' : x.tag))
  const old = new Map<string, Json>((h.rooms ?? []).map((r: Json) => [s(r.id), r]))
  if (lite) {
    h.rooms = (h.rooms ?? []).filter((r: Json) => l.rooms.some((x: Json) => x.id === r.id)).map((r: Json) => {
      const x = l.rooms.find((y: Json) => y.id === r.id)
      const out: Json = { ...r, name: x.name, price: x.price, mrp: x.mrp && x.mrp > x.price ? x.mrp : x.price, count: x.count, maxGuests: Number(x.maxGuests) }
      if (out.photo && !kept.has(out.photo)) delete out.photo
      return out
    })
  } else {
    const photoUrl = (id?: string) => l.photos.find((x: Json) => x.id === id)?.url
    h.rooms = l.rooms.map((r: Json, i: number) => {
      const id = `${hotel.slug}-${r.id}`
      const o = old.get(id) ?? {}
      const out: Json = {
        ...o, id, name: r.name, size: `${r.sizeSqft ?? 0} sq ft · ${bedSummary(r)}`,
        features: [...(r.breakfast ? ['Free breakfast'] : []), ...(r.amenities ?? [])].slice(0, 4),
        price: r.price, mrp: r.mrp && r.mrp > r.price ? r.mrp : r.price, maxGuests: Number(r.maxGuests), hue: o.hue ?? (hueOf(hotel.slug) + i * 24) % 360,
        photo: photoUrl(r.photoId), count: r.count,
      }
      if (!out.photo) delete out.photo
      return out
    })
    h.freeBreakfast = l.rooms.some((r: Json) => r.breakfast)
  }
  h.payAtHotel = p.payAtHotel
  h.coupleFriendly = p.coupleFriendly
  h.partner = { ...(h.partner ?? {}), propertyType: b.propertyType || h.partner?.propertyType, checkIn: p.checkIn || h.partner?.checkIn, checkOut: p.checkOut || h.partner?.checkOut, cancellation: `${cancel.label}.`, cancelHours: CANCEL_HOURS[cancel.id] }
  if (b.stars) h.partner.stars = b.stars
  else delete h.partner.stars
  if (!lite) h.partner.rules = guestRules(l)
  return h
}

export async function saveHotel(hotel: Hotel, listing: Listing | undefined, before: Draft, d: Draft) {
  const l = d.lite ? structuredClone(d.L) : finishListing(before.L, d.L)
  if (d.lite) l.rooms = l.rooms.map((r: Json) => ({ ...r, name: s(r.name).trim(), price: Number(r.price), mrp: r.mrp === '' || r.mrp == null ? undefined : Number(r.mrp), count: Number(r.count) }))
  const h = hotelFrom(hotel, before.L, l, d.lite)
  const what = changedSections(before.L, d.L).map((k) => SECTION_LABEL[k])
  const { error } = await supabase.rpc('admin_edit_hotel', {
    p_slug: hotel.slug, p_name: h.name, p_city: s(h.city ?? hotel.city), p_hotel: h,
    p_listing_id: d.lite ? null : listing?.id ?? null, p_listing: d.lite ? null : l,
    p_note: what.length ? `Changed ${what.join(', ')}` : 'Saved with no changes',
  })
  if (error) {
    if (/admin_edit_hotel/.test(error.message) && /(find|exist)/i.test(error.message)) throw new Error('The edit step is not switched on in the database yet. Run the SQL file in Supabase first.')
    throw new Error(error.message)
  }
}

/** Shrinks a photo to at most 1600 px on the long side (JPEG) and uploads it. Returns the listing photo. */
export async function uploadPhoto(file: File, slug: string): Promise<Json> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error(`${file.name}: use a JPG, PNG or WebP photo.`)
  if (file.size > 15 * 1024 * 1024) throw new Error(`${file.name} is bigger than 15 MB.`)
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * k)
  c.height = Math.round(bmp.height * k)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  const landscape = bmp.width > bmp.height
  bmp.close()
  const blob: Blob = await new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('Could not read the photo.'))), 'image/jpeg', 0.85))
  const { data: u } = await supabase.auth.getUser()
  if (!u.user) throw new Error('Please sign in again.')
  const id = Math.random().toString(36).slice(2, 10)
  // Storage lets each signed-in user write only inside a folder named with their own user id.
  const path = `${u.user.id}/admin-${slug}/${id}.jpg`
  const { error } = await supabase.storage.from('hotel-photos').upload(path, blob, { contentType: 'image/jpeg', upsert: false })
  if (error) throw new Error(`${file.name}: ${error.message}`)
  return { id, url: supabase.storage.from('hotel-photos').getPublicUrl(path).data.publicUrl, tag: 'Other', landscape }
}
