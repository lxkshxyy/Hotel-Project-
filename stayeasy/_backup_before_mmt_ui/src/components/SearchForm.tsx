import { AnimatePresence, motion } from 'framer-motion'
import { CalendarDays, MapPin, Search, Users } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { cities, hotels } from '../data/hotels'
import type { SearchParams } from '../data/types'
import { addDays, todayISO } from '../lib/format'
import { guestsLabel, searchToQuery } from '../lib/search'
import { Stepper } from './ui'

interface Props {
  initial: SearchParams
  layout?: 'row' | 'stack'
  onDone?: () => void
}

interface Suggestion {
  label: string
  sub: string
  value: string
}

function useSuggestions(query: string): Suggestion[] {
  return useMemo(() => {
    const q = query.trim().toLowerCase()
    const all: Suggestion[] = [
      ...cities.map((c) => ({ label: c.name, sub: 'City', value: c.name })),
      ...Array.from(new Set(hotels.map((h) => `${h.area}|${h.city}`))).map((k) => {
        const [area, city] = k.split('|')
        return { label: area, sub: `Area in ${city}`, value: area }
      }),
      ...hotels.map((h) => ({ label: h.name, sub: `${h.area}, ${h.city}`, value: h.name })),
    ]
    if (!q) return all.slice(0, 8)
    return all.filter((s) => s.label.toLowerCase().includes(q) || s.sub.toLowerCase().includes(q)).slice(0, 8)
  }, [query])
}

export default function SearchForm({ initial, layout = 'row', onDone }: Props) {
  const navigate = useNavigate()
  const [s, setS] = useState<SearchParams>(initial)
  const [openCity, setOpenCity] = useState(false)
  const [active, setActive] = useState(-1)
  const [openGuests, setOpenGuests] = useState(false)
  const [error, setError] = useState('')
  const listId = useId()
  const guestsRef = useRef<HTMLDivElement>(null)
  const suggestions = useSuggestions(s.city)
  const today = todayISO()

  useEffect(() => {
    if (!openGuests) return
    const close = (e: MouseEvent) => {
      if (guestsRef.current && !guestsRef.current.contains(e.target as Node)) setOpenGuests(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [openGuests])

  const pick = (v: string) => {
    setS((p) => ({ ...p, city: v }))
    setOpenCity(false)
    setActive(-1)
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (s.checkOut <= s.checkIn) {
      setError('Check-out must be after check-in.')
      return
    }
    setError('')
    navigate(`/hotels?${searchToQuery(s)}`)
    onDone?.()
  }

  const row = layout === 'row'
  const box = 'flex items-center gap-3 rounded-xl border border-line-strong bg-white px-4 focus-within:border-navy-800'

  return (
    <form onSubmit={submit} className={row ? 'grid gap-3 lg:grid-cols-[1.15fr_1.15fr_1fr_1fr]' : 'flex flex-col gap-3'}>
      {/* Where */}
      <div className="relative">
        <label htmlFor={`${listId}-city`} className="mb-1.5 block text-[13px] font-semibold text-ink-700">
          Where to?
        </label>
        <div className={`${box} h-14`}>
          <MapPin className="h-5 w-5 shrink-0 text-navy-800" aria-hidden="true" />
          <input
            id={`${listId}-city`}
            role="combobox"
            aria-expanded={openCity}
            aria-controls={`${listId}-list`}
            aria-autocomplete="list"
            autoComplete="off"
            className="h-full w-full bg-transparent text-base outline-none placeholder:text-ink-400"
            placeholder="City, area or hotel"
            value={s.city}
            onChange={(e) => {
              setS({ ...s, city: e.target.value })
              setOpenCity(true)
              setActive(-1)
            }}
            onFocus={() => setOpenCity(true)}
            onBlur={() => setTimeout(() => setOpenCity(false), 120)}
            onKeyDown={(e) => {
              if (!openCity) return
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                setActive((a) => Math.min(a + 1, suggestions.length - 1))
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setActive((a) => Math.max(a - 1, 0))
              } else if (e.key === 'Enter' && active >= 0) {
                e.preventDefault()
                pick(suggestions[active].value)
              } else if (e.key === 'Escape') setOpenCity(false)
            }}
          />
        </div>
        <AnimatePresence>
          {openCity && suggestions.length > 0 && (
            <motion.ul
              id={`${listId}-list`}
              role="listbox"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="absolute top-full right-0 left-0 z-30 mt-2 max-h-80 overflow-auto rounded-xl border border-line bg-white p-1.5 shadow-float"
            >
              {suggestions.map((sg, i) => (
                <li
                  key={sg.label + sg.sub}
                  role="option"
                  aria-selected={i === active}
                  onMouseDown={(e) => {
                    e.preventDefault()
                    pick(sg.value)
                  }}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 ${i === active ? 'bg-navy-50' : 'hover:bg-mist'}`}
                >
                  <MapPin className="h-4 w-4 text-ink-400" aria-hidden="true" />
                  <span>
                    <span className="block font-semibold">{sg.label}</span>
                    <span className="block text-xs text-ink-500">{sg.sub}</span>
                  </span>
                </li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </div>

      {/* Dates */}
      <fieldset className="min-w-0">
        <legend className="mb-1.5 text-[13px] font-semibold text-ink-700">Check-in – Check-out</legend>
        <div className={`${box} h-14 gap-2 pr-2`}>
          <CalendarDays className="h-5 w-5 shrink-0 text-navy-800" aria-hidden="true" />
          <label className="sr-only" htmlFor={`${listId}-in`}>
            Check-in date
          </label>
          <input
            id={`${listId}-in`}
            type="date"
            min={today}
            value={s.checkIn}
            onChange={(e) => {
              const v = e.target.value
              if (!v) return
              setS((p) => ({ ...p, checkIn: v, checkOut: p.checkOut <= v ? addDays(v, 1) : p.checkOut }))
            }}
            className="w-full min-w-0 bg-transparent text-[15px] outline-none"
          />
          <span className="text-ink-400" aria-hidden="true">
            –
          </span>
          <label className="sr-only" htmlFor={`${listId}-out`}>
            Check-out date
          </label>
          <input
            id={`${listId}-out`}
            type="date"
            min={addDays(s.checkIn, 1)}
            value={s.checkOut}
            onChange={(e) => e.target.value && setS({ ...s, checkOut: e.target.value })}
            className="w-full min-w-0 bg-transparent text-[15px] outline-none"
          />
        </div>
      </fieldset>

      {/* Guests */}
      <div className="relative" ref={guestsRef}>
        <span className="mb-1.5 block text-[13px] font-semibold text-ink-700" id={`${listId}-g`}>
          Rooms &amp; guests
        </span>
        <button
          type="button"
          aria-labelledby={`${listId}-g`}
          aria-expanded={openGuests}
          onClick={() => setOpenGuests((o) => !o)}
          className={`${box} h-14 w-full text-left`}
        >
          <Users className="h-5 w-5 shrink-0 text-navy-800" aria-hidden="true" />
          <span className="text-base">{guestsLabel(s)}</span>
        </button>
        <AnimatePresence>
          {openGuests && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="absolute top-full right-0 z-30 mt-2 w-full min-w-[290px] rounded-xl border border-line bg-white p-4 shadow-float"
            >
              <Stepper label="Rooms" value={s.rooms} min={1} max={8} onChange={(n) => setS({ ...s, rooms: n, adults: Math.max(s.adults, n) })} />
              <Stepper label="Adults" hint="13 years and above" value={s.adults} min={s.rooms} max={s.rooms * 3} onChange={(n) => setS({ ...s, adults: n })} />
              <Stepper label="Children" hint="0–12 years" value={s.children} min={0} max={s.rooms * 2} onChange={(n) => setS({ ...s, children: n })} />
              <button type="button" className="btn-navy mt-2 w-full" onClick={() => setOpenGuests(false)}>
                Done
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="flex flex-col justify-end">
        <button type="submit" className="btn-primary h-14 w-full text-[17px]">
          <Search className="h-5 w-5" aria-hidden="true" />
          Search hotels
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm font-semibold text-ember-600 lg:col-span-4">
          {error}
        </p>
      )}
    </form>
  )
}
