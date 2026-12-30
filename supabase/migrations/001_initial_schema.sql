-- SAFAR Travel Agency — Supabase (PostgreSQL) Migration 001
-- Creates tours, bookings, and contact_inquiries with foreign keys,
-- duplicate-submission protection, and strict Row Level Security (RLS).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. TOURS TABLE
CREATE TABLE IF NOT EXISTS public.tours (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  tour_name TEXT NOT NULL,
  destination TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price_uzs BIGINT NOT NULL CHECK (price_uzs >= 0),
  duration TEXT NOT NULL,
  images JSONB NOT NULL DEFAULT '[]'::jsonb,
  availability BOOLEAN NOT NULL DEFAULT true,
  category TEXT NOT NULL DEFAULT '',
  is_featured BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. BOOKINGS TABLE
CREATE TABLE IF NOT EXISTS public.bookings (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  tour_id BIGINT REFERENCES public.tours(id) ON DELETE SET NULL,
  selected_tour_slug TEXT NOT NULL DEFAULT '',
  selected_tour_name TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL,
  travelers_count TEXT NOT NULL DEFAULT '2',
  travel_date TEXT NOT NULL DEFAULT '',
  additional_message TEXT NOT NULL DEFAULT '',
  booking_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (booking_status IN ('pending', 'confirmed', 'cancelled', 'completed')),
  preferred_language TEXT NOT NULL DEFAULT 'uz',
  dedupe_hash TEXT NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. CONTACT INQUIRIES TABLE
CREATE TABLE IF NOT EXISTS public.contact_inquiries (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL,
  destination TEXT NOT NULL DEFAULT '',
  travel_date TEXT NOT NULL DEFAULT '',
  travelers_count TEXT NOT NULL DEFAULT '',
  budget_tier TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  source_page TEXT NOT NULL DEFAULT 'contact',
  preferred_language TEXT NOT NULL DEFAULT 'uz',
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'reviewed', 'replied', 'archived')),
  dedupe_hash TEXT NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_tours_availability ON public.tours (availability);
CREATE INDEX IF NOT EXISTS idx_tours_category ON public.tours (category);
CREATE INDEX IF NOT EXISTS idx_bookings_tour_id ON public.bookings (tour_id);
CREATE INDEX IF NOT EXISTS idx_bookings_dedupe_hash ON public.bookings (dedupe_hash);
CREATE INDEX IF NOT EXISTS idx_bookings_submitted_at ON public.bookings (submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_inquiries_status ON public.contact_inquiries (status);
CREATE INDEX IF NOT EXISTS idx_inquiries_dedupe_hash ON public.contact_inquiries (dedupe_hash);
CREATE INDEX IF NOT EXISTS idx_inquiries_submitted_at ON public.contact_inquiries (submitted_at DESC);

-- ROW LEVEL SECURITY (RLS)
ALTER TABLE public.tours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_inquiries ENABLE ROW LEVEL SECURITY;

-- Public read-only access ONLY to available tours; zero public access to bookings or inquiries.
DROP POLICY IF EXISTS "Public read available tours" ON public.tours;
CREATE POLICY "Public read available tours"
  ON public.tours
  FOR SELECT
  TO anon, authenticated
  USING (availability = true);

-- SEED INITIAL 6 TOURS
INSERT INTO public.tours (slug, tour_name, destination, description, price_uzs, duration, images, availability, category, is_featured)
VALUES
  (
    'ipak-yoli',
    'Ipak yoʻlining imperator odisseyasi',
    'Oʻzbekiston (Toshkent • Samarqand • Buxoro • Xiva)',
    'Afrosiyob VIP kupesi, XVII asr Buxoro madrasasida shaxsiy kechki ovqat va sanʼatshunos hamrohligida UNESCO obyektlariga kirish.',
    7800000,
    '8 kun / 7 tun',
    '["./assets/img/tours/tour-first.png"]'::jsonb,
    true,
    'heritage luxury',
    true
  ),
  (
    'turkiya',
    'Bosfor va Peri minoralari',
    'Turkiya (Istanbul va Kappadokiya)',
    'Kalderaga qaragan Museum gʻor-suiti, Bosforda shaxsiy yaxta kruizi va Gʻreme vodiysi ustida havo shari parvozi.',
    9600000,
    '7 kun / 6 tun',
    '["./assets/img/tours/tour-second.png", "./assets/img/home-page/tours-first.png"]'::jsonb,
    true,
    'city luxury',
    true
  ),
  (
    'dubay',
    'Arabiston kechalari va sahro sarobi',
    'BAA (Dubay va Liva sahrosi)',
    'Burj Khalifa 148-qavat VIP Sky Lounge, Liva sahrosida shaxsiy glemping villa va Dubay Marinada dau yaxtasida kechki ovqat.',
    14200000,
    '6 kun / 5 tun',
    '["./assets/img/tours/tour-third.png", "./assets/img/home-page/tours-second.png"]'::jsonb,
    true,
    'adventure wellness luxury',
    true
  ),
  (
    'misr',
    'Firʼavnlar va muqaddas Nil',
    'Misr (Qohira • Luksor • Asvan • Giza)',
    '4 tunlik 5 yulduzli Nil kruizi suiti, Tutanxamon maqbarasiga shaxsiy kirish va yetakchi misrshunos hamrohligi.',
    12800000,
    '9 kun / 8 tun',
    '["./assets/img/tours/tour-fourth.png", "./assets/img/home-page/tours-third.png"]'::jsonb,
    true,
    'heritage adventure',
    true
  ),
  (
    'maldiv',
    'Moviy jannat dargohi',
    'Maldiv orollari (Male atolli)',
    'Hovuzli suv usti villa, Male aeroportidan panoramali gidrosamolyot transferi va dengiz biologi bilan snorkeling.',
    23500000,
    '5 kun / 4 tun',
    '["./assets/img/tours/tour-fifth.png", "./assets/img/home-page/tours-fourth.png"]'::jsonb,
    true,
    'beach luxury wellness',
    true
  ),
  (
    'gruziya',
    'Tbilisi va Qozbegi togʻ oromgohi',
    'Gruziya (Tbilisi • Kaxetiya • Qozbegi)',
    'Rooms Hotel Kazbegi panoramali xona, Chateau Mukhrani degustatsiyasi va Gergeti togʻ dovoniga shaxsiy 4x4 ekspeditsiya.',
    7800000,
    '5 kun / 4 tun',
    '["./assets/img/tours/tour-sixth.png"]'::jsonb,
    true,
    'nature wellness',
    false
  )
ON CONFLICT (slug) DO NOTHING;

