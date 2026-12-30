-- SAFAR Travel Agency — Local SQLite Database Schema (mirrors Supabase PostgreSQL)

PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS tours (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  tour_name TEXT NOT NULL,
  destination TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price_uzs INTEGER NOT NULL CHECK (price_uzs >= 0),
  duration TEXT NOT NULL,
  images TEXT NOT NULL DEFAULT '[]',
  availability INTEGER NOT NULL DEFAULT 1,
  category TEXT NOT NULL DEFAULT '',
  is_featured INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reference TEXT NOT NULL UNIQUE,
  tour_id INTEGER REFERENCES tours(id) ON DELETE SET NULL,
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
  submitted_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS contact_inquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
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
  submitted_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_tours_availability ON tours(availability);
CREATE INDEX IF NOT EXISTS idx_tours_category ON tours(category);
CREATE INDEX IF NOT EXISTS idx_bookings_tour_id ON bookings(tour_id);
CREATE INDEX IF NOT EXISTS idx_bookings_dedupe_hash ON bookings(dedupe_hash);
CREATE INDEX IF NOT EXISTS idx_bookings_submitted_at ON bookings(submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_inquiries_status ON contact_inquiries(status);
CREATE INDEX IF NOT EXISTS idx_inquiries_dedupe_hash ON contact_inquiries(dedupe_hash);
CREATE INDEX IF NOT EXISTS idx_inquiries_submitted_at ON contact_inquiries(submitted_at DESC);
