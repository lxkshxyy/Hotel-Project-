import { supabase } from './supabase'
import type { Hotel, Listing } from './data'

type Json = Record<string, any>

export interface PhotoForm {
  id: string
  url: string
  tag: string
}

export interface RoomForm {
  key: string
  name: string
  price: string
  mrp: string
  count: string
  maxGuests: string
}

/** Everything an admin can change on a hotel. Strings while editing; checked and converted on save. */
export interface HotelForm {
  name: string
  propertyType: string
  stars: string
  description: string
  email: string
  phone: string
  address: string
  area: string
  city: string
  state: string
  pincode: string
  lat: string
  lng: string
  checkIn: string
  checkOut: string
  payAtHotel: boolean
  coupleFriendly: boolean
  legalName: string
  gstin: string
  pan: string
  rooms: RoomForm[]
  /** Cover photo first. */
  photos: PhotoForm[]
}

const s = (v: unknown) => (v == null ? '' : String(v))
const EXTRAS = /\n\nAlso at the property: [\s\S]*$/

/** Fills the form from the owner's InnDesk listing when there is one, else from the hotel record. */
export function formFrom(hotel: Hotel, listing?: Listing): HotelForm {
  const h = hotel.data
  const l = listing?.data
  if (l) {
    const b = l.basics ?? {}
    const loc = l.location ?? {}
    const p = l.policies ?? {}
    const g = l.legal ?? {}
    return {
      name: s(b.name), propertyType: s(b.propertyType), stars: s(b.stars || ''), description: s(b.description),
      email: s(b.email), phone: s(b.phone),
      address: s(loc.address), area: s(loc.area), city: s(loc.city), state: s(loc.state), pincode: s(loc.pincode), lat: s(loc.lat), lng: s(loc.lng),
      checkIn: s(p.checkIn), checkOut: s(p.checkOut), payAtHotel: p.payAtHotel !== false, coupleFriendly: !!p.coupleFriendly,
      legalName: s(g.legalName), gstin: s(g.gstin), pan: s(g.pan),
      rooms: (l.rooms ?? []).map((r: Json) => ({ key: s(r.id), name: s(r.name), price: s(r.price), mrp: s(r.mrp ?? ''), count: s(r.count), maxGuests: s(r.maxGuests) })),
      photos: (l.photos ?? []).filter((p: Json) => p && typeof p.url === 'string' && p.url).map((p: Json, i: number) => ({ id: s(p.id || `p${i}`), url: p.url, tag: s(p.tag || 'Other') })),
    }
  }
  return {
    name: s(h.name ?? hotel.name), propertyType: s(h.partner?.propertyType), stars: s(h.partner?.stars ?? ''), description: s(h.description).replace(EXTRAS, ''),
    email: '', phone: '',
    address: s(h.address), area: s(h.area), city: s(h.city ?? hotel.city), state: '', pincode: '', lat: s(h.lat), lng: s(h.lng),
    checkIn: s(h.partner?.checkIn), checkOut: s(h.partner?.checkOut), payAtHotel: h.payAtHotel !== false, coupleFriendly: !!h.coupleFriendly,
    legalName: '', gstin: '', pan: '',
    rooms: (h.rooms ?? []).map((r: Json) => ({ key: s(r.id), name: s(r.name), price: s(r.price), mrp: s(r.mrp ?? ''), count: s(r.count ?? ''), maxGuests: s(r.maxGuests) })),
    photos: (h.photos ?? []).map((u: unknown, i: number) => ({ id: `p${i}`, url: s(u), tag: ['Photo', ''].includes(s(h.photoTags?.[i])) ? 'Other' : s(h.photoTags[i]) })).filter((p: PhotoForm) => /^https:\/\//.test(p.url)),
  }
}

export type Errors = Partial<Record<string, string>>

const num = (v: string) => (v.trim() === '' ? NaN : Number(v))

export function validate(f: HotelForm, hasListing: boolean): Errors {
  const e: Errors = {}
  if (f.name.trim().length < 3) e.name = 'Enter the hotel name.'
  if (f.city.trim().length < 2) e.city = 'Enter the city.'
  if (f.address.trim().length < 5) e.address = 'Enter the full address.'
  if (hasListing) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Enter a valid email ID.'
    if (!/^[6-9]\d{9}$/.test(f.phone.replace(/\D/g, '').slice(-10)) || f.phone.replace(/\D/g, '').length < 10) e.phone = 'Enter a 10-digit mobile number.'
    if (f.pincode.trim() && !/^\d{6}$/.test(f.pincode.trim())) e.pincode = 'Pin code has 6 digits.'
    if (f.gstin.trim() && !/^[0-3][0-9][A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(f.gstin.trim().toUpperCase())) e.gstin = 'This GSTIN is not in the right format (15 characters, e.g. 23ABCDE1234F1Z5).'
    if (f.pan.trim() && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(f.pan.trim().toUpperCase())) e.pan = 'PAN has 10 characters, e.g. ABCDE1234F.'
  }
  const lat = num(f.lat), lng = num(f.lng)
  if (f.lat.trim() || f.lng.trim()) {
    if (!(lat >= 6 && lat <= 37.5) || !(lng >= 68 && lng <= 97.5)) e.lat = 'The map pin must be in India (latitude 6 to 37.5, longitude 68 to 97.5).'
  }
  f.rooms.forEach((r, i) => {
    if (r.name.trim().length < 2) e[`room${i}`] = 'Enter the room name.'
    else if (!(num(r.price) > 0)) e[`room${i}`] = 'Enter a price above ₹0.'
    else if (r.mrp.trim() && !(num(r.mrp) >= num(r.price))) e[`room${i}`] = 'MRP must be the same as or more than the price.'
    else if (!(num(r.count) >= 0) || !Number.isInteger(num(r.count))) e[`room${i}`] = 'Enter how many rooms of this type (0 or more).'
    else if (!(num(r.maxGuests) >= 1) || !Number.isInteger(num(r.maxGuests))) e[`room${i}`] = 'Enter the most guests per room (1 or more).'
  })
  return e
}

/** Labels of what changed, for the activity log. */
export function changes(a: HotelForm, b: HotelForm): string[] {
  const L: Partial<Record<keyof HotelForm, string>> = {
    name: 'name', propertyType: 'property type', stars: 'stars', description: 'description', email: 'email', phone: 'phone',
    address: 'address', area: 'area', city: 'city', state: 'state', pincode: 'pin code', lat: 'map pin', lng: 'map pin',
    checkIn: 'check-in time', checkOut: 'check-out time', payAtHotel: 'pay at hotel', coupleFriendly: 'couple friendly',
    legalName: 'legal name', gstin: 'GSTIN', pan: 'PAN',
  }
  const out = new Set<string>()
  for (const k of Object.keys(L) as (keyof HotelForm)[]) if (String(a[k]).trim() !== String(b[k]).trim()) out.add(L[k]!)
  if (JSON.stringify(a.rooms) !== JSON.stringify(b.rooms)) out.add('rooms & prices')
  if (a.photos.map((p) => p.url).join() !== b.photos.map((p) => p.url).join()) out.add('photos')
  return [...out]
}

/** Builds the new listing and hotel record from the form and saves both in one database call. */
export async function saveHotel(hotel: Hotel, listing: Listing | undefined, before: HotelForm, f: HotelForm) {
  const t = (v: string) => v.trim()
  const n = (v: string) => (v.trim() === '' ? null : Number(v))
  const h: Json = structuredClone(hotel.data ?? {})
  const name = t(f.name)
  const changedCity = t(f.city) !== t(before.city)

  // Hotel record that trpotels.com shows (same shape InnDesk writes in toHotel).
  h.name = name
  if (changedCity) h.city = t(f.city)
  const city = changedCity ? t(f.city) : s(h.city ?? hotel.city)
  const suffix = s(h.description).match(EXTRAS)?.[0] ?? ''
  h.description = t(f.description) + suffix
  if (listing) {
    // Keep a nearby-town tail InnDesk may have added to the area ("…, Greater Noida").
    const oldArea = t(before.area)
    const tail = oldArea && s(h.area).startsWith(oldArea) ? s(h.area).slice(oldArea.length) : ''
    h.area = t(f.area) + tail
    h.address = [t(f.address), t(f.area), `${t(f.city)} ${t(f.pincode)}`.trim(), t(f.state)].filter(Boolean).join(', ')
  } else {
    h.area = t(f.area)
    h.address = t(f.address)
  }
  if (n(f.lat) != null && n(f.lng) != null) { h.lat = n(f.lat); h.lng = n(f.lng) }
  h.payAtHotel = f.payAtHotel
  h.coupleFriendly = f.coupleFriendly
  h.partner = { ...(h.partner ?? {}), checkIn: t(f.checkIn) || h.partner?.checkIn, checkOut: t(f.checkOut) || h.partner?.checkOut }
  if (t(f.propertyType)) h.partner.propertyType = t(f.propertyType)
  h.partner.stars = n(f.stars) || undefined
  const kept = new Set(f.photos.map((p) => p.url))
  h.photos = f.photos.map((p) => p.url)
  h.photoTags = f.photos.map((p) => (p.tag === 'Other' ? 'Photo' : p.tag))
  const roomId = (key: string) => (listing ? `${hotel.slug}-${key}` : key)
  h.rooms = (h.rooms ?? []).map((r: Json) => {
    const fr = f.rooms.find((x) => roomId(x.key) === r.id)
    if (r.photo && !kept.has(r.photo)) r = { ...r, photo: undefined }
    if (!fr) return r
    const price = Number(fr.price)
    const mrp = n(fr.mrp)
    return { ...r, name: t(fr.name), price, mrp: mrp && mrp > price ? mrp : price, count: Number(fr.count), maxGuests: Number(fr.maxGuests) }
  })

  // Owner's InnDesk listing, so the owner sees the same details and a later save from InnDesk keeps them.
  let l: Json | null = null
  if (listing) {
    l = structuredClone(listing.data)
    l.basics = { ...(l.basics ?? {}), name, propertyType: t(f.propertyType) || l.basics?.propertyType, stars: n(f.stars) ?? 0, description: t(f.description), email: t(f.email), phone: f.phone.replace(/\D/g, '').slice(-10) }
    l.location = { ...(l.location ?? {}), address: t(f.address), area: t(f.area), city: t(f.city), state: t(f.state), pincode: t(f.pincode), lat: n(f.lat), lng: n(f.lng) }
    l.policies = { ...(l.policies ?? {}), checkIn: t(f.checkIn), checkOut: t(f.checkOut), payAtHotel: f.payAtHotel, coupleFriendly: f.coupleFriendly }
    l.legal = { ...(l.legal ?? {}), legalName: t(f.legalName), gstin: t(f.gstin).toUpperCase(), pan: t(f.pan).toUpperCase() }
    l.rooms = (l.rooms ?? []).map((r: Json) => {
      const fr = f.rooms.find((x) => x.key === r.id)
      return fr ? { ...r, name: t(fr.name), price: Number(fr.price), mrp: n(fr.mrp), count: Number(fr.count), maxGuests: Number(fr.maxGuests) } : r
    })
    const old = new Map<string, Json>((l.photos ?? []).map((p: Json) => [s(p.id), p]))
    l.photos = f.photos.map((p) => old.get(p.id) ?? { id: p.id, url: p.url, tag: p.tag || 'Other' })
    l.updatedAt = new Date().toISOString()
  }

  const what = changes(before, f)
  const { error } = await supabase.rpc('admin_edit_hotel', {
    p_slug: hotel.slug, p_name: name, p_city: city, p_hotel: h,
    p_listing_id: listing?.id ?? null, p_listing: l, p_note: what.length ? `Changed ${what.join(', ')}` : 'Saved with no changes',
  })
  if (error) {
    if (/admin_edit_hotel/.test(error.message) && /(find|exist)/i.test(error.message)) throw new Error('The edit step is not switched on in the database yet. Run the SQL file in Supabase first.')
    throw new Error(error.message)
  }
}

/** Shrinks a photo to at most 1600 px on the long side (JPEG) and uploads it. Returns the photo for the form. */
export async function uploadPhoto(file: File, slug: string): Promise<PhotoForm> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error(`${file.name}: use a JPG, PNG or WebP photo.`)
  if (file.size > 15 * 1024 * 1024) throw new Error(`${file.name} is bigger than 15 MB.`)
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * k)
  c.height = Math.round(bmp.height * k)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  bmp.close()
  const blob: Blob = await new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('Could not read the photo.'))), 'image/jpeg', 0.85))
  const { data: u } = await supabase.auth.getUser()
  if (!u.user) throw new Error('Please sign in again.')
  const id = Math.random().toString(36).slice(2, 10)
  // Storage lets each signed-in user write only inside a folder named with their own user id.
  const path = `${u.user.id}/admin-${slug}/${id}.jpg`
  const { error } = await supabase.storage.from('hotel-photos').upload(path, blob, { contentType: 'image/jpeg', upsert: false })
  if (error) throw new Error(`${file.name}: ${error.message}`)
  return { id, url: supabase.storage.from('hotel-photos').getPublicUrl(path).data.publicUrl, tag: 'Other' }
}
