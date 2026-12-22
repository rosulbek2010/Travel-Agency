'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const SEED_TOURS = [
  ['ipak-yoli', 'heritage luxury', 'Ipak yoʻlining imperator odisseyasi', 'Oʻzbekiston', '8 kun / 7 tun', 9400000, 1],
  ['turkiya', 'city luxury', 'Bosfor va Peri minoralari', 'Turkiya', '7 kun / 6 tun', 9600000, 1],
  ['dubay', 'adventure luxury wellness', 'Arabiston kechalari va sahro sarobi', 'BAA', '6 kun / 5 tun', 14200000, 1],
  ['misr', 'heritage adventure', 'Firʼavnlar va muqaddas Nil', 'Misr', '9 kun / 8 tun', 12800000, 1],
  ['maldiv', 'beach luxury wellness', 'Moviy jannat dargohi', 'Maldiv orollari', '5 kun / 4 tun', 23500000, 1],
  ['gruziya', 'nature wellness', 'Tbilisi va Qozbegi togʻ oromgohi', 'Gruziya', '5 kun / 4 tun', 7800000, 0]
];

function createDatabase(dbFilePath) {
  const resolved = path.resolve(dbFilePath);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });

  const db = new DatabaseSync(resolved);
  const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  db.exec(schemaSql);

  const countRow = db.prepare('SELECT COUNT(*) AS total FROM tours').get();
  if (countRow.total === 0) {
    const insertTour = db.prepare(
      'INSERT INTO tours (slug, category, title_uz, country_uz, duration_uz, price_uzs, is_featured) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    for (const row of SEED_TOURS) {
      insertTour.run(...row);
    }
  }

  return {
    getStats() {
      const tours = db.prepare('SELECT COUNT(*) AS count FROM tours WHERE is_active = 1').get();
      const inquiries = db.prepare('SELECT COUNT(*) AS count FROM inquiries').get();
      return { toursCount: tours.count, inquiriesCount: inquiries.count };
    },

    listTours(category) {
      if (category && category !== 'all') {
        return db
          .prepare('SELECT id, slug, category, title_uz, country_uz, duration_uz, price_uzs, is_featured FROM tours WHERE is_active = 1 AND category LIKE ? ORDER BY id ASC')
          .all('%' + category + '%');
      }
      return db
        .prepare('SELECT id, slug, category, title_uz, country_uz, duration_uz, price_uzs, is_featured FROM tours WHERE is_active = 1 ORDER BY id ASC')
        .all();
    },

    createTour(payload) {
      const stmt = db.prepare(
        'INSERT INTO tours (slug, category, title_uz, country_uz, duration_uz, price_uzs, is_featured) VALUES (?, ?, ?, ?, ?, ?, ?)'
      );
      const result = stmt.run(
        payload.slug,
        payload.category,
        payload.titleUz,
        payload.countryUz,
        payload.durationUz,
        payload.priceUzs,
        payload.isFeatured ? 1 : 0
      );
      return db.prepare('SELECT * FROM tours WHERE id = ?').get(result.lastInsertRowid);
    },

    insertInquiry(data) {
      const tempRef = 'SAF-PENDING-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      const stmt = db.prepare(`
        INSERT INTO inquiries (
          reference, source_page, full_name, phone, email, destination,
          departure_date, travelers_count, budget_tier, notes, preferred_language, ip_hash
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const res = stmt.run(
        tempRef,
        data.sourcePage,
        data.fullName,
        data.phone,
        data.email,
        data.destination,
        data.departureDate,
        data.travelersCount,
        data.budgetTier,
        data.notes,
        data.preferredLanguage,
        data.ipHash
      );
      const id = Number(res.lastInsertRowid);
      const reference = 'SAF-' + String(id).padStart(4, '0');
      db.prepare('UPDATE inquiries SET reference = ? WHERE id = ?').run(reference, id);
      return db.prepare('SELECT id, reference, status, created_at FROM inquiries WHERE id = ?').get(id);
    },

    listInquiries(status) {
      if (status && ['new', 'contacted', 'quoted', 'archived'].includes(status)) {
        return db
          .prepare('SELECT id, reference, source_page, full_name, phone, email, destination, departure_date, travelers_count, budget_tier, notes, preferred_language, status, created_at FROM inquiries WHERE status = ? ORDER BY id DESC LIMIT 200')
          .all(status);
      }
      return db
        .prepare('SELECT id, reference, source_page, full_name, phone, email, destination, departure_date, travelers_count, budget_tier, notes, preferred_language, status, created_at FROM inquiries ORDER BY id DESC LIMIT 200')
        .all();
    },

    updateInquiryStatus(id, status) {
      const res = db.prepare('UPDATE inquiries SET status = ? WHERE id = ?').run(status, id);
      if (res.changes === 0) return null;
      return db.prepare('SELECT id, reference, status FROM inquiries WHERE id = ?').get(id);
    },

    close() {
      db.close();
    }
  };
}

module.exports = { createDatabase };

