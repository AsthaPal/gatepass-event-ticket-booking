# Gatepass · Event Ticket Booking System

Gatepass is a full-stack app for booking seats at concerts, plays, matches, conferences and workshops.
People sign up, browse upcoming events, filter them by date, price or category, book a few tickets and cancel before the event starts if their plans change.
Admins add events, edit them, top up seats and remove events that are called off.

It was built for the Incubyte **TDD Kata: Event Ticket Booking System**.

- **Backend:** Node.js, TypeScript, Express 5, SQLite (Node's built-in `node:sqlite`, no native build), JWT auth, Zod validation
- **Frontend:** React 19, TypeScript, Tailwind CSS 4, React Router, Vite
- **Tests:** Vitest and Supertest for the API, Vitest and Testing Library for the UI

Built by **Astha Kumari**.

---

## Contents

1. [Screenshots](#screenshots)
2. [Features](#features)
3. [Project structure](#project-structure)
4. [Run it locally](#run-it-locally)
5. [Testing](#testing)
6. [API reference](#api-reference)
7. [Business rules and where they live](#business-rules-and-where-they-live)
8. [Design notes](#design-notes)
9. [Deploying (optional)](#deploying-optional)
10. [My AI Usage](#my-ai-usage)

---

## Screenshots

| Sign in | What's on |
|---|---|
| ![Sign-in page: concert photo with "Your next night out" beside the form](docs/screenshots/01-sign-in.png) | ![What's on: hero with the next bookable event, filter sidebar and a grid of photo cards with date tabs and Book buttons](docs/screenshots/02-whats-on.png) |

| Booking dialog | My bookings |
|---|---|
| ![Booking dialog with the event photo, a ticket counter and the total in lime](docs/screenshots/03-booking-dialog.png) | ![Upcoming bookings as tickets with a lime seat stub and barcode, plus a cancelled booking in the history column](docs/screenshots/04-my-bookings.png) |

| Admin: manage events | Admin: new event form |
|---|---|
| ![Admin table of events with seats left, price, and Edit, Add seats and Delete buttons](docs/screenshots/05-admin.png) | ![Form for adding a new event](docs/screenshots/06-admin-new-event.png) |

| Mobile: what's on | Mobile: my bookings | Tablet |
|---|---|---|
| ![Event list on a phone](docs/screenshots/07-mobile-whats-on.png) | ![Bookings on a phone](docs/screenshots/08-mobile-bookings.png) | ![Event list on a tablet](docs/screenshots/09-tablet-whats-on.png) |

---

## Features

**Everyone**
- Register and sign in. The session token is kept in `localStorage` and checked again on page load.
- "What's on": every upcoming event, soonest first.
- Search by event name, venue or code, filter by category, date range and price range.
- Each event card shows a photo for its category, a date tab, venue, time, price and seats left. Events with 10 or fewer seats left are flagged in coral, and sold-out or started events turn grey.
- The soonest event you can still book is shown large at the top as "Next up".
- The **Book** button opens a dialog where you pick how many tickets you want and see the total. The button is disabled and relabelled when the event is sold out or has already started.
- "My bookings": each upcoming booking is drawn as a ticket with a lime seat stub, plus a **Cancel booking** button with a confirm step. Past and cancelled bookings sit in a history column.

**Admins**
- "Manage events" lists every event, including past ones.
- Add and edit events (code, name, venue, category, date and time, price, seats, description).
- Add seats to any event.
- Delete an event after a confirm step. Its bookings are removed with it.

Every screen has loading, empty, error and success states, and form errors from the API appear next to the field they belong to.

---

## Project structure

```
.
├── backend/                  Express + SQLite API
│   ├── src/
│   │   ├── app.ts            builds the Express app from its dependencies
│   │   ├── server.ts         starts the server
│   │   ├── seed.ts           creates the admin account and sample events
│   │   ├── config.ts         reads backend/.env
│   │   ├── clock.ts          injectable "now" (tests use a fake clock)
│   │   ├── money.ts          rupees <-> paise
│   │   ├── errors.ts         typed HTTP errors (400/401/403/404/409)
│   │   ├── validation.ts     Zod schemas for every request
│   │   ├── domain.ts         shared types
│   │   ├── db/database.ts    schema + connection
│   │   ├── repositories/     SQL only (users, events, bookings)
│   │   ├── services/         business rules (auth, events, bookings)
│   │   ├── routes/           HTTP layer: parse input, call a service, send JSON
│   │   └── middleware/       auth guard, admin guard, error handler
│   └── tests/                API tests (one fresh in-memory DB per test)
├── frontend/                 React SPA
│   └── src/
│       ├── pages/            EventsPage, BookingsPage, AdminPage, AuthPage
│       ├── components/       EventStub, BookingDialog, EventForm, Layout, ...
│       ├── lib/              api client, auth context, formatting helpers
│       └── test/             test setup and fixtures
├── docs/
│   ├── TEST_REPORT.md        test summary and coverage
│   ├── *-test-output.txt     raw test runner output
│   └── screenshots/
└── prompts/                  AI chat history (see "My AI Usage")
```

The backend has three layers. **Routes** handle HTTP and validation, **services** hold the rules, and **repositories** hold the SQL. Every class gets its dependencies through the constructor (database, clock, other services), so the tests can swap in an in-memory database and a clock they control.

---

## Run it locally

### 1. What you need

- **Node.js 22.13 or newer** (developed on Node 24). Check with `node -v`.
- **npm** (comes with Node).
- **Git**.

The database is SQLite through Node's built-in `node:sqlite` module, so there is nothing to compile and no database server to install. The data lives in one file, `backend/data/gatepass.db`, created on first run.

### 2. Get the code and install

```bash
git clone https://github.com/<your-username>/gatepass.git
cd gatepass
npm run install:all        # installs backend/ and frontend/
```

### 3. Configure the backend

```bash
cd backend
cp .env.example .env       # Windows PowerShell: Copy-Item .env.example .env
```

Open `backend/.env` and set `JWT_SECRET` to a long random string. The other values work as they are:

| Variable | Default | What it does |
|---|---|---|
| `PORT` | `4000` | API port |
| `JWT_SECRET` | dev-only value | Signs login tokens. Required when `NODE_ENV=production`. |
| `JWT_EXPIRES_IN` | `7d` | How long a login lasts |
| `DATABASE_FILE` | `./data/gatepass.db` | SQLite file, created on first run |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed CORS origin (the React app) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin@gatepass.local` / `Admin@12345` | Account the seed script makes an admin |

### 4. Create the admin and sample events

```bash
npm run seed               # still inside backend/
```

This creates the admin account and seven sample events dated from today onwards. Running it again is safe: it won't duplicate anything.

### 5. Start both apps

From the repo root, one command starts the API and the web app together (output is labelled `[api]` and `[web]`, and Ctrl+C stops both):

```bash
npm run dev
```

Or run them in two terminals:

```bash
# terminal 1
cd backend
npm run dev                # API on http://localhost:4000

# terminal 2
cd frontend
npm run dev                # app on http://localhost:5173
```

Open **http://localhost:5173**. In development Vite forwards every `/api` request to port 4000, so the frontend needs no `.env`.

### 6. Accounts to try

- **Admin:** `admin@gatepass.local` / `Admin@12345` (or whatever you put in `.env`)
- **Regular user:** register one from the sign-up page.

To make another existing user an admin, put their email in `ADMIN_EMAIL` and run `npm run seed` again.

### Production build

```bash
cd backend && npm run build && npm start      # compiled API from dist/
cd frontend && npm run build                  # static files in frontend/dist
```

---

## Testing

### Run the tests

```bash
# from the repo root: both suites
npm test

# or one at a time
cd backend  && npm test
cd frontend && npm test

# watch mode while coding
npm run test:watch

# with coverage (text table in the terminal, HTML report in coverage/index.html)
npm run test:coverage
```

The tests need no running server and no `.env`. The backend tests start the Express app in memory with Supertest and give every test its own fresh in-memory SQLite database. The frontend tests mock `fetch`.

### Latest results

| Suite | Tests | Lines covered |
|---|---|---|
| Backend | 96 passed | 98.3% |
| Frontend | 50 passed | 91.4% |

See [docs/TEST_REPORT.md](docs/TEST_REPORT.md) for what each test file covers, and the raw output in `docs/backend-test-output.txt` and `docs/frontend-test-output.txt`.

To refresh the saved report after changing code:

```bash
cd backend  && npx vitest run --reporter=verbose --coverage --coverage.reporter=text > ../docs/backend-test-output.txt
cd ../frontend && npx vitest run --reporter=verbose --coverage --coverage.reporter=text > ../docs/frontend-test-output.txt
```

### Check it by hand

With both apps running:

1. Register a new user, then sign out and sign back in.
2. On "What's on", search for `jazz`, pick the **Theatre** chip, then open **Dates and prices** and set a price range.
3. Book 2 tickets for an event. The seats-left number drops by 2.
4. Try booking more tickets than are left. The stepper stops at the limit, and the API refuses with "Only N seats are left for this event".
5. The sample "Late Night Open Mic" has 0 seats, so its button reads **Sold out** and is disabled.
6. On "My bookings", cancel a booking. It moves to the history column and its seats go back on sale.
7. Sign in as the admin. Add an event, try reusing an existing code (you'll see the duplicate-code error), add seats, edit and delete.

### Try the API with curl

```bash
# sign in and keep the token
TOKEN=$(curl -s -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@gatepass.local","password":"Admin@12345"}' | node -pe "JSON.parse(require('fs').readFileSync(0)).token")

curl -s http://localhost:4000/api/events -H "Authorization: Bearer $TOKEN"
curl -s "http://localhost:4000/api/events/search?category=concert&maxPrice=1000" -H "Authorization: Bearer $TOKEN"
curl -s -X POST http://localhost:4000/api/events/1/book -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -d '{"tickets":2}'
curl -s http://localhost:4000/api/bookings/me -H "Authorization: Bearer $TOKEN"
```

---

## API reference

All routes except register, login and health need `Authorization: Bearer <token>`.
Errors always look like `{ "error": { "code": "...", "message": "...", "details": { "field": ["..."] } } }`.

| Method | Path | Who | Body / query | Success |
|---|---|---|---|---|
| GET | `/api/health` | anyone | | `200 { status }` |
| POST | `/api/auth/register` | anyone | `{ name, email, password }` | `201 { token, user }` |
| POST | `/api/auth/login` | anyone | `{ email, password }` | `200 { token, user }` |
| GET | `/api/auth/me` | signed in | | `200 { user }` |
| GET | `/api/events` | signed in | `?includePast=true` (admins only) | `200 { events }` upcoming, soonest first |
| GET | `/api/events/search` | signed in | `q, name, venue, category, from, to, minPrice, maxPrice` | `200 { events }` |
| GET | `/api/events/:id` | signed in | | `200 { event }` |
| POST | `/api/events` | admin | `{ code, name, venue, category, startsAt, price, seatsAvailable, description? }` | `201 { event }` |
| PUT | `/api/events/:id` | admin | any subset of the fields above | `200 { event }` |
| DELETE | `/api/events/:id` | admin | | `204` |
| POST | `/api/events/:id/add-seats` | admin | `{ seats }` | `200 { event }` |
| POST | `/api/events/:id/book` | signed in | `{ tickets }` | `201 { booking }` |
| GET | `/api/bookings/me` | signed in | | `200 { bookings }` newest first |
| POST | `/api/bookings/:id/cancel` | booking owner | | `200 { booking }` |

- `category` is one of `concert, conference, sports, theatre, comedy, workshop, festival, other`.
- `startsAt`, `from` and `to` are ISO 8601 date-times with a timezone, e.g. `2027-02-01T19:30:00+05:30`.
- `price` is in rupees with up to two decimals. It is stored as whole paise so totals are always exact.

Status codes: `400` invalid input, `401` not signed in, `403` not allowed, `404` not found, `409` the request conflicts with a business rule (duplicate code, not enough seats, already cancelled, event started).

---

## Business rules and where they live

| Rule from the brief | Enforced in | Tested in |
|---|---|---|
| Event codes are unique, on create and update | `EventService.assertCodeFree` plus a `UNIQUE COLLATE NOCASE` column | `events.test.ts` |
| Tickets are a whole number of at least 1 and no more than the seats left; seats don't change on a bad request | `bookSchema` (Zod) + `EventRepository.takeSeats`, which only subtracts when enough seats remain, inside a transaction | `bookings.test.ts` |
| Events that have started can't be booked | `BookingService.book` | `bookings.test.ts` |
| Each booking stores user, event, tickets, total price at booking time, booked-at and status | `bookings` table and `BookingRepository.create` (unit and total price saved in paise) | `bookings.test.ts` |
| Only the booker can cancel, only before the event starts, never twice, and the seats come back | `BookingService.cancel` (one transaction) | `bookings.test.ts` |

Two choices that go beyond the brief:

- **Admins can't create or move an event into the past**, because nobody could book it.
- **Deleting an event deletes its bookings** (`ON DELETE CASCADE`). The confirm step in the admin UI says so.

---

## Design notes

The look is a dark night out: a near-black page like a venue with the house lights down, real event photographs on every card, and one bright lime colour for whatever you act on (Search, Book, Confirm). Coral is the only warning colour, used for few seats left, delete and errors.

How the direction was chosen:

- **ui-ux-pro-max** design-system search for an event ticketing app recommended a dark ground, a bold, uneven layout, green for available and red for sold out, condensed poster type for events, and a staggered list motion.
- **taste-skill** dealt the "Soot and lime" palette and Geist for body text. It also set the motion rules: buttons step up on hover and press in on click, cards lift 2px, photos zoom slightly inside their frame, link underlines draw in, and the hero enters once on load.
- **real-website** rules: no purple, no gradient text, no emoji icons, no invented reviews or stats, every state (loading, empty, error, success) designed, WCAG AA contrast and 44px tap targets.

| Token | Hex | Used for |
|---|---|---|
| `night` | `#0F0F0F` | page background |
| `surface` / `raised` | `#181818` / `#222222` | cards, panels, active nav |
| `line` / `line-strong` | `#2C2C2C` / `#474747` | borders |
| `ink` | `#F4F4EF` | text |
| `ink-soft` / `ink-faint` | `#B9B9B1` / `#8F8F88` | secondary text (both pass AA on night) |
| `lime` | `#DAFA9C` | primary buttons, date tabs, confirmed tickets, focus ring |
| `coral` | `#FF8466` | few seats left, delete, errors |

Fonts (Google Fonts): **Barlow Condensed** 700 to 800 for page titles, prices and dates, set uppercase like a gig poster. **Geist** for everything you read and **Geist Mono** for codes and small labels.

Layout: on desktop, filters sit in a sticky sidebar next to a two-column grid of event cards. On phones the filters fold behind a Filters button, the category chips scroll sideways, and the cards stack one per row with full-size Book buttons.

Motion: the hero rises in once on load, and a booking confirmation prints out as a lime ticket with a barcode. Both are switched off for people who set "reduce motion".

Photographs are Unsplash stand-ins, one per category, because events don't have their own image field yet (`frontend/src/lib/photos.ts`). The sign-in page uses an Unsplash concert photo too. Replace them with the organisers' own pictures when the API supports it.

---

## Deploying (optional)

- **API on Render:** New → Web Service → root directory `backend`, build `npm install && npm run build`, start `npm run seed && npm start`. Set `NODE_ENV=production`, `JWT_SECRET`, `CLIENT_ORIGIN` (your Vercel URL) and `DATABASE_FILE=/var/data/gatepass.db`. Add a persistent disk mounted at `/var/data`, otherwise SQLite data is wiped on every deploy.
- **Frontend on Vercel:** import the repo with root directory `frontend`, set `VITE_API_URL` to the Render URL and deploy. `frontend/vercel.json` already sends every route to `index.html`, so page refreshes work.

---

## My AI Usage

### Tools used

- **Claude Code** (Anthropic's command-line coding agent, model Claude Opus 5.5), run in a terminal on the project folder.

### How it was used

- **Reading the brief:** Claude was given the assessment PDF and asked to build the whole project from it, with "Built by Astha Kumari" in the footer and a README covering setup and testing. https://www.occazi.in/ was given as a reference for an events site.
- **Backend tests first:** Claude wrote the API test suite (auth, events, search, bookings, cancellation) from the business rules before any implementation. The suite was run and failed (red), then the implementation was written until every test passed (green).
- **Backend code:** Claude wrote the Express app, the repository and service layers, the SQLite schema and the Zod validation.
- **Frontend:** Claude built the pages and then wrote the component tests. The frontend was not built test-first. The first design looked like a generic AI-made page, so it was redone using the ui-ux-pro-max, taste-skill and real-website design skills, which produced the current dark and lime theme.
- **Checking the work:** Claude ran both test suites, type-checked and built both apps, and took the screenshots in headless Chrome. It fixed sideways-scroll bugs on phones found in those screenshots and checked the layout at 320, 390, 768 and 1024px.
- **Docs:** this README and `docs/TEST_REPORT.md`.

Every commit where AI helped carries a `Co-authored-by: Claude <noreply@anthropic.com>` trailer.

### Reflection

_[Reflection to be written by Astha: what AI sped up, where the code had to be read closely or changed, what she would do differently, and how she made sure she understands every part.]_

### Chat history

The full, unedited AI chat history is in [`prompts/`](prompts/), as Claude Code saved it. Only credentials, personal details and local file paths are redacted.

---

Built by **Astha Kumari**.
