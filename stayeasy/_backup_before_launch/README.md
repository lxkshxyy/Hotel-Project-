# StayEasy — hotel booking website & app

A hotel booking site for India's branded budget stays. It works as a normal website on any
device and installs as an app on Android, iPhone and desktop (PWA).

**Stack:** React 19 · TypeScript · Vite · Tailwind CSS v4 · Framer Motion · React Router ·
Supabase (database + email login) · vite-plugin-pwa

## What's inside

| Page | Route | What it does |
| --- | --- | --- |
| Home | `/` | Search, quick filters, cities, top-rated stays, brands, Club, offers |
| Search results | `/hotels` | Filters (price, brand, locality, rating, amenities), sorting, mobile filter sheet |
| Hotel | `/hotel/:slug` | Gallery, amenities, room picker, live price box, map, ratings |
| Checkout | `/checkout` | Guest details with validation, GST invoice, coupons, Club points |
| Confirmation | `/bookings/:id` | Booking voucher, cancel (free until 24 h before check-in) |
| My bookings | `/bookings` | Upcoming / past / cancelled |
| Sign in | `/login` | Email + 6-digit code, no password |
| Other | `/offers` `/club` `/business` `/partner` `/help` `/policies` `/about` `/account` | Info pages and enquiry forms |

## Run it on your computer

Needs Node.js 20 or newer.

```bash
git clone https://github.com/lxkshxyy/stayeasy.git
cd stayeasy
npm install
npm run dev
```

Open http://localhost:5173. With no Supabase keys it runs in **demo mode**: sample hotels,
any email signs you in with any 6-digit code, and bookings are saved in your browser only.

## Connect the real database (Supabase)

1. Create a free project at https://supabase.com.
2. In **SQL Editor**, run `supabase/schema.sql`, then `supabase/seed.sql`.
3. In **Authentication → Email Templates → Magic Link**, add the code to the email so guests
   can type it in, for example: `Your StayEasy code is {{ .Token }}`.
4. In **Authentication → URL Configuration**, set the Site URL to your live domain and add
   `http://localhost:5173` to the redirect URLs.
5. Copy `.env.example` to `.env.local` and paste your **Project URL** and **anon public key**
   (Project Settings → API).
6. Restart `npm run dev`.

Supabase's built-in email sender is rate-limited and meant for testing. Before launch, add
your own SMTP provider under **Authentication → SMTP Settings**.

### What the database enforces

- Anyone can read published hotels; only signed-in guests can book.
- Guests only see and cancel their own bookings (row-level security).
- Club points are earned (1 per ₹100) and spent by database triggers, so they can't be
  edited from the browser.
- Business and partner enquiries can be submitted by anyone but only read from the dashboard.

## Deploy to Vercel

1. Push this repo to GitHub (already done if you're reading this there).
2. On https://vercel.com/new, import the repo. Vercel detects Vite automatically.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Environment Variables**.
4. Deploy. `vercel.json` already handles page routing and caching.

## Install as an app

- **Android / Chrome / Edge:** the site shows an "Install app" banner, or use the browser
  menu → Install app.
- **iPhone / iPad:** Safari → Share → Add to Home Screen.

It opens full screen with its own icon, and pages you've visited work offline.

## Before going live — replace the placeholders

- `src/config/site.ts` — support phone, email, WhatsApp, discounts, check-in times.
- `src/data/hotels.ts` — **all hotels, prices, ratings and review counts are sample data.**
  Edit them, then run `npm run seed:sql` and re-run `supabase/seed.sql`.
- Hotel photos — add image URLs to a hotel's `photos` array. Until then, illustrated
  placeholders are shown.
- `/about` and `/policies` page copy (have a lawyer review terms and privacy).
- GST: `gstRate()` in `src/config/site.ts` uses 5% up to ₹7,500/night and 18% above. Confirm
  with the client's accountant.

## Not built yet

- **Online payment ("Pay now").** Shown as "Coming soon". Adding Razorpay needs a Supabase
  Edge Function that creates the order and verifies the payment server-side; prices should
  then be recalculated on the server too.
- SMS/WhatsApp booking messages and phone-number OTP (needs an SMS provider).
- Hotel-owner dashboard and real guest reviews.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the local dev server |
| `npm run build` | Typecheck and build to `dist/` |
| `npm run preview` | Serve the built site locally |
| `npm run seed:sql` | Regenerate `supabase/seed.sql` from `src/data/hotels.ts` |
| `npm run icons` | Regenerate the app icons from `public/favicon.svg` |
