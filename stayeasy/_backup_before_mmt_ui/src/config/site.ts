/**
 * Business details shown across the site.
 * Replace the bracketed values with the client's real details before launch.
 */
export const site = {
  name: 'StayEasy',
  tagline: "India's branded budget stays",
  supportPhone: '+91 [SUPPORT NUMBER]',
  supportEmail: 'support@[yourdomain].com',
  whatsapp: '+91 [WHATSAPP NUMBER]',
  /** Flat discount for FIRSTSTAY, in rupees. */
  firstStayDiscount: 200,
  /** Extra discount for members, as a fraction. */
  memberDiscount: 0.05,
  /** Extra discount when paying online now, as a fraction. */
  payNowDiscount: 0.05,
  /** Free cancellation window before check-in, in hours. */
  freeCancelHours: 24,
  checkInTime: '12:00 PM',
  checkOutTime: '11:00 AM',
} as const

/**
 * GST on hotel accommodation in India (after the Sept 2025 rate change):
 * 5% when the room tariff is up to ₹7,500 per night, 18% above that.
 * Confirm with the client's accountant before going live.
 */
export function gstRate(perNightTariff: number) {
  return perNightTariff <= 7500 ? 0.05 : 0.18
}
