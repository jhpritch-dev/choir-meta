# Data Directory

This directory holds your local data files. **Nothing in this directory is committed to version control.**

## Structure

```
data/
  choir-meta.db          # SQLite database (created on first run)
  sources/               # Your copyrighted source files
    wunsch-catalogue.docx
    library-inventory.pdf
    hymnal-1982.pdf
    master-schedule.pdf
  imports/               # Intermediate files from OCR/parsing
    (auto-generated)
```

## Setup

Place your source files in `data/sources/`, then run the import scripts:

```bash
npm run import:library     # OCR + parse library inventory PDF
npm run import:catalogue   # Parse Wunsch Catalogue DOCX
npm run import:hymnal      # Parse Hymnal 1982 PDF
```

## Copyright Notice

The source files in this directory contain copyrighted material and must never
be committed to version control. The .gitignore at the project root is
configured to exclude them.