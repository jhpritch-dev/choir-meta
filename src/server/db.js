import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), 'data', 'choir-meta.db');

let db;

export function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

export function initializeSchema() {
  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS library_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      composer_last TEXT NOT NULL,
      composer_first TEXT,
      voicing TEXT DEFAULT 'SATB',
      publisher TEXT,
      publisher_abbr TEXT,
      source_collection TEXT,
      location_marker TEXT,
      copyright_status TEXT DEFAULT 'unknown',
      cpdl_available INTEGER DEFAULT 0,
      difficulty_flag TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS liturgical_days (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      proper_name TEXT NOT NULL,
      season TEXT NOT NULL,
      lectionary_year TEXT NOT NULL,
      date DATE,
      reading_ot TEXT, psalm TEXT, reading_epistle TEXT,
      reading_gospel TEXT, tract TEXT, canticles TEXT,
      UNIQUE(proper_name, lectionary_year)
    );
    CREATE TABLE IF NOT EXISTS catalogue_recommendations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      liturgical_day_id INTEGER NOT NULL REFERENCES liturgical_days(id),
      title TEXT NOT NULL,
      composer_last TEXT NOT NULL,
      composer_first TEXT,
      publisher_abbr TEXT, voicing TEXT, difficulty_flag TEXT,
      collection_ref TEXT,
      library_item_id INTEGER REFERENCES library_items(id),
      raw_entry TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS hymnal_entries (
      hymn_number INTEGER PRIMARY KEY,
      title TEXT NOT NULL,
      tune_name TEXT, meter TEXT, text_author TEXT,
      text_source TEXT, translator TEXT, composer TEXT,
      arranger TEXT, harmonizer TEXT,
      topic_tags TEXT, liturgical_use TEXT
    );
    CREATE TABLE IF NOT EXISTS schedule_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      liturgical_day_id INTEGER NOT NULL REFERENCES liturgical_days(id),
      slot TEXT NOT NULL,
      library_item_id INTEGER REFERENCES library_items(id),
      hymnal_number INTEGER REFERENCES hymnal_entries(hymn_number),
      custom_title TEXT,
      status TEXT DEFAULT 'planned',
      conflict_notes TEXT, notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      CHECK ((library_item_id IS NOT NULL) + (hymnal_number IS NOT NULL) + (custom_title IS NOT NULL) = 1)
    );
    CREATE TABLE IF NOT EXISTS import_jobs (
      id TEXT PRIMARY KEY,
      source_type TEXT NOT NULL,
      source_filename TEXT NOT NULL,
      status TEXT DEFAULT 'queued',
      records_found INTEGER DEFAULT 0,
      records_matched INTEGER DEFAULT 0,
      records_new INTEGER DEFAULT 0,
      records_error INTEGER DEFAULT 0,
      error_log TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      completed_at DATETIME
    );
    CREATE VIRTUAL TABLE IF NOT EXISTS library_items_fts USING fts5(
      title, composer_last, composer_first, source_collection,
      content='library_items', content_rowid='id'
    );
    CREATE VIRTUAL TABLE IF NOT EXISTS hymnal_fts USING fts5(
      title, tune_name, text_author, composer,
      content='hymnal_entries', content_rowid='hymn_number'
    );
    CREATE INDEX IF NOT EXISTS idx_cat_liturgical_day ON catalogue_recommendations(liturgical_day_id);
    CREATE INDEX IF NOT EXISTS idx_cat_library_item ON catalogue_recommendations(library_item_id);
    CREATE INDEX IF NOT EXISTS idx_cat_composer ON catalogue_recommendations(composer_last);
    CREATE INDEX IF NOT EXISTS idx_sched_day ON schedule_entries(liturgical_day_id);
    CREATE INDEX IF NOT EXISTS idx_sched_item ON schedule_entries(library_item_id);
    CREATE INDEX IF NOT EXISTS idx_lib_composer ON library_items(composer_last);
    CREATE INDEX IF NOT EXISTS idx_liturgical_season ON liturgical_days(season, lectionary_year);
  `);
  console.log('Database initialized at ' + DB_PATH);
}

export function closeDb() {
  if (db) { db.close(); db = null; }
}