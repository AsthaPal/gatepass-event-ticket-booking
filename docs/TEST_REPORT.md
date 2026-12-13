# Test report

Generated on 12 Dec 2026 on Windows 11, Node 24.12, with `npm run test:coverage` in each app.
The full, unedited runner output (every test name plus the coverage table) is saved next to this file:

- [backend-test-output.txt](backend-test-output.txt)
- [frontend-test-output.txt](frontend-test-output.txt)

## Summary

| Suite | Test files | Tests | Result | Statements | Branches | Functions | Lines |
|---|---|---|---|---|---|---|---|
| Backend (Vitest + Supertest) | 6 | 96 | all passed | 97.59% | 95.45% | 97.89% | 98.33% |
| Frontend (Vitest + Testing Library) | 9 | 50 | all passed | 90.69% | 85.84% | 87.83% | 91.43% |

`server.ts`, `seed.ts` and `config.ts` (startup wiring only) and `main.tsx` are left out of coverage.

## What the backend tests cover

Each test builds a fresh app on an in-memory SQLite database and a fake clock, so time-based rules can be tested exactly.

| File | Covers |
|---|---|
| `auth.test.ts` | register, login, `/me`, duplicate email (409), field validation, wrong password vs unknown email give the same message, missing / tampered / orphaned tokens (401), bad JSON (400), unknown route (404) |
| `events.test.ts` | admin-only create / update / delete / add-seats (403 for users), unique event code on create and update (case-insensitive, 409), no events in the past, field validation, upcoming-only listing, `includePast` for admins |
| `search.test.ts` | name, venue, category, date range, price range, free-text `q`, combined filters, literal `%` and `_`, started events hidden, invalid ranges rejected |
| `bookings.test.ts` | seats go down by the ticket count, full booking record (user, event, tickets, unit and total price, booked-at, status), price locked at booking time, invalid ticket counts (0, -1, 1.5, "2", null) rejected with seats unchanged, more than available, sold out, started events, concurrent bookings never oversell, My Bookings, cancellation rules (owner only, not twice, not after start, seats returned) |
| `money.test.ts`, `clock.test.ts` | rupee / paise conversion without float drift, system clock |

## What the frontend tests cover

| File | Covers |
|---|---|
| `format.test.ts` | Book-button rules (sold out, started), cancel rules, Indian rupee formatting, seat labels |
| `api.test.ts` | query building, bearer token header, API errors with field details, network failure message |
| `EventStub.test.tsx` | event details, Book disabled when sold out or started |
| `BookingDialog.test.tsx` | ticket stepper limits, live total, booking request body, success and error states |
| `EventsPage.test.tsx` | listing, text search, category filter, filter validation errors, seat count drops after booking, offline error |
| `BookingsPage.test.tsx` | empty state, Cancel only where allowed, confirm-then-cancel, load error with retry |
| `AdminPage.test.tsx` | lists past events too, add seats, duplicate code error on the form, delete with confirmation |
| `AuthPage.test.tsx` | client-side field errors, sign-in flow, wrong credentials, duplicate email |
| `App.test.tsx` | route guards, admin-only page, saved session, expired token, sign out, footer credit, 404 page |
