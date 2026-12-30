'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const SEED_TOURS = [
  [
    'ipak-yoli',
    'Ipak yoʻlining imperator odisseyasi',
    'Oʻzbekiston (Toshkent • Samarqand • Buxoro • Xiva)',
    'Afrosiyob VIP kupesi, XVII asr Buxoro madrasasida shaxsiy kechki ovqat va sanʼatshunos hamrohligida UNESCO obyektlariga kirish.',
    7800000,
    '8 kun / 7 tun',
    '["./assets/img/tours/tour-first.png"]',
    1,
    'heritage luxury',
    1
  ],
  [
    'turkiya',
    'Bosfor va Peri minoralari',
    'Turkiya (Istanbul va Kappadokiya)',
    'Kalderaga qaragan Museum gʻor-suiti, Bosforda shaxsiy yaxta kruizi va Gʻreme vodiysi ustida havo shari parvozi.',
    9600000,
    '7 kun / 6 tun',
    '["./assets/img/tours/tour-second.png","./assets/img/home-page/tours-first.png"]',
    1,
    'city luxury',
    1
  ],
  [
    'dubay',
    'Arabiston kechalari va sahro sarobi',
    'BAA (Dubay va Liva sahrosi)',
    'Burj Khalifa 148-qavat VIP Sky Lounge, Liva sahrosida shaxsiy glemping villa va Dubay Marinada dau yaxtasida kechki ovqat.',
    14200000,
    '6 kun / 5 tun',
    '["./assets/img/tours/tour-third.png","./assets/img/home-page/tours-second.png"]',
    1,
    'adventure wellness luxury',
    1
  ],
  [
    'misr',
    'Firʼavnlar va muqaddas Nil',
    'Misr (Qohira • Luksor • Asvan • Giza)',
    '4 tunlik 5 yulduzli Nil kruizi suiti, Tutanxamon maqbarasiga shaxsiy kirish va yetakchi misrshunos hamrohligi.',
    12800000,
    '9 kun / 8 tun',
    '["./assets/img/tours/tour-fourth.png","./assets/img/home-page/tours-third.png"]',
    1,
    'heritage adventure',
    1
  ],
  [
    'maldiv',
    'Moviy jannat dargohi',
    'Maldiv orollari (Male atolli)',
    'Hovuzli suv usti villa, Male aeroportidan panoramali gidrosamolyot transferi va dengiz biologi bilan snorkeling.',
    23500000,
    '5 kun / 4 tun',
    '["./assets/img/tours/tour-fifth.png","./assets/img/home-page/tours-fourth.png"]',
    1,
    'beach luxury wellness',
    1
  ],
  [
    'gruziya',
    'Tbilisi va Qozbegi togʻ oromgohi',
    'Gruziya (Tbilisi • Kaxetiya • Qozbegi)',
    'Rooms Hotel Kazbegi panoramali xona, Chateau Mukhrani degustatsiyasi va Gergeti togʻ dovoniga shaxsiy 4x4 ekspeditsiya.',
    7800000,
    '5 kun / 4 tun',
    '["./assets/img/tours/tour-sixth.png"]',
    1,
    'nature wellness',
    0
  ]
];

function createDatabase(dbFilePath) {
  const resolved = path.resolve(dbFilePath);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });

  let db = new DatabaseSync(resolved);

  // Upgrade cleanly if old v1 schema exists (no tour_name column)
  const hasTours = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='tours'").get();
  if (hasTours) {
    const cols = db.prepare('PRAGMA table_info(tours)').all().map((c) => c.name);
    if (!cols.includes('tour_name')) {
      db.close();
      fs.unlinkSync(resolved);
      db = new DatabaseSync(resolved);
    }
  }

  const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  db.exec(schemaSql);

  const countRow = db.prepare('SELECT COUNT(*) AS total FROM tours').get();
  if (countRow.total === 0) {
    const insertTour = db.prepare(
      'INSERT INTO tours (slug, tour_name, destination, description, price_uzs, duration, images, availability, category, is_featured) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    for (const row of SEED_TOURS) {
      insertTour.run(...row);
    }
  }

  return {
    getStats() {
      const tours = db.prepare('SELECT COUNT(*) AS count FROM tours WHERE availability = 1').get();
      const bookings = db.prepare('SELECT COUNT(*) AS count FROM bookings').get();
      const inquiries = db.prepare('SELECT COUNT(*) AS count FROM contact_inquiries').get();
      return {
        toursCount: tours.count,
        bookingsCount: bookings.count,
        inquiriesCount: inquiries.count
      };
    },

    listTours(category, slug) {
      let rows;
      if (slug) {
        rows = db
          .prepare('SELECT id, slug, tour_name, destination, description, price_uzs, duration, images, availability, category, is_featured FROM tours WHERE availability = 1 AND slug = ? ORDER BY id ASC')
          .all(slug);
      } else if (category && category !== 'all') {
        rows = db
          .prepare('SELECT id, slug, tour_name, destination, description, price_uzs, duration, images, availability, category, is_featured FROM tours WHERE availability = 1 AND category LIKE ? ORDER BY id ASC')
          .all('%' + category + '%');
      } else {
        rows = db
          .prepare('SELECT id, slug, tour_name, destination, description, price_uzs, duration, images, availability, category, is_featured FROM tours WHERE availability = 1 ORDER BY id ASC')
          .all();
      }
      return rows.map((r) => ({
        ...r,
        availability: Boolean(r.availability),
        is_featured: Boolean(r.is_featured),
        images: (() => { try { return JSON.parse(r.images); } catch { return []; } })()
      }));
    },

    findTourBySlug(slug) {
      if (!slug) return null;
      return db.prepare('SELECT id, slug, tour_name, price_uzs, duration FROM tours WHERE slug = ? LIMIT 1').get(slug) || null;
    },

    findDuplicateBooking(dedupeHash) {
      return db.prepare('SELECT id, reference FROM bookings WHERE dedupe_hash = ? LIMIT 1').get(dedupeHash) || null;
    },

    insertBooking(data) {
      const tempRef = 'BK-TEMP-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      const res = db
        .prepare(`
          INSERT INTO bookings (
            reference, tour_id, selected_tour_slug, selected_tour_name, customer_name,
            email, phone, travelers_count, travel_date, additional_message, preferred_language, dedupe_hash
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          tempRef,
          data.tourId,
          data.selectedTourSlug,
          data.selectedTourName,
          data.customerName,
          data.email,
          data.phone,
          data.travelersCount,
          data.travelDate,
          data.additionalMessage,
          data.preferredLanguage,
          data.dedupeHash
        );
      const id = Number(res.lastInsertRowid);
      const reference = 'BK-' + String(id).padStart(4, '0');
      db.prepare('UPDATE bookings SET reference = ? WHERE id = ?').run(reference, id);
      return db.prepare('SELECT id, reference, booking_status, submitted_at FROM bookings WHERE id = ?').get(id);
    },

    findDuplicateInquiry(dedupeHash) {
      return db.prepare('SELECT id, reference FROM contact_inquiries WHERE dedupe_hash = ? LIMIT 1').get(dedupeHash) || null;
    },

    insertInquiry(data) {
      const tempRef = 'INQ-TEMP-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      const res = db
        .prepare(`
          INSERT INTO contact_inquiries (
            reference, customer_name, email, phone, destination, travel_date,
            travelers_count, budget_tier, message, source_page, preferred_language, dedupe_hash
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          tempRef,
          data.customerName,
          data.email,
          data.phone,
          data.destination,
          data.travelDate,
          data.travelersCount,
          data.budgetTier,
          data.message,
          data.sourcePage,
          data.preferredLanguage,
          data.dedupeHash
        );
      const id = Number(res.lastInsertRowid);
      const reference = 'INQ-' + String(id).padStart(4, '0');
      db.prepare('UPDATE contact_inquiries SET reference = ? WHERE id = ?').run(reference, id);
      return db.prepare('SELECT id, reference, status, submitted_at FROM contact_inquiries WHERE id = ?').get(id);
    },

    close() {
      db.close();
    }
  };
}

module.exports = { createDatabase };
