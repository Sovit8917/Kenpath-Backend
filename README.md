# Sweety - Blood Glucose Tracker

Stack: React, Node.js + Express, PostgreSQL.

## Phase 1: backend foundation

Requires Node.js 20+ and PostgreSQL (or Docker).

```bash
docker compose up -d        # optional, skip if PostgreSQL is already installed
cd backend
cp .env.example .env        # set DATABASE_URL if you use your own database
npm ci
npm test                    # no database needed
npm run dev
```

Check: http://localhost:5000/api/health

## Structure

- `src/config`: environment validation and database pool
- `src/routes`: HTTP routes
- `src/middleware`: error handling
- `src/app.js`: builds the Express app; `src/server.js`: starts it

Database tables, authentication, readings and reports are not part of this phase.
