# RailReserve Seed Preparation (`backend/seed/`)

Zero-dependency Excel-to-Mongoose seed preparation tool using Node.js built-in modules only (`fs`, `zlib`, `path`).

## Files

| File | Purpose |
|------|---------|
| `xlsxReader.js` | Read-only `.xlsx` (ZIP + SpreadsheetML XML) parser using Node built-ins |
| `transform.js` | Transforms workbook sheets into `Station` and `Train` candidate documents |
| `validate.js` | Cross-sheet, distance, time, day-offset, FK, and Mongoose model validation |
| `seedRunner.js` | Idempotent upsert engine reporting `inserted`, `updated`, `unchanged`, `failed` |
| `index.js` | CLI entry point (defaults to `--dry-run`) |
| `__tests__/` | Unit tests for reader, transformer, and validator (no database connections) |

## Usage

### Dry-Run (Default — No Database Connection)

```bash
cd backend
node seed/index.js
# or explicitly select a workbook:
node seed/index.js --file "C:\Users\user\Documents\Train_Schedules_32_Trains.xlsx"
# optional flag to hide sample JSON output:
node seed/index.js --dry-run --no-samples
```

Dry-run mode reads the workbook read-only, transforms records, runs all validations including Mongoose schema validation, prints counts/errors/warnings/samples, and exits without connecting to MongoDB.

### Running Seed Unit Tests

```bash
cd backend
npx jest seed/__tests__ --verbose
```

### Database Apply (Requires Explicit Authorization)

```bash
cd backend
node seed/index.js --apply --file "<path-to-workbook>"
```

- Uses `backend/config/env.js` (`loadEnv()`) and `backend/config/db.js` (`connectDB()`).
- Reads `MONGODB_URI` without requiring `JWT_SECRET` and never prints connection strings.
- Validates **100%** of records before any write; aborts with exit code `1` on any error.
- Preserves existing `Station` `city`/`state` and existing `Train` `coachCategories`.

## Data Rules & Known Limitations

- Preserves source station names, train names, train numbers, times, and distances verbatim.
- `city` and `state` are omitted on `Station` documents (not in workbook).
- `coachCategories` are intentionally omitted on `Train` documents (unverified).
- Schedules are **not** created in this milestone.
- Origin `arrivalTime` and terminal `departureTime` are omitted when blank; single-stop trains require both.
- Excel day-fraction times are converted to `HH:MM` with floating-point and midnight-boundary checks.
- Day `1` maps to `dayOffset: 0`, Day `2` maps to `dayOffset: 1`, verified against calculated midnight rollovers without silently altering source values.
- Source workbook includes 6 non-daily trains; `runDays`, `Halt (min)`, and `Avg Delay (min)` are not in the current `Train` schema.
