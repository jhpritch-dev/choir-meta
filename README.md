# Choir Meta

**Liturgical music planning and choral library management for Episcopal churches.**

Choir Meta is a self-hosted application for managing the full lifecycle of liturgical music programming â€” from maintaining a searchable choral library inventory, to cross-referencing multiple liturgical recommendation sources, to building conflict-free seasonal schedules across the church year.

> **Development Status:** This project is in active development. It currently operates as an AI-agent-assisted workflow with plans for a standalone desktop application. Proprietary data sources (catalogue content, hymnal text) are excluded from this repository for copyright reasons.

---

## The Problem

Planning music for a liturgical church involves juggling an extraordinary number of variables simultaneously:

- **Library inventory** â€” a physical collection of 1,100+ anthem scores, octavos, and collections, each with specific voicing, composer, and source metadata
- **Liturgical calendar** â€” a multi-year lectionary cycle (Year A/B/C) where every Sunday has specific readings, psalms, and seasonal constraints
- **Recommendation catalogues** â€” reference works like the Wunsch Catalogue that map anthems to specific Sundays and seasons, often with pieces appearing under multiple liturgical days
- **Scheduling conflicts** â€” ensuring pieces aren't repeated across nearby Sundays, that seasonal repertoire is appropriate, and that the choir's capacity is respected
- **Licensing compliance** â€” tracking which pieces require OneLicense coverage versus public domain sources like CPDL
- **Cross-reference gaps** â€” a piece may appear in one catalogue but not another, or exist in the library under a variant title or attribution

Most church musicians manage all of this with spreadsheets, sticky notes, and institutional memory. Choir Meta aims to systematize it.

## Architecture

```
+-----------------------------------------------------+
|                   Choir Meta                         |
|                                                      |
|  +-------------+  +--------------+  +------------+  |
|  |   React UI  |  |  Express API |  |   Redis    |  |
|  |   (Vite)    |<-|              |->|   Cache    |  |
|  |             |  |  /api/v1/    |  |            |  |
|  +------+------+  +------+-------+  +------------+  |
|         |                |                           |
|         |         +------+-------+                   |
|         |         |   SQLite DB  |                   |
|         |         |              |                   |
|         |         | - Library    |                   |
|         |         | - Schedule   |                   |
|         |         | - Catalogue  |                   |
|         |         | - Hymnal     |                   |
|         |         +--------------+                   |
|         |                                            |
|  +------+------------------------------------------+ |
|  |              Docker Compose                      | |
|  +--------------------------------------------------+|
+-----------------------------------------------------+

         ^                          ^
         |                          |
  +------+------+          +-------+--------+
  |  OCR/Import |          |  AI Agent      |
  |  Pipeline   |          |  Integration   |
  |             |          |                |
  | PDF > Text  |          | Cross-ref      |
  | > Cleaned   |          | Conflict check |
  | > Structured|          | Scheduling     |
  +-------------+          +----------------+
```

### Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend | React + Vite | Library search, schedule builder, calendar views |
| API | Express.js | RESTful endpoints, search, CRUD operations |
| Cache | Redis | Catalogue/hymnal lookup caching, search acceleration |
| Database | SQLite | Portable, file-based storage â€” no server dependency |
| Container | Docker Compose | Single-command local deployment |
| Future | Electron | Desktop distribution with embedded runtime |

### Why This Stack

The target user is a church musician running this on a personal laptop, not a DevOps team. Every choice optimizes for that:

- **SQLite over Postgres** â€” zero configuration, single-file database, trivial backup (copy one file)
- **Docker Compose** â€” reproducible environment without "works on my machine" issues
- **Redis for caching, not primary storage** â€” catalogue lookups are read-heavy and benefit from caching, but data integrity lives in SQLite
- **Electron endgame** â€” wraps the whole stack into a double-clickable desktop app for non-technical users

## Data Model

### Core Entities

```
+-------------------+       +--------------------+
|   LibraryItem     |       |  LiturgicalDay     |
|-------------------|       |--------------------|
| id                |       | id                 |
| title             |       | date               |
| composer          |       | season             |
| voicing (SATB)    |       | lectionary_year    |
| source_collection |       | proper_name        |
| publisher         |       | readings[]         |
| location_marker   |       | psalm              |
| copyright_status  |       | canticles[]        |
| onelicense_req    |       +--------+-----------+
+--------+----------+                |
         |                           |
         |    +----------------+     |
         +----| Recommendation |-----+
              |----------------|
              | catalogue_src  |
              | liturgical_day |
              | library_item   |
              | difficulty_flag|
              | voicing_notes  |
              +----------------+

+--------------------+      +--------------------+
|   ScheduleEntry    |      |   HymnalEntry      |
|--------------------|      |--------------------|
| id                 |      | hymn_number        |
| liturgical_day     |      | title              |
| library_item       |      | tune_name          |
| slot (anthem,      |      | meter              |
|   offertory,       |      | text_author        |
|   communion)       |      | composer           |
| status             |      | topic_tags[]       |
| conflict_notes     |      | liturgical_use[]   |
+--------------------+      +--------------------+
```

### Relationships

- A **LibraryItem** can appear in multiple **Recommendations** across different liturgical days
- A **LiturgicalDay** has multiple slots (anthem, offertory, communion, hymns) each referencing either library items or hymnal entries
- **ScheduleEntry** connects items to specific dates with conflict detection against nearby Sundays
- **HymnalEntry** maps to The Hymnal 1982 with cross-references to liturgical seasons and occasions

## Key Features

### Library Inventory Management
- Searchable database of 1,100+ physical scores
- Fields: title, composer, voicing, publisher, source collection, physical location
- Duplicate detection across variant titles and attributions
- Import pipeline from OCR-processed PDF inventories

### OCR Import Pipeline
The physical library inventory exists as a multi-page document that required digitization:

1. **PDF to Raw Text** â€” OCR extraction from scanned pages
2. **Noise Removal** â€” stripping OCR artifacts, fixing character substitutions
3. **Structure Detection** â€” parsing composer names, titles, voicing notations, location codes
4. **Deduplication** â€” fuzzy matching against existing records (handles "J.S. Bach" vs "Bach, Johann Sebastian")
5. **Validation** â€” flagging ambiguous entries for manual review

### Liturgical Cross-Reference Engine
- Maps catalogue recommendations to actual library holdings
- Identifies pieces recommended for a given Sunday that exist in the physical library
- Surfaces alternatives when a first-choice piece has a scheduling conflict
- Combines liturgical season terms with specific Sunday designations for effective search

### Schedule Builder
- Drag-and-drop seasonal planning interface
- Automatic conflict detection (flags pieces scheduled too close together)
- Multi-slot support per Sunday (anthem, offertory, communion, hymns)
- Season-at-a-glance calendar view

### Copyright and Licensing Tracking
- Per-item copyright status (public domain, OneLicense required, other)
- CPDL cross-reference for public domain alternatives
- License compliance reporting for annual OneLicense renewal

## Data Sources

This system integrates several authoritative liturgical music resources. **No copyrighted content is included in this repository.** The application is designed to work with locally-provided data files:

| Source | Description | Format |
|--------|-------------|--------|
| Wunsch Catalogue | Comprehensive liturgical anthem recommendations mapped to the RCL lectionary | User-provided DOCX |
| The Hymnal 1982 | Standard Episcopal hymnal with tune names, meters, and liturgical indices | User-provided PDF |
| HTEC Choral Library | Local church's physical inventory of choral scores | User-provided PDF (OCR required) |
| New Century Anthem Book | Supplementary anthem collection | User-provided index |
| Master Schedule | Annual liturgical calendar with date/season mapping | User-provided PDF |

### Setting Up Your Own Data

```bash
# Place your source files in the data/ directory
cp /path/to/your/wunsch-catalogue.docx data/sources/
cp /path/to/your/library-inventory.pdf data/sources/
cp /path/to/your/hymnal.pdf data/sources/

# Run the import pipeline
npm run import:library    # OCR + parse library inventory
npm run import:catalogue  # Parse Wunsch Catalogue entries
npm run import:hymnal     # Parse Hymnal 1982 indices
```

## Getting Started

### Prerequisites
- Docker and Docker Compose
- Node.js 20+ (for development outside Docker)

### Quick Start

```bash
git clone https://github.com/jhpritch-dev/choir-meta.git
cd choir-meta

# Copy environment template
cp .env.example .env

# Start all services
docker compose up -d

# Access the application
open http://localhost:3000
```

### Development

```bash
# Install dependencies
npm install

# Start in development mode (hot reload)
npm run dev

# Run tests
npm test

# Build for production
npm run build
```

## Project Status

### Working (AI-Agent Mode)
- [x] Library inventory digitized and searchable (1,100+ items)
- [x] Wunsch Catalogue cross-referencing by liturgical day
- [x] Scheduling conflict detection across nearby Sundays
- [x] Hymnal 1982 lookup by number, tune, and occasion
- [x] Season-level planning (currently building Lent 2026)
- [x] Duplicate detection for new acquisitions (e.g., New Choir Anthem Book)
- [x] Copyright status tracking (OneLicense vs. public domain)

### In Progress
- [ ] React UI for library search and browsing
- [ ] Schedule builder interface
- [ ] Express API endpoints
- [ ] Docker Compose configuration
- [ ] SQLite schema and migrations

### Planned
- [ ] Electron desktop packaging
- [ ] PDF report generation (printable schedules for choir folders)
- [ ] CPDL integration for public domain score downloads
- [ ] Multi-church support (shared catalogue, separate libraries)

## Why "Choir Meta"?

The name reflects the meta-layer this tool provides over existing resources. It doesn't replace the Wunsch Catalogue, The Hymnal 1982, or a church's physical library â€” it connects them, cross-references them, and helps a choir director make informed programming decisions across all of them simultaneously.

## License

MIT â€” see [LICENSE](LICENSE) for details.

The application code is open source. **Copyrighted reference materials (catalogue content, hymnal text, score metadata) are not included** and must be provided by the user from their own licensed copies.

## Acknowledgments

- **The Wunsch Catalogue** â€” for the foundational work of mapping choral repertoire to the Revised Common Lectionary
- **The Hymnal 1982** â€” The Episcopal Church's enduring congregational resource
- **Holy Trinity Episcopal Church** â€” the real-world proving ground for this system
- **CPDL (Choral Public Domain Library)** â€” invaluable resource for public domain choral scores