# Gatepass - Event Ticket Booking System

Gatepass is a web app for booking event tickets. Users can find concerts, plays, matches and workshops, book seats, and cancel before the event starts. Admins manage the events.

Built for the Incubyte **TDD Kata: Event Ticket Booking System**.

By **Astha Kumari**

## Features

**Users**
- Register and sign in
- See upcoming events
- Search and filter by category, date and price
- Book tickets
- View and cancel bookings

**Admins**
- Add, edit and delete events
- Add more seats to an event

## Tech used

- **Frontend:** React, Tailwind CSS, Vite
- **Backend:** Node.js, Express
- **Database:** SQLite
- **Login:** JWT and bcrypt

## How to run

You need Node.js 22.13 or newer.

**1. Download and install**

```bash
git clone https://github.com/AsthaPal/gatepass-event-ticket-booking.git
cd gatepass-event-ticket-booking
npm run install:all
```

**2. Create the settings file**

```bash
cp backend/.env.example backend/.env
```

Open `backend/.env` and change `JWT_SECRET` to any long random text.

**3. Add the admin account and sample events**

```bash
npm run seed
```

**4. Start the app**

```bash
npm run dev
```

Open http://localhost:5173 in your browser.

**Admin login:** `admin@gatepass.local` / `Admin@12345`

To use the app as a normal user, register a new account.

## Folders

```
backend/src/
  routes/          API endpoints
  services/        booking, event and login rules
  repositories/    database queries
frontend/src/
  pages/           main screens
  components/      reusable parts of the screens
  lib/             API calls and helper functions
```

## Main API routes

| Method | Route | What it does |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Sign in |
| GET | `/api/events` | List upcoming events |
| GET | `/api/events/search` | Search and filter events |
| POST | `/api/events` | Add an event (admin) |
| PUT | `/api/events/:id` | Edit an event (admin) |
| DELETE | `/api/events/:id` | Delete an event (admin) |
| POST | `/api/events/:id/add-seats` | Add seats (admin) |
| POST | `/api/events/:id/book` | Book tickets |
| GET | `/api/bookings/me` | See my bookings |
| POST | `/api/bookings/:id/cancel` | Cancel a booking |

## Booking rules

- You can't book more tickets than the seats left.
- You can't book an event that has already started.
- You can only cancel your own booking, and only before the event starts.
- Cancelled seats go back on sale.
- Every event code must be unique.

## AI usage

I used Claude Code, an AI coding tool, for this project. It wrote the backend, frontend and this README, and later converted the code from TypeScript to JavaScript. The first version had automated tests, which were removed during that change.
