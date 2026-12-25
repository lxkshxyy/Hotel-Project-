const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })

/** ₹1,23,456 */
export const rupees = (n: number | null | undefined) => `₹${inr.format(Math.round(n ?? 0))}`

/** ₹18.6L / ₹2.1Cr / ₹45,000 for big numbers in cards. */
export function rupeesShort(n: number) {
  if (n >= 1e7) return `₹${(n / 1e7).toFixed(1)}Cr`
  if (n >= 1e5) return `₹${(n / 1e5).toFixed(1)}L`
  return rupees(n)
}

export function day(iso?: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function ago(iso?: string | null) {
  if (!iso) return '—'
  const d = (Date.now() - new Date(iso).getTime()) / 864e5
  if (d < 1) return 'Today'
  if (d < 2) return 'Yesterday'
  if (d < 30) return `${Math.floor(d)} days ago`
  return day(iso)
}

export const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)
