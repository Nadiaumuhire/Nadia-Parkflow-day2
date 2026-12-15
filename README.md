# ParkFlow – Parking Management Portal (Day 1 Frontend)

React + Vite implementation of the approved ParkFlow UI/UX design. HTML5, CSS3, JavaScript and React only; data is mock data held in React state (no backend or database).

## Run
```
npm install
cp .env.example .env
npm run dev      # development
npm run lint     # ESLint
npm test         # Vitest
npm run build    # production build
```

## Demo accounts (password `Park@1234`)
| Role | Email | Phone |
|---|---|---|
| Owner | owner@parkflow.rw | 0788000001 |
| Manager | manager@parkflow.rw | 0788000002 |
| Attendant | nadia@parkflow.rw | 0788000003 |
| Cashier | cashier@parkflow.rw | 0788000004 |

Role-aware menu: Attendant = all operations; Cashier = Dashboard, Vehicle records, Process exit; Manager/Owner = everything plus Reports.

## Features
Login (show/hide password, validation, simulated logout) · Dashboard (live stats, chart, activity) · Register vehicle (validation, duplicate and occupied-slot prevention, photo preview/removal, entry ticket) · Parking management (24 slots, All/Available/Occupied filter) · Vehicle records (search, status) · Process exit · Reports (date and lot filters, summary cards, search, CSV export) · Responsive layout · PWA manifest.

## Structure
`src/components` shared UI · `src/pages` screens · `src/context` state · `src/utils.js` helpers (tested) · `src/data.js` mock data.

## Git
Branch `day1-frontend`; GitHub Actions runs lint, tests and build (`.github/workflows/ci.yml`).

## Testing evidence
Manual checklist: login errors, stats update after registration, slot filters, duplicate plate, occupied slot blocked, photo preview/remove, session search, report filters, CSV export, 360/768/1280px layouts. Automated: `src/utils.test.js`.
