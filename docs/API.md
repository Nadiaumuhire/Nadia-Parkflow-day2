# ParkFlow API

Base URL: `http://localhost:3001/api`

The API uses an HTTP-only session cookie. Sign in first; subsequent browser requests send the cookie automatically.

## Authentication

| Method | Endpoint | Access | Request |
|---|---|---|---|
| GET | `/auth/roles` | Public | - |
| POST | `/auth/login` | Public | `{ "identifier": "owner@parkflow.local", "password": "ParkFlow123!", "roleId": 1 }` |
| GET | `/auth/me` | Authenticated | - |
| POST | `/auth/logout` | Public | - |

Roles: Parking Owner, Manager, Attendant, and Cashier.

## Facilities and slots

| Method | Endpoint | Access | Notes |
|---|---|---|---|
| GET | `/floors` | Authenticated | List parking facilities |
| POST | `/floors` | Owner/Manager | Create a facility |
| PATCH | `/floors/:id` | Owner/Manager | Update a facility |
| GET | `/slots` | Authenticated | List slots and occupancy |
| POST | `/slots` | Owner/Manager | Create a slot |
| PATCH | `/slots/:id` | Owner/Manager | Change a slot status |

## Parking sessions

Create a session with `multipart/form-data`: `plate`, `type`, `driverName`, `phone`, `slotId`, and optional `photo`.

| Method | Endpoint | Access | Notes |
|---|---|---|---|
| GET | `/sessions` | Authenticated | Optional `status`, `q`, `from`, `to`, `floorId` |
| POST | `/sessions` | Owner/Manager/Attendant | Atomically creates the vehicle session and occupies the slot |
| GET | `/sessions/:id/quote` | Owner/Manager/Cashier | Calculate the current fee |
| POST | `/sessions/:id/checkout` | Owner/Manager/Cashier | `{ "method": "CASH" }` or `{ "method": "MOBILE_MONEY", "transactionReference": "MM-123" }` |

## Payments and reports

| Method | Endpoint | Access | Notes |
|---|---|---|---|
| GET | `/payments` | Owner/Manager/Cashier | Successful, pending, and failed payments |
| GET | `/payments/:id/receipt` | Owner/Manager/Cashier | Generated payment receipt |
| POST | `/payments/:id/confirm` | Owner/Manager/Cashier | `{ "success": true }` |
| GET | `/dashboard` | Authenticated | Totals, availability, active sessions, and vehicles registered today |
| GET | `/reports` | Owner/Manager | Optional `from`, `to`, `floorId`, `q` |
| GET | `/audit-logs` | Owner/Manager | Important security and operation events |

## Consistent responses

Success responses use normal JSON status codes. Validation and authorization errors use:

```json
{ "error": "A human-readable message." }
```
