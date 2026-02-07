import { getDb } from '../db.js';

const CONFLICT_WINDOW_DAYS = 28;

export function checkConflicts(libraryItemId, targetDate, windowDays = CONFLICT_WINDOW_DAYS) {
  const db = getDb();
  return db.prepare(`
    SELECT ld.date, ld.proper_name, se.slot, se.status
    FROM schedule_entries se
    JOIN liturgical_days ld ON ld.id = se.liturgical_day_id
    WHERE se.library_item_id = ?
      AND ld.date BETWEEN date(?, '-' || ? || ' days')
                      AND date(?, '+' || ? || ' days')
      AND ld.date != ?
    ORDER BY ld.date
  `).all(libraryItemId, targetDate, windowDays, targetDate, windowDays, targetDate);
}

export function getSeasonConflicts(season, lecYear) {
  const db = getDb();
  const duplicates = db.prepare(`
    SELECT li.id, li.title, li.composer_last,
           GROUP_CONCAT(ld.date, ',') as dates, COUNT(*) as use_count
    FROM schedule_entries se
    JOIN library_items li ON li.id = se.library_item_id
    JOIN liturgical_days ld ON ld.id = se.liturgical_day_id
    WHERE ld.season = ? AND ld.lectionary_year = ?
    GROUP BY li.id HAVING COUNT(*) > 1 ORDER BY li.title
  `).all(season, lecYear);

  return duplicates.map(d => {
    const dates = d.dates.split(',').sort();
    const gaps = [];
    for (let i = 1; i < dates.length; i++) {
      const diff = Math.abs((new Date(dates[i]) - new Date(dates[i - 1])) / 86400000);
      gaps.push(diff);
    }
    return {
      item_id: d.id, title: d.title, composer: d.composer_last,
      dates, min_gap_days: Math.min(...gaps),
      flagged: Math.min(...gaps) < CONFLICT_WINDOW_DAYS,
    };
  });
}

export function suggestAlternatives(liturgicalDayId, excludeItemId) {
  const db = getDb();
  const day = db.prepare('SELECT date FROM liturgical_days WHERE id = ?').get(liturgicalDayId);
  if (!day?.date) return [];

  const alternatives = db.prepare(`
    SELECT li.id, li.title, li.composer_last, li.voicing,
           li.location_marker, li.source_collection, cr.difficulty_flag
    FROM catalogue_recommendations cr
    JOIN library_items li ON li.id = cr.library_item_id
    WHERE cr.liturgical_day_id = ? AND li.id != ?
    ORDER BY cr.difficulty_flag IS NULL, li.title
  `).all(liturgicalDayId, excludeItemId);

  return alternatives.filter(alt => checkConflicts(alt.id, day.date).length === 0);
}