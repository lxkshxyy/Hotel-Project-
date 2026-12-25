import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Mark } from './ui'

/** Six separate digit boxes; paste fills them all. */
export function CodeBoxes({ value, onChange, length = 6 }: { value: string; onChange: (v: string) => void; length?: number }) {
  const refs = useRef<(HTMLInputElement | null)[]>([])
  useEffect(() => {
    refs.current[0]?.focus()
  }, [])
  const set = (i: number, d: string) => {
    const chars = value.padEnd(length, ' ').split('')
    chars[i] = d || ' '
    onChange(chars.join('').replace(/\s+$/, ''))
  }
  return (
    <div className="flex min-w-0 gap-2" role="group" aria-label={`${length}-digit code`}>
      {Array.from({ length }, (_, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el
          }}
          aria-label={`Digit ${i + 1}`}
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          maxLength={1}
          value={value[i]?.trim() ?? ''}
          onChange={(e) => {
            const d = e.target.value.replace(/\D/g, '').slice(-1)
            set(i, d)
            if (d) refs.current[i + 1]?.focus()
          }}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !value[i]?.trim()) refs.current[i - 1]?.focus()
            if (e.key === 'ArrowLeft') refs.current[i - 1]?.focus()
            if (e.key === 'ArrowRight') refs.current[i + 1]?.focus()
          }}
          onPaste={(e) => {
            const p = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length)
            if (!p) return
            e.preventDefault()
            onChange(p)
            refs.current[Math.min(p.length, length - 1)]?.focus()
          }}
          className="h-12 w-11 min-w-0 rounded-lg border border-line-strong bg-white text-center text-xl font-bold outline-none focus:border-pine-700 focus:shadow-[0_0_0_3px_var(--color-pine-100)] sm:w-12"
        />
      ))}
    </div>
  )
}

export function useCountdown(start: number) {
  const [left, setLeft] = useState(start)
  useEffect(() => {
    if (left <= 0) return
    const t = setTimeout(() => setLeft((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [left])
  return { left, restart: () => setLeft(start) }
}

/** White pop-up over a dimmed page, with the InnDesk mark in the corner. */
export function Popup({ open, onClose, title, intro, children, label, mark = true }: { open: boolean; onClose: () => void; title: string; intro?: ReactNode; children: ReactNode; label?: string; mark?: boolean }) {
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && close.current()
    document.addEventListener('keydown', esc)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', esc)
      document.body.style.overflow = prev
    }
  }, [open])
  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-[100] flex items-end justify-center bg-pine-950/60 sm:items-center sm:p-4">
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={label ?? title}
            initial={{ y: 28, opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 28, opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[94dvh] w-full max-w-[440px] overflow-y-auto rounded-t-2xl bg-white p-6 shadow-lift sm:rounded-2xl sm:p-7"
          >
            <button type="button" aria-label="Close" onClick={onClose} className="absolute top-3 right-3 flex h-10 w-10 items-center justify-center rounded-full text-ink-500 hover:bg-paper hover:text-ink-900">
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-3 pr-10">
              {mark && <Mark size={30} />}
              <h2 className="text-[19px] font-bold text-ink-900">{title}</h2>
            </div>
            {intro && <div className="mt-1 text-[14px] text-ink-500">{intro}</div>}
            <div className="mt-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
