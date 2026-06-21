# HealthTrack API

REST API for the HealthTrack health-monitoring app. Built with **Node.js, Express,
TypeScript, and MongoDB (Mongoose)**. Provides JWT auth (with rotating refresh
tokens), user profile, habit tracking, body-measurement logging, and analytics with
rule-based suggestions.

This repo is **independent** — the web client and mobile app live in their own repos
and talk to this API over HTTP. There are no shared packages.

## Features

- **Auth** — register, login, refresh, logout, me. Access tokens (short-lived JWT) +
  rotating, hashed, httpOnly-cookie refresh tokens.
- **Profile** — view/update name, age, gender, height, weight, avatar URL.
- **Habits** — full CRUD + one-click complete, daily/weekly/all filters, status +
  category + time logging.
- **Measurements** — log body metrics over time with date stamps; user-defined custom
  fields supported.
- **Analytics** — habits-per-day, completion breakdown, current & best streaks,
  measurement time-series (multi-metric), and ≥3 rule-based suggestions.

## Tech stack

| Layer        | Technology                                   |
| ------------ | -------------------------------------------- |
| Runtime      | Node.js 20+                                  |
| Framework    | Express 4                                    |
| Language     | TypeScript (strict)                          |
| Database     | MongoDB via Mongoose 8                       |
| Auth         | JWT (jsonwebtoken) + bcryptjs                |
| Validation   | zod                                          |
| Security     | helmet, cors (credentials), httpOnly cookies |
| Tests        | Vitest + Supertest + mongodb-memory-server   |
| Tooling      | tsx (dev), Docker, Docker Compose            |

## Prerequisites

- Node.js 20+
- Docker & Docker Compose (for MongoDB, or run the whole stack)

## Getting started

### 1. Start MongoDB

```bash
docker compose up -d mongo
```

### 2. Configure environment

```bash
cp .env.example .env
# edit .env — at minimum set strong JWT_ACCESS_SECRET and JWT_REFRESH_SECRET
```

The defaults in `.env.example` point at the Dockerized MongoDB and work out of the
box for local development (the app also has dev fallbacks, so `.env` is optional in
dev — but **required in production**).

### 3. Install & run

```bash
npm install
npm run dev      # hot-reload dev server on http://localhost:5000
```

Health check: <http://localhost:5000/health>

### Run the whole stack via Docker

```bash
docker compose up --build
# API on http://localhost:5000, MongoDB on localhost:27017
```

## Scripts

| Script             | Description                                  |
| ------------------ | -------------------------------------------- |
| `npm run dev`      | Start the API with hot reload (tsx watch)    |
| `npm run build`    | Compile TypeScript to `dist/`                |
| `npm start`        | Run the compiled server                      |
| `npm run typecheck`| Type-check without emitting                  |
| `npm test`         | Run the test suite (in-memory MongoDB)       |
| `npm run test:watch` | Run tests in watch mode                    |

## Environment variables

See [`.env.example`](./.env.example). Key variables:

| Variable             | Default (dev)                                                |
| -------------------- | ------------------------------------------------------------ |
| `PORT`               | `5000`                                                       |
| `CLIENT_URL`         | `http://localhost:5173` (comma-separated allowlist for CORS) |
| `MONGO_URI`          | local Docker MongoDB                                         |
| `JWT_ACCESS_SECRET`  | dev fallback — **must set in production**                    |
| `JWT_REFRESH_SECRET` | dev fallback — **must set in production**                    |
| `ACCESS_TOKEN_EXPIRY`| `15m`                                                        |
| `REFRESH_TOKEN_EXPIRY` | `7d`                                                       |
| `COOKIE_SECURE`      | `false` (set `true` behind HTTPS in production)              |
| `COOKIE_SAMESITE`    | `lax`                                                        |

## API reference

All `/api/*` routes except `/api/auth/{register,login,refresh}` require an
`Authorization: Bearer <accessToken>` header. The refresh token is sent
automatically as an `httpOnly` cookie by browsers; mobile clients send it in the
JSON body as `refreshToken`.

### Auth

| Method | Endpoint            | Body                                  | Description                |
| ------ | ------------------- | ------------------------------------- | -------------------------- |
| POST   | `/api/auth/register`| `{ name, email, password }`           | Create account, get tokens |
| POST   | `/api/auth/login`   | `{ email, password }`                 | Log in, get tokens         |
| POST   | `/api/auth/refresh` | `{ refreshToken? }` (or cookie)       | Rotate + new access token  |
| POST   | `/api/auth/logout`  | `{ refreshToken? }` (or cookie)       | Revoke refresh token       |
| GET    | `/api/auth/me`      | —                                     | Current user               |

### Profile

| Method | Endpoint          | Description              |
| ------ | ----------------- | ------------------------ |
| GET    | `/api/profile`    | Fetch profile            |
| PUT    | `/api/profile`    | Update profile fields    |

### Habits

| Method | Endpoint                    | Description                          |
| ------ | --------------------------- | ------------------------------------ |
| GET    | `/api/habits?filter=daily\|weekly\|all&date=YYYY-MM-DD&status=` | List (filtered)        |
| POST   | `/api/habits`               | Create habit                         |
| PUT    | `/api/habits/:id`           | Update habit                         |
| PATCH  | `/api/habits/:id/complete`  | One-click mark complete              |
| DELETE | `/api/habits/:id`           | Delete habit                         |

### Measurements

| Method | Endpoint                | Description                          |
| ------ | ----------------------- | ------------------------------------ |
| GET    | `/api/measurements?limit=` | List entries (newest first)        |
| POST   | `/api/measurements`     | Log entry (incl. `customFields`)     |
| DELETE | `/api/measurements/:id` | Delete entry                         |

### Analytics

| Method | Endpoint                                   | Description                              |
| ------ | ------------------------------------------ | ---------------------------------------- |
| GET    | `/api/analytics/habits?range=7\|30`          | Per-day, completion, streaks, summary    |
| GET    | `/api/analytics/measurements?range=30&metrics=weightKg,waistCm` | Time-series |
| GET    | `/api/analytics/suggestions`               | Rule-based suggestion messages           |

All responses use `{ success, message?, data? }` (errors use `{ success: false, message, errors? }`).

## Project structure

```
server/
├── src/
│   ├── config/        # env validation + DB connection
│   ├── models/        # User, Habit, Measurement, RefreshToken (Mongoose)
│   ├── controllers/   # request handlers (thin)
│   ├── services/      # token, analytics, suggestion logic
│   ├── routes/        # Express routers per resource
│   ├── middleware/    # auth, validation, error/notFound handling
│   ├── validators/    # zod schemas
│   ├── utils/         # ApiError, asyncHandler, date/streak helpers, password
│   ├── types/         # shared TS types + Express Request augmentation
│   ├── app.ts         # express app factory
│   └── server.ts      # bootstrap (connect DB, listen)
├── tests/             # Vitest + Supertest (in-memory MongoDB)
├── Dockerfile
├── docker-compose.yml
└── .env.example
```

Architecture follows **routes → controllers → services/models** with a single
centralized error handler and a consistent response envelope.

## Authentication model

- **Access token**: signed JWT, ~15 min, sent in the `Authorization` header, held only
  in client memory (never `localStorage`). Stateless verification.
- **Refresh token**: random opaque token; only its SHA-256 hash is stored in MongoDB
  (so a DB leak is unusable). Delivered as an `httpOnly`, `sameSite=Lax` cookie
  scoped to `/api/auth`. Rotated on every use (single-use) and deleted on logout. A
  TTL index auto-expires rows.
- Mobile clients (no browser cookie jar) send the refresh token in the request body;
  the same `/api/auth/refresh` endpoint accepts either source.

## Testing

```bash
npm test
```

Tests run against an ephemeral in-memory MongoDB (`mongodb-memory-server`), so no
running database is required. Coverage includes the full auth flow (register, login,
refresh rotation, protected-route rejection) and habit CRUD + filtering + user
scoping.

## Design decisions & assumptions

- **Per-user data isolation**: every query filters by `req.user.id`; users can never
  read or mutate another user's records.
- **Refresh-token rotation** (detects reuse: a replayed, already-rotated token is
  rejected with 401) demonstrates production-grade auth.
- **bcryptjs** (pure JS) instead of native `bcrypt` to avoid native build toolchain
  issues across machines.
- Habits are normalized to the start of their day so daily/weekly filters are
  timezone-tolerant.
- `passwordHash` is `select: false` at the schema level and stripped from JSON.
