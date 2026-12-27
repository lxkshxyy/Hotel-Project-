import { supabase } from './supabase'

/*
 * InnDesk has no open sign-up or password. The TRPOTELS admin gives an email access (admin panel → Team access)
 * and sends that person a link; opening it, or typing the same email here, emails them a 6-digit code to get in.
 * Anyone else can only ask for access. The database keeps the list (admin/supabase/invite-access.sql).
 * Without Supabase keys (local demo) every email has access.
 */
export type AccessStatus = 'approved' | 'waiting' | 'blocked'

const norm = (e: string) => e.trim().toLowerCase()

export const friendly = (m: string) =>
  /token has expired|invalid/i.test(m)
    ? 'That code is wrong or has expired. Check the latest email or ask for a new code.'
    : /security purposes|rate limit/i.test(m)
      ? 'A code was sent a moment ago. Check your email, or wait a minute and try again.'
      : /fetch|network/i.test(m)
        ? 'Could not reach TRPOTELS. Check your internet and try again.'
        : m

/** Whose link this is, or null when it is wrong or was switched off. */
export async function openLink(token: string): Promise<{ email: string; name: string } | null> {
  if (!supabase) return null
  const { data, error } = await supabase.rpc('access_link', { p_token: token })
  if (error) throw new Error(friendly(error.message))
  const row = (data as { email: string; full_name: string | null }[] | null)?.[0]
  return row ? { email: row.email, name: row.full_name ?? '' } : null
}

/** Sends the admin a request, unless this email is already on the list. */
export async function askAccess(email: string, name: string): Promise<AccessStatus> {
  if (!supabase) return 'approved'
  const { data, error } = await supabase.rpc('ask_access', { p_email: norm(email), p_name: name.trim() })
  if (error) throw new Error(friendly(error.message))
  return data as AccessStatus
}

export async function sendCode(email: string, name: string) {
  if (!supabase) return
  const { error } = await supabase.auth.signInWithOtp({ email: norm(email), options: { shouldCreateUser: true, data: name.trim() ? { full_name: name.trim() } : undefined } })
  if (error) throw new Error(friendly(error.message))
}
