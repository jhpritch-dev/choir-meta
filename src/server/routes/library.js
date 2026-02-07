import { Router } from 'express';
import { getDb } from '../db.js';
import { findDuplicates, batchDuplicateCheck } from '../services/fuzzy-match.js';

const router = Router();

router.get('/', (req, res) => {
  const db = getDb();
  const { q, voicing, composer, collection, copyright, limit = 50, offset = 0 } = req.query;

  if (q) {
    const results = db.prepare(`
      SELECT li.* FROM library_items_fts fts
      JOIN library_items li ON li.id = fts.rowid
      WHERE library_items_fts MATCH ?
      ORDER BY rank LIMIT ? OFFSET ?
    `).all(q, Number(limit), Number(offset));
    return res.json({ items: results, query: q });
  }

  let where = [], params = [];
  if (voicing) { where.push('voicing = ?'); params.push(voicing); }
  if (composer) { where.push('LOWER(composer_last) = LOWER(?)'); params.push(composer); }
  if (collection) { where.push('source_collection = ?'); params.push(collection); }
  if (copyright) { where.push('copyright_status = ?'); params.push(copyright); }

  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const items = db.prepare(
    `SELECT * FROM library_items ${whereClause} ORDER BY composer_last, title LIMIT ? OFFSET ?`
  ).all(...params, Number(limit), Number(offset));

  const count = db.prepare(
    `SELECT COUNT(*) as total FROM library_items ${whereClause}`
  ).get(...params);

  res.json({ items, total: count.total });
});

router.get('/:id', (req, res) => {
  const db = getDb();
  const item = db.prepare('SELECT * FROM library_items WHERE id = ?').get(req.params.id);
  if (!item) return res.status(404).json({ error: 'Item not found' });

  const recommendations = db.prepare(`
    SELECT cr.*, ld.proper_name, ld.season, ld.date
    FROM catalogue_recommendations cr
    JOIN liturgical_days ld ON ld.id = cr.liturgical_day_id
    WHERE cr.library_item_id = ? ORDER BY ld.date
  `).all(item.id);

  const scheduleHistory = db.prepare(`
    SELECT se.*, ld.proper_name, ld.date
    FROM schedule_entries se
    JOIN liturgical_days ld ON ld.id = se.liturgical_day_id
    WHERE se.library_item_id = ? ORDER BY ld.date DESC
  `).all(item.id);

  res.json({ item, recommendations, schedule_history: scheduleHistory });
});

router.post('/', (req, res) => {
  const { title, composer_last, composer_first, voicing, publisher,
    publisher_abbr, source_collection, location_marker,
    copyright_status, skip_duplicate_check } = req.body;

  if (!title || !composer_last) {
    return res.status(400).json({ error: 'title and composer_last are required' });
  }

  if (!skip_duplicate_check) {
    const duplicates = findDuplicates({ title, composer_last, composer_first });
    if (duplicates.length > 0) {
      return res.status(409).json({
        warning: 'Potential duplicates found', duplicates,
        hint: 'Resubmit with skip_duplicate_check: true to add anyway',
      });
    }
  }

  const db = getDb();
  const result = db.prepare(`
    INSERT INTO library_items
      (title, composer_last, composer_first, voicing, publisher,
       publisher_abbr, source_collection, location_marker, copyright_status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(title, composer_last, composer_first, voicing || 'SATB',
    publisher, publisher_abbr, source_collection, location_marker,
    copyright_status || 'unknown');

  res.status(201).json({ id: result.lastInsertRowid });
});

router.post('/batch-check', (req, res) => {
  const { items } = req.body;
  if (!Array.isArray(items)) {
    return res.status(400).json({ error: 'items must be an array' });
  }
  res.json(batchDuplicateCheck(items));
});

export default router;