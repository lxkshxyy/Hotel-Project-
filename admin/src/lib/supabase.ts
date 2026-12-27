import { createClient } from '@supabase/supabase-js'
import { demoFetch, demoStorage } from './demo'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const demo = import.meta.env.VITE_DEMO === '1'
export const configured = demo || (!!url && !!anonKey)

/** Same Supabase project as the main site, InnDesk and TripDesk. Admin rights come from the admin_users table. */
export const supabase = demo
  ? createClient('https://demo.supabase.co', 'demo', { global: { fetch: demoFetch }, auth: { persistSession: true, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'trpotels-admin', storage: demoStorage } })
  : createClient(url || 'https://missing.supabase.co', anonKey || 'missing', {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'trpotels-admin' },
  })

export const mainSiteUrl = ((import.meta.env.VITE_MAIN_SITE_URL as string | undefined) || 'https://trpotels.com').replace(/\/$/, '')
