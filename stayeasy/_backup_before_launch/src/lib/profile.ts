import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { displayName } from './names'

/*
 * Traveller profile, preferences and co-travellers. Kept in this browser per account until a
 * `profiles` table is used for these fields. Only the last 4 digits of an ID are stored.
 */

export interface CoTraveller {
  id: string
  first: string
  last: string
  gender: string
  ageGroup: 'Adult' | 'Child'
  relation: string
  email: string
  phone: string
}

export interface Profile {
  first: string
  last: string
  gender: string
  dob: string
  nationality: string
  marital: string
  city: string
  bookerType: string
  phone: string
  phoneVerified: boolean
  idType: string
  idLast4: string
  photo: string
  prefs: {
    bed: string
    floor: string
    smoking: string
    meal: string
    requests: string[]
    channels: string[]
  }
  coTravellers: CoTraveller[]
}

export const blankProfile: Profile = {
  first: '',
  last: '',
  gender: '',
  dob: '',
  nationality: 'Indian',
  marital: '',
  city: '',
  bookerType: '',
  phone: '',
  phoneVerified: false,
  idType: '',
  idLast4: '',
  photo: '',
  prefs: { bed: 'No preference', floor: 'No preference', smoking: 'Non-smoking', meal: 'No preference', requests: [], channels: ['Email'] },
  coTravellers: [],
}

const key = (id: string) => `stayeasy.profile.${id}`
const EVT = 'stayeasy-profile'

export function readProfile(id: string): Profile {
  try {
    const p = JSON.parse(localStorage.getItem(key(id)) || '{}')
    return { ...blankProfile, ...p, prefs: { ...blankProfile.prefs, ...(p.prefs ?? {}) } }
  } catch {
    return blankProfile
  }
}

/** The signed-in user's profile, kept in sync across the app. */
export function useProfile() {
  const { user } = useAuth()
  const [profile, setProfile] = useState<Profile>(() => (user ? readProfile(user.id) : blankProfile))
  useEffect(() => {
    if (!user) return
    setProfile(readProfile(user.id))
    const on = () => setProfile(readProfile(user.id))
    window.addEventListener(EVT, on)
    return () => window.removeEventListener(EVT, on)
  }, [user])
  const save = useCallback(
    (p: Profile) => {
      if (!user) return
      try {
        localStorage.setItem(key(user.id), JSON.stringify(p))
      } catch {
        /* ignore */
      }
      setProfile(p)
      window.dispatchEvent(new Event(EVT))
    },
    [user],
  )
  const name = user ? `${profile.first} ${profile.last}`.trim() || displayName(user.email, user.name) : ''
  return { profile, save, name }
}
