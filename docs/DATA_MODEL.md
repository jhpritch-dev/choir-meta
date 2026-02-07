# Data Model

## SQLite Schema

### library_items

The core inventory table. Each row represents a physical score in the church's choral library.

```sql
CREATE TABLE library_items (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    title           TEXT NOT NULL,
    composer_last   TEXT NOT NULL,
    composer_first  TEXT,
    voicing         TEXT DEFAULT 'SATB',
    publisher       TEXT,
    publisher_abbr  TEXT,
    source_collection TEXT,
    location_marker TEXT,
    copyright_status TEXT DEFAULT 'unknown',
    cpdl_available  INTEGER DEFAULT 0,
    difficulty_flag TEXT,
    notes           TEXT,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE VIRTUAL TABLE library_items_fts USING fts5(
    title, composer_last, composer_first, source_collection,
    content='library_items',
    content_rowid='id'
);
```

### liturgical_days

```sql
CREATE TABLE liturgical_days (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    proper_name     TEXT NOT NULL,
    season          TEXT NOT NULL,
    lectionary_year TEXT NOT NULL,
    date            DATE,
    reading_ot      TEXT,
    psalm           TEXT,
    reading_epistle TEXT,
    reading_gospel  TEXT,
    tract           TEXT,
    canticles       TEXT,
    UNIQUE(proper_name, lectionary_year)
);
```

### catalogue_recommendations

Maps the Wunsch Catalogue entries: which pieces are recommended for which liturgical days.

```sql
CREATE TABLE catalogue_recommendations (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    liturgical_day_id INTEGER NOT NULL REFERENCES liturgical_days(id),
    title           TEXT NOT NULL,
    composer_last   TEXT NOT NULL,
    composer_first  TEXT,
    publisher_abbr  TEXT,
    voicing         TEXT,
    difficulty_flag TEXT,
    collection_ref  TEXT,
    library_item_id INTEGER REFERENCES library_items(id),
    raw_entry       TEXT,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### hymnal_entries

```sql
CREATE TABLE hymnal_entries (
    hymn_number     INTEGER PRIMARY KEY,
    title           TEXT NOT NULL,
    tune_name       TEXT,
    meter           TEXT,
    text_author     TEXT,
    text_source     TEXT,
    translator      TEXT,
    composer        TEXT,
    arranger        TEXT,
    harmonizer      TEXT,
    topic_tags      TEXT,
    liturgical_use  TEXT
);
```

### schedule_entries

```sql
CREATE TABLE schedule_entries (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    liturgical_day_id INTEGER NOT NULL REFERENCES liturgical_days(id),
    slot            TEXT NOT NULL,
    library_item_id INTEGER REFERENCES library_items(id),
    hymnal_number   INTEGER REFERENCES hymnal_entries(hymn_number),
    custom_title    TEXT,
    status          TEXT DEFAULT 'planned',
    conflict_notes  TEXT,
    notes           TEXT,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    CHECK (
        (library_item_id IS NOT NULL) +
        (hymnal_number IS NOT NULL) +
        (custom_title IS NOT NULL) = 1
    )
);
```

## Example Queries

### "What Lenten anthems by Byrd do we own?"

```sql
SELECT li.title, li.voicing, li.source_collection, li.location_marker
FROM library_items li
JOIN catalogue_recommendations cr ON cr.library_item_id = li.id
JOIN liturgical_days ld ON ld.id = cr.liturgical_day_id
WHERE ld.season = 'lent'
  AND li.composer_last = 'Byrd'
ORDER BY ld.date;
```

### "What does Wunsch recommend for Lent 3A that we have in the library?"

```sql
SELECT cr.title, cr.composer_last, cr.voicing, cr.difficulty_flag,
       li.location_marker, li.source_collection
FROM catalogue_recommendations cr
JOIN liturgical_days ld ON ld.id = cr.liturgical_day_id
LEFT JOIN library_items li ON li.id = cr.library_item_id
WHERE ld.proper_name = 'The Third Sunday in Lent'
  AND ld.lectionary_year = 'A'
ORDER BY (li.id IS NOT NULL) DESC, cr.composer_last;
```

### "Conflict check: was this piece used within 4 weeks?"

```sql
SELECT se.*, ld.date, ld.proper_name
FROM schedule_entries se
JOIN liturgical_days ld ON ld.id = se.liturgical_day_id
WHERE se.library_item_id = :item_id
  AND ld.date BETWEEN date(:target_date, '-28 days')
                   AND date(:target_date, '+28 days')
  AND ld.date != :target_date;
```