import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const configured = !!url && !!anonKey

/** Same Supabase project as the main site, InnDesk and TripDesk. Admin rights come from the admin_users table. */
export const supabase = createClient(url || 'https://missing.supabase.co', anonKey || 'missing', {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'trpotels-admin' },
})

export const mainSiteUrl = ((import.meta.env.VITE_MAIN_SITE_URL as string | undefined) || 'https://trpotels.com').replace(/\/$/, '')
