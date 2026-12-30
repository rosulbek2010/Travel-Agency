# SAFAR Travel Agency — Database & Netlify Deployment Guide

## 1. Supabase (PostgreSQL) Database Setup
1. Create a free project in [Supabase](https://supabase.com).
2. Open **SQL Editor → New Query** and run the full contents of:
   `supabase/migrations/001_initial_schema.sql`
   This creates:
   - `public.tours` (seeded with the 6 initial SAFAR tours)
   - `public.bookings` (linked to `tours(id)` with `ON DELETE SET NULL`)
   - `public.contact_inquiries`
   - Indexes, check constraints, and Row Level Security (RLS) policies ensuring `bookings` and `contact_inquiries` are never exposed publicly.
3. In **Project Settings → API**, copy:
   - `Project URL` → `SUPABASE_URL`
   - `service_role` secret key → `SUPABASE_SERVICE_ROLE_KEY` (server-side only; never put in frontend JS).

## 2. Email Notifications Setup (Resend)
1. Create an account at [Resend](https://resend.com) and generate an API key (`RESEND_API_KEY`).
2. Set `CONTACT_RECIPIENT_EMAIL=rosulbekcode2010@gmail.com`.
3. Optionally verify your custom sending domain and set `RESEND_FROM_EMAIL`.

## 3. Netlify Environment Variables
In **Netlify Dashboard → Site configuration → Environment variables**, configure:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `ALLOWED_ORIGIN` (e.g. `https://your-site.netlify.app`)
- `CONTACT_RECIPIENT_EMAIL=rosulbekcode2010@gmail.com`
- `RESEND_API_KEY`
- `RESEND_FROM_EMAIL`

`netlify.toml` automatically routes:
- `/api/health` → `/.netlify/functions/health`
- `/api/tours` → `/.netlify/functions/tours`
- `/api/bookings` → `/.netlify/functions/bookings`
- `/api/inquiries` → `/.netlify/functions/inquiries`

## 4. Local Development (Zero Dependencies, Node >= 22)
```bash
cp .env.example .env
node server.js
```
Open `http://127.0.0.1:3000`. Local SQLite (`data/safar.db`) initializes automatically.

