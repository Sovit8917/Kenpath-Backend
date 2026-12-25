# Sweety - Blood Glucose Tracker

Stack: React, Node.js + Express, PostgreSQL.

## Setup (phases 1 to 5)

Requires Node.js 20+ and PostgreSQL (or Docker).

```bash
# Run these inside the backend folder
docker compose -f ../docker-compose.yml up -d   # optional, skip if PostgreSQL is installed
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

## Authentication

Set `JWT_SECRET` in `backend/.env` (32+ characters). Generate one with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

| Method | Path | Body / header | Success |
|---|---|---|---|
| POST | `/api/auth/register` | `name`, `email`, `password` (8+ characters) | 201 `{ token, user }` |
| POST | `/api/auth/login` | `email`, `password` | 200 `{ token, user }` |
| GET | `/api/auth/me` | `Authorization: Bearer <token>` | 200 `{ user }` |

Errors look like `{ "error": { "message": "..." } }`. Passwords are stored only as bcrypt hashes. Tokens expire after one day; logout means the client discards the token.

## Readings

All routes need `Authorization: Bearer <token>`.

| Method | Path | Success |
|---|---|---|
| GET | `/api/readings` (optional `?date=YYYY-MM-DD`) | 200 `{ readings }` |
| POST | `/api/readings` | 201 `{ reading }` |
| PUT | `/api/readings/:id` | 200 `{ reading }` |
| DELETE | `/api/readings/:id` | 204 |

POST and PUT take `date`, `slot` (`MORNING_FASTING`, `AFTER_BREAKFAST`, `AFTER_LUNCH`, `AFTER_DINNER`) and `value`.

Assumptions: "today" is based on `APP_TIME_ZONE` (default `Asia/Kolkata`), and past readings can be edited or deleted. Another user's reading returns 404.

## Reports

All need a token. `?date=YYYY-MM-DD` is optional and defaults to today.

| Path (GET) | Period |
|---|---|
| `/api/reports/daily` | the selected date |
| `/api/reports/month-to-date` | 1st of its month to the selected date |
| `/api/reports/previous-month` | the whole calendar month before the selected date's month |

Each returns `from`, `to`, `summary` (`highest`, `lowest`, `average` to one decimal, `count`) and `readings`. With no readings, `count` is 0, the other figures are `null` and a `message` is included.
