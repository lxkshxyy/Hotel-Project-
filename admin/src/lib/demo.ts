/*
 * Demo mode (VITE_DEMO=1, `npm run demo`): one offline HTML file for checking the design.
 * Supabase calls are answered from a copy of the data put in the page (window.__DEMO__),
 * and nothing is sent anywhere. Never part of the live build.
 */
type Json = Record<string, unknown>
const data = (globalThis as unknown as { __DEMO__?: Record<string, Json[]> }).__DEMO__ ?? {}
const now = Math.floor(Date.now() / 1000)
const b64 = (x: unknown) => btoa(JSON.stringify(x)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
const user = { id: 'demo-admin', aud: 'authenticated', role: 'authenticated', email: 'demo@example.com' }
const session = {
  access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: user.id, exp: now + 864e3, role: 'authenticated' })}.demo`,
  refresh_token: 'demo', token_type: 'bearer', expires_in: 864e3, expires_at: now + 864e3, user,
}
const mem = new Map<string, string>([['trpotels-admin', JSON.stringify(session)]])
export const demoStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => { mem.set(k, v) },
  removeItem: (k: string) => { mem.delete(k) },
}
const json = (body: unknown, status = 200) => new Response(body == null ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

/* The demo file shows this panel and InnDesk side by side; the page around them passes the access list between the two. */
const share = () => globalThis.parent?.postMessage({ demoPeople: data.admin_team ?? [] }, '*')
let linked = false
function link() {
  linked = true
  if (globalThis.parent !== globalThis.window) setTimeout(share)
  globalThis.addEventListener('message', (e: MessageEvent) => {
    if (e.source !== globalThis.parent || !Array.isArray(e.data?.demoPeople)) return
    data.admin_team = e.data.demoPeople
    document.querySelector<HTMLButtonElement>('[aria-label="Refresh data"]')?.click()
  })
}

export async function demoFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  if (!linked) link()
  const u = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url)
  const p = u.pathname
  if (p.startsWith('/auth/')) return json(p.endsWith('/user') ? user : session)
  if (p.endsWith('/rpc/is_admin')) return json(true)
  if (p.includes('/rpc/')) {
    // Saves in the demo change only this open page, so a check after saving shows the new details.
    const body = JSON.parse(String(init?.body ?? '{}'))
    if (p.endsWith('/admin_edit_hotel')) {
      const h = (data.hotels ?? []).find((x) => x.slug === body.p_slug)
      if (h) Object.assign(h, { name: body.p_name, city: body.p_city, data: body.p_hotel, updated_at: new Date().toISOString() })
      const l = (data.partner_listings ?? []).find((x) => x.id === body.p_listing_id)
      if (l && body.p_listing) l.data = body.p_listing
    }
    if (p.endsWith('/admin_delete_hotel')) {
      const h = (data.hotels ?? []).find((x) => x.slug === body.p_slug)
      for (const t of ['hotels', 'partner_listings']) data[t] = (data[t] ?? []).filter((x) => x.slug !== body.p_slug)
      data.admin_actions = [{ id: Date.now(), action: 'deleted', hotel_slug: body.p_slug, note: [h?.name, h?.city].filter(Boolean).join(' · '), created_at: new Date().toISOString() }, ...(data.admin_actions ?? [])]
    }
    if (p.endsWith('/admin_review_hotel')) {
      const h = (data.hotels ?? []).find((x) => x.slug === body.p_slug)
      if (h) Object.assign(h, { approval: body.p_decision, approval_note: body.p_note ?? null, reviewed_at: new Date().toISOString(), reviewed_by: 'admin' })
    }
    const people = data.admin_team ?? (data.admin_team = [])
    if (p.endsWith('/admin_team')) return json(structuredClone(people))
    if (p.endsWith('/admin_give_access') || p.endsWith('/admin_remove_access')) {
      const give = p.endsWith('/admin_give_access')
      const email = String(body.p_email).trim().toLowerCase()
      const at = new Date().toISOString()
      let t = people.find((x) => x.email === email)
      if (!t) people.unshift(t = { id: null, email, full_name: null, requested_at: at, last_sign_in_at: null })
      const token = give ? t.token || crypto.getRandomValues(new Uint32Array(4)).join('') : null
      Object.assign(t, { status: give ? 'approved' : 'blocked', token, decided_at: at, full_name: body.p_name || t.full_name })
      data.admin_actions = [{ id: Date.now(), action: give ? 'access_given' : 'access_removed', note: [t.full_name, email].filter(Boolean).join(' · '), created_at: at }, ...(data.admin_actions ?? [])]
      share()
      return json(token)
    }
    return new Response(null, { status: 204 })
  }
  if (p.includes('/storage/')) return json({ message: 'Photo upload is switched off in the demo.' }, 400)
  const table = p.split('/').pop() ?? ''
  return json(structuredClone(data[table] ?? []))
}
