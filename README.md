# Sweety - Blood Glucose Tracker

Stack: React, Node.js + Express, PostgreSQL.

## Setup (phases 1 and 2)

Requires Node.js 20+ and PostgreSQL (or Docker).

```bash
docker compose up -d        # optional, skip if PostgreSQL is already installed
cd backend
cp .env.example .env        # set DATABASE_URL if you use your own database
npm ci
npm test                    # no database needed
npm run db:migrate          # creates the tables
npm run dev
```

Check: http://localhost:5000/api/health

## Structure

- `src/config`: environment validation and Prisma client
- `src/routes`: HTTP routes
- `src/middleware`: error handling
- `src/app.js`: builds the Express app; `src/server.js`: starts it

## Database

`users` has many `glucose_readings`; deleting a user deletes their readings.

| Rule | Enforced by |
|---|---|
| One reading per slot per day (so at most 4) | unique `(user_id, reading_date, slot)` |
| Value from 40 to 600 | CHECK constraint (hand-written in the migration) |
| Unique, lowercase email | unique index and CHECK constraint |
| Date not in the future, friendly error messages | API (later phase) |

The unique index also covers per-user date-range queries, so no extra index is needed.

Authentication, reading endpoints and reports are not built yet.
