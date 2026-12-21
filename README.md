# Gatepass · Event Ticket Booking System

Gatepass is a full-stack web app for booking seats at concerts, plays, matches, conferences and workshops.
People sign up, browse upcoming events, filter them by date, price or category, book tickets, and cancel before the event starts if their plans change.
Admins add events, edit them, top up seats and remove events that are called off.

It was built for the Incubyte **TDD Kata: Event Ticket Booking System**.

By **Astha Kumari**

---

## Contents

1. [Tech stack](#tech-stack)
2. [Features](#features)
3. [How it works](#how-it-works)
4. [Project structure](#project-structure)
5. [Run it locally](#run-it-locally)
6. [API reference](#api-reference)
7. [Business rules and where they live](#business-rules-and-where-they-live)
8. [Design](#design)
9. [Deploying (optional)](#deploying-optional)
10. [My AI Usage](#my-ai-usage)

---

## Tech stack

The whole project is plain JavaScript (ES modules).

| Part | Built with |
|---|---|
| Backend | Node.js, Express 5, SQLite through Node's built-in `node:sqlite` |
| Login | JSON Web Tokens, passwords hashed with bcrypt |
| Input validation | Zod |
| Frontend | React 19, React Router, Tailwind CSS 4, Vite |

---

## Features

**Everyone**
- Register and sign in. The session token is kept in `localStorage` and checked again on page load.
- "What's on": every upcoming event, soonest first.
- Search by event name, venue or code, and filter by category, date range and price range. The price filter needs both a minimum and a maximum.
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

## How it works

The project is two apps. The **frontend** is a React single-page app that runs in the browser. The **backend** is an Express API that owns the data and enforces every rule. They talk over JSON.

**Signing in.** The API checks the password against its bcrypt hash and returns a signed token. The frontend stores the token and sends it with every request. The API looks the user up again each time, so a role change or a deleted account takes effect at once. If the token has expired, the API answers `401` and the frontend signs the user out.

**Booking tickets.** When someone books 2 tickets for an event:

1. The route checks that `tickets` is a whole number of at least 1.
2. `BookingService` opens a database transaction and loads the event.
3. If the event has already started, the booking is refused.
4. The seats are subtracted in a single SQL statement that only runs if enough are left, so two people can never get the same seat.
5. The booking is saved with the price at that moment, so a later price change doesn't affect it.
6. If any step fails, the whole transaction is rolled back and the seat count stays as it was.

**Cancelling.** Only the person who booked can cancel, and only before the event starts. The booking is marked as cancelled and its seats go back on sale in the same transaction.

**Money.** The API sends and receives prices in rupees but stores them as whole paise, so totals are always exact.

### Backend layers

| Layer | Job |
|---|---|
| Routes | Read the request, validate it, call a service, send JSON |
| Services | Hold the business rules |
| Repositories | Hold the SQL |

Each class receives what it needs (database, clock, other classes) through its constructor. `app.js` puts them together.

### Database tables

| Table | Stores |
|---|---|
| `users` | name, email, password hash, role (`user` or `admin`) |
| `events` | code, name, venue, category, start time, price, seats available, description |
| `bookings` | user, event, tickets, unit and total price, status, booked and cancelled times |

---

## Project structure

```
.
├── backend/                  Express + SQLite API
│   └── src/
│       ├── server.js         starts the server
│       ├── app.js            builds the Express app
│       ├── seed.js           creates the admin account and sample events
│       ├── config.js         reads backend/.env
│       ├── clock.js          the current time, passed into services
│       ├── money.js          rupees <-> paise
│       ├── errors.js         HTTP errors (400/401/403/404/409)
│       ├── validation.js     Zod schemas for every request
│       ├── domain.js         list of event categories
│       ├── db/database.js    schema, connection, transactions
│       ├── repositories/     SQL for users, events and bookings
│       ├── services/         rules for auth, events and bookings
│       ├── routes/           API endpoints
│       └── middleware/       login check, admin check, error handler
├── frontend/                 React app
│   └── src/
│       ├── main.jsx          entry point
│       ├── App.jsx           page routes
│       ├── pages/            EventsPage, BookingsPage, AdminPage, AuthPage
│       ├── components/       EventStub, BookingDialog, EventForm, Layout, ...
│       └── lib/              API client, login state, formatting, photos
└── package.json              scripts that run both apps together
```

---

## Run it locally

### 1. What you need

- **Node.js 22.13 or newer**. Check with `node -v`.
- **npm** (comes with Node).
- **Git**.

There is no database server to install. The data lives in one file, `backend/data/gatepass.db`, created on first run.

### 2. Get the code and install

```bash
git clone https://github.com/AsthaPal/gatepass-event-ticket-booking.git
cd gatepass-event-ticket-booking
npm run install:all        # installs the root, backend/ and frontend/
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

```bash
cd ..                      # back to the project root
npm run dev
```

This starts the API on http://localhost:4000 and the web app on http://localhost:5173. Ctrl+C stops both. To run them separately, use `npm run dev` inside `backend/` and `frontend/` in two terminals.

Open **http://localhost:5173**. In development Vite forwards every `/api` request to port 4000, so the frontend needs no `.env`.

### 6. Accounts to use

- **Admin:** `admin@gatepass.local` / `Admin@12345` (or whatever you put in `.env`)
- **Regular user:** register one from the sign-up page.

To make another existing user an admin, put their email in `ADMIN_EMAIL` and run `npm run seed` again.

### Production

```bash
npm start --prefix backend       # the API runs straight from src/, no build step
npm run build --prefix frontend  # static files in frontend/dist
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

| Rule | Enforced in |
|---|---|
| Event codes are unique, on create and update | `EventService.assertCodeFree` plus a `UNIQUE` column that ignores case |
| Tickets are a whole number of at least 1 and no more than the seats left | `bookSchema` and `EventRepository.takeSeats` |
| Events that have started can't be booked | `BookingService.book` |
| Each booking stores user, event, tickets, price at booking time, booked-at and status | `BookingRepository.create` |
| Only the booker can cancel, only before the event starts, never twice, and the seats come back | `BookingService.cancel` |
| Events can't be created in the past or moved there | `EventService.assertInFuture` |
| Deleting an event deletes its bookings | `ON DELETE CASCADE` on the `bookings` table |

---

## Design

The look is a dark night out: a near-black page like a venue with the house lights down, event photographs on every card, and one bright lime colour for whatever you act on (Search, Book, Confirm). Coral is the only warning colour, used for few seats left, delete and errors.

| Token | Hex | Used for |
|---|---|---|
| `night` | `#0F0F0F` | page background |
| `surface` / `raised` | `#181818` / `#222222` | cards, panels, active nav |
| `line` / `line-strong` | `#2C2C2C` / `#474747` | borders |
| `ink` | `#F4F4EF` | text |
| `ink-soft` / `ink-faint` | `#B9B9B1` / `#8F8F88` | secondary text (both pass AA on night) |
| `lime` | `#DAFA9C` | primary buttons, date tabs, confirmed tickets, focus ring |
| `coral` | `#FF8466` | few seats left, delete, errors |

**Fonts:** Barlow Condensed for titles, prices and dates, Geist for everything you read, Geist Mono for codes and small labels.

**Layout:** on desktop, filters sit in a sidebar next to a grid of event cards. On phones the filters fold behind a Filters button and the cards stack one per row.

**Photographs:** these are Unsplash stand-ins, one per category, because events don't have their own image field yet (`frontend/src/lib/photos.js`).

---

## Deploying (optional)

- **API on Render:** New → Web Service → root directory `backend`, build `npm install`, start `npm run seed && npm start`. Set `NODE_ENV=production`, `JWT_SECRET`, `CLIENT_ORIGIN` (your Vercel URL) and `DATABASE_FILE=/var/data/gatepass.db`. Add a persistent disk mounted at `/var/data`, otherwise SQLite data is wiped on every deploy.
- **Frontend on Vercel:** import the repo with root directory `frontend`, set `VITE_API_URL` to the Render URL and deploy. `frontend/vercel.json` already sends every route to `index.html`, so page refreshes work.

---

## My AI Usage

**Tool used:** Claude Code (Anthropic's coding agent).

- **Backend and frontend:** Claude wrote the Express API, the database schema and the React pages from the assessment brief.
- **Design:** the first version looked generic, so it was redone with design skills, which produced the current dark and lime theme.
- **JavaScript version:** the project was first written in TypeScript with automated tests. Claude converted it to JavaScript, and the test suites were then removed.
- **Docs:** this README.

### Reflection

_[Reflection to be written by Astha: what AI sped up, where the code had to be read closely or changed, what she would do differently, and how she made sure she understands every part.]_

---

By **Astha Kumari**
