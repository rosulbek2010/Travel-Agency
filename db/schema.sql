-- SAFAR Travel Agency — SQLite Database Schema
-- Supports tour catalog management & consultation/contact inquiry tracking.

PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS tours (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  title_uz TEXT NOT NULL,
  country_uz TEXT NOT NULL,
  duration_uz TEXT NOT NULL,
  price_uzs INTEGER NOT NULL CHECK (price_uzs >= 0),
  is_featured INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS inquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reference TEXT NOT NULL UNIQUE,
  source_page TEXT NOT NULL DEFAULT 'home',
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT DEFAULT '',
  destination TEXT DEFAULT '',
  departure_date TEXT DEFAULT '',
  travelers_count TEXT DEFAULT '',
  budget_tier TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  preferred_language TEXT NOT NULL DEFAULT 'uz',
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'quoted', 'archived')),
  ip_hash TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_tours_category ON tours(category);
CREATE INDEX IF NOT EXISTS idx_inquiries_status ON inquiries(status);
CREATE INDEX IF NOT EXISTS idx_inquiries_created_at ON inquiries(created_at DESC);

