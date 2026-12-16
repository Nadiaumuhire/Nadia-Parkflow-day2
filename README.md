# ParkFlow

ParkFlow is a React parking-management portal backed by an Express API and MySQL. The database setup and development seed are included in `database/schema.sql` and `database/seed.sql`.

## Requirements

- Node.js 18 or newer
- MySQL
- The ParkFlow tables created from `database/schema.sql`: `roles`, `users`, `parking_floors`, `parking_slots`, `vehicles`, `pricing_rules`, `parking_sessions`, `payments`, and `audit_logs`

## Local setup

In PowerShell, copy the example environment file and edit the local copy:

```powershell
Copy-Item .env.example .env
```

Set `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD` for your local MySQL account. Replace `JWT_SECRET` with a random string of at least 32 characters. Keep `.env` private; it is ignored by Git.

Install dependencies:

```powershell
npm install
```

Create the database schema and development records:

```powershell
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

The development seed uses MySQL and bcrypt password hashing. It creates one account for each role; every development account uses `ParkFlow123!`. Change or remove these accounts before deployment.

Run the API and frontend in separate terminals:

```powershell
npm run server
npm run dev
```

Open `http://localhost:5173`. Check the database connection at `http://localhost:3001/api/health`; a successful response is `{"status":"ok","database":"connected"}`.

ParkFlow authenticates against active accounts already in the `users` table. Existing bcrypt password hashes are verified; a legacy plaintext password is replaced with a bcrypt hash after that user's successful sign-in. There are no hard-coded demo accounts.

## Main API

- `GET /api/health` — database connectivity
- `GET /api/auth/roles`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`
- `GET /api/dashboard`, `GET /api/reports`, `GET /api/sessions`
- `POST /api/sessions` — register a vehicle and occupy its slot atomically
- `GET /api/sessions/:id/quote`, `POST /api/sessions/:id/checkout`
- `POST /api/payments/:id/confirm` — confirm the simulated mobile-money payment
- `GET/POST/PATCH /api/floors`, `GET/POST/PATCH /api/slots`
- `GET/POST /api/users`, `PATCH /api/users/:id/status`
- `GET /api/payments`, `GET /api/audit-logs`

Authorized staff can record cash payments or simulated Mobile Money payments. Cash payments are recorded as successful and complete the session immediately. Mobile Money payments remain pending until an authorized user confirms success or marks the simulated attempt failed. Failed payments leave the session active and its space occupied so payment can be retried. A parking space is released only after successful payment.

## Railway deployment

The Express API serves the built React app in production, so one Railway web service can host both. Add a Railway MySQL service in the same project and deploy this repository's `day2-backend` branch.

Set the web service build command to `npm ci --include=dev && npm run build`, the pre-deploy command to `npm run db:setup:railway`, and the start command to `npm run server`. Add these variables to the web service, using Railway variable references to the MySQL service (named `MySQL` here):

```text
NODE_ENV=production
DB_HOST=${{MySQL.MYSQLHOST}}
DB_PORT=${{MySQL.MYSQLPORT}}
DB_NAME=parkflow
DB_USER=${{MySQL.MYSQLUSER}}
DB_PASSWORD=${{MySQL.MYSQLPASSWORD}}
JWT_SECRET=<a private random value of at least 32 characters>
CLIENT_ORIGIN=https://<your-Railway-public-domain>
INITIAL_OWNER_NAME=<your owner display name>
INITIAL_OWNER_EMAIL=<your owner email>
INITIAL_OWNER_PASSWORD=<a private password of at least 12 characters>
```

Use Railway's generated service port as the public target port. The pre-deploy command creates the `parkflow` database, applies `database/schema.sql`, and inserts non-sensitive base roles, floors, slots, and pricing rules from `database/production-seed.sql`. It deliberately does not copy local records or create shared demo accounts. On first startup, the app creates an owner only if the users table is empty; remove the three `INITIAL_OWNER_*` variables after that deploy succeeds. Never use the development `database/seed.sql` unchanged for a public deployment. If vehicle photos should persist across deployments, attach a Railway volume mounted at `/app/uploads`.

## Development checks

```powershell
npm run lint
npm test
npm run build
```
