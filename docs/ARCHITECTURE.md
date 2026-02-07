# Architecture

## System Overview

Choir Meta follows a conventional three-tier web architecture, containerized with Docker Compose for single-command deployment. The design prioritizes portability and simplicity â€” the target deployment is a church musician's personal laptop, not a cloud environment.

## Component Detail

### Frontend (React + Vite)

The UI is organized around three primary workflows:

**Library Browser**
- Full-text search across titles, composers, and collections
- Faceted filtering by voicing (SATB, SAB, Unison, etc.), source collection, publisher, and copyright status
- Detail view showing all liturgical days where a piece is recommended

**Schedule Builder**
- Calendar view by liturgical season (Advent, Christmas, Epiphany, Lent, Easter, Pentecost)
- Drag-and-drop assignment of pieces to service slots
- Inline conflict warnings when a piece is scheduled too close to a previous use
- Side panel showing catalogue recommendations for the selected Sunday

**Import Manager**
- Upload interface for new data sources (PDFs, DOCX, XLSX)
- OCR processing status and progress
- Validation queue for ambiguous parsed entries
- Duplicate review interface for new acquisitions

### API (Express.js)

RESTful API with the following endpoint groups:

```
GET    /api/v1/library                    # List/search library items
GET    /api/v1/library/:id                # Item detail with recommendations
POST   /api/v1/library                    # Add new item
PUT    /api/v1/library/:id                # Update item
DELETE /api/v1/library/:id                # Remove item

GET    /api/v1/catalogue/:day             # Recommendations for a liturgical day
GET    /api/v1/catalogue/search           # Search across all catalogue entries

GET    /api/v1/schedule/:season/:year     # Season schedule
POST   /api/v1/schedule/entry             # Assign piece to a slot
DELETE /api/v1/schedule/entry/:id         # Remove assignment
GET    /api/v1/schedule/conflicts/:date   # Check conflicts for a date

GET    /api/v1/hymnal/:number             # Hymn by number
GET    /api/v1/hymnal/search              # Search hymnal

POST   /api/v1/import/ocr                 # Upload and OCR a document
GET    /api/v1/import/status/:jobId       # Check import job status
POST   /api/v1/import/validate            # Submit validated entries
```

### Cache Layer (Redis)

Redis serves two purposes:

1. **Lookup caching** â€” Catalogue and hymnal queries are overwhelmingly read-heavy. Once the Wunsch Catalogue is imported, its data rarely changes. Redis caches these lookups with long TTLs, keeping SQLite queries to a minimum during active planning sessions.

2. **Import job queue** â€” OCR processing is the most resource-intensive operation. Redis-backed job queues allow the import pipeline to run asynchronously without blocking the API.

Cache invalidation is straightforward: catalogue and hymnal caches are busted on reimport. Library and schedule caches use targeted invalidation on write operations.

### Database (SQLite)

SQLite was chosen deliberately:
- No server process to manage
- Database is a single file â€” backup means copying one file
- Sufficient performance for the dataset size (~1,100 library items, ~3,000 catalogue entries, ~720 hymnal entries)
- Full-text search via FTS5 extension
- JSON1 extension for flexible metadata fields

### Docker Compose

```yaml
services:
  app:
    build: .
    ports:
      - "3000:3000"
    volumes:
      - ./data:/app/data
      - ./uploads:/app/uploads
    depends_on:
      - redis
    environment:
      - NODE_ENV=production
      - REDIS_URL=redis://redis:6379
      - DB_PATH=/app/data/choir-meta.db

  redis:
    image: redis:7-alpine
    volumes:
      - redis-data:/data

volumes:
  redis-data:
```

## OCR Pipeline Detail

The import pipeline handles scanned PDF documents (common for church library inventories that were typed or handwritten decades ago):

```
Source PDF -> Tesseract OCR -> Text Cleanup -> Structured Records
                                                      |
                                   Fuzzy Matching <----+
                                         |
                              +----------+-----------+
                              |                      |
                        Auto-merge              Manual Review
                        (high confidence)       Queue
```

### Text Cleanup Strategies

OCR output from church documents has predictable error patterns:
- **Character substitution**: l/1, O/0, rn -> m
- **Layout artifacts**: column headers repeating, page numbers embedded in text
- **Abbreviation inconsistency**: "J.S. Bach" vs "Bach, J.S." vs "Bach, Johann Sebastian"
- **Voicing notation**: "(SATB)", "(SAB)", "(2-part)", "(Unison)" â€” with many variant formats

### Fuzzy Matching for Deduplication

New acquisitions (like the New Choir Anthem Book) must be checked against the existing 1,100-item library. Exact matching catches only ~60% of true duplicates due to title and composer variants. The fuzzy matching layer uses:

- Levenshtein distance for title similarity
- Normalized composer name comparison (handling first/last ordering, initials, etc.)
- Source-aware matching (a piece in "NCAB" might match one catalogued under full collection name)

## AI Agent Integration

The current operational mode uses an AI agent (Claude) as the planning interface. The agent has access to:

- The full digitized library inventory
- The Wunsch Catalogue in searchable form
- The Hymnal 1982 content
- The master liturgical schedule
- Previously-made scheduling decisions

This allows natural-language planning queries like:
- "What anthems does Wunsch recommend for Lent 3 that we have in the library?"
- "I used 'God be in my head' on February 22 â€” find an alternative for March 1"
- "Show me all Lenten anthems by Byrd in our collection"

The standalone application aims to replicate these cross-referencing capabilities in a structured UI.

## Deployment Path

```
Phase 1 (Current)     Phase 2 (Next)           Phase 3 (Future)
AI Agent + Data --->  Docker Self-Hosted   ---> Electron Desktop App
                      React + Express + Redis   Bundled runtime
                      localhost:3000             Double-click install
```