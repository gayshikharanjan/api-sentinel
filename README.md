# API Sentinel

API Sentinel is a full-stack MERN application for monitoring API endpoints. It provides authentication, endpoint management, manual health checks, monitoring history, dashboard statistics, and a responsive Tailwind UI.

## Features

- Register and login with bcrypt password hashing and JWT authentication
- Protected API routes and per-user endpoint ownership
- Create, view, edit, delete, search, and filter endpoints by name, status, and method
- Manual HTTP health checks with response-time, status-code, timeout, and network-error reporting
- Exact expected-status matching or default 2xx health classification
- Safe handling for write-method endpoints
- SSRF and DNS rebinding protection with redirect revalidation
- Filterable monitoring history, dashboard totals, charts, activity, and failures
- Request validation, centralized API errors, and authentication rate limiting
- Light/dark themes and responsive navigation

## Stack

- Frontend: React 18, Vite 5, React Router 6, Axios, Tailwind CSS 3, Recharts, Lucide React
- Backend: Node 18+, Express 4, Mongoose 8, JWT, bcryptjs, express-validator
- Database: MongoDB
- Tests: Jest and Supertest

## Setup

Requirements:

- Node.js 18 or newer
- npm
- MongoDB running locally or a MongoDB Atlas connection string

Install all dependencies:

```powershell
npm run install:all
```

Create `server/.env` from `server/.env.example` and set a strong `JWT_SECRET`:

```powershell
Copy-Item server/.env.example server/.env
```

Set a strong, unique `JWT_SECRET` in `server/.env` before starting the backend. The remaining server settings are documented in `server/.env.example`; `MONGODB_URI` defaults to `mongodb://127.0.0.1:27017/api-sentinel`.

| Variable | Purpose |
|---|---|
| `NODE_ENV` | Runtime environment |
| `PORT` | Backend HTTP port (default `5000`) |
| `CLIENT_URL` | Allowed frontend origin (default `http://localhost:5173`) |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Required signing secret for authentication tokens |
| `JWT_EXPIRES_IN` | JWT lifetime (default `7d`) |
| `BCRYPT_SALT_ROUNDS` | Password hashing cost (default `12`) |
| `MONITOR_TIMEOUT_MS` | Health-check timeout (default `5000`) |
| `MONITOR_MAX_REDIRECTS` | Maximum redirects per health check |

Start MongoDB, then run the backend and frontend in separate terminals:

```powershell
npm run dev:server
npm run dev:client
```

Open `http://localhost:5173`. The Vite development server proxies `/api` to `http://localhost:5000`.

## Scripts

| Command | Purpose |
|---|---|
| `npm run install:all` | Install frontend and backend dependencies |
| `npm run dev:server` | Run the API with Node watch mode |
| `npm run dev:client` | Run the Vite development server |
| `npm run start:server` | Start the API normally |
| `npm test` | Run backend Jest/Supertest tests |
| `npm run build` | Build the frontend |

## API Overview

| Area | Routes |
|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Endpoints | `POST/GET /api/endpoints`, `GET/PUT/DELETE /api/endpoints/:id` |
| Monitoring | `POST /api/monitor/:id`, `GET /api/monitor/history`, `GET /api/monitor/history/:endpointId` |
| Dashboard | `GET /api/dashboard/stats`, `GET /api/dashboard/activity`, `GET /api/dashboard/response-time-history` |
| Health | `GET /api/health` |

All endpoint, monitor, and dashboard routes require `Authorization: Bearer <token>`.

## Monitoring Safety

Write-method endpoints use a GET probe unless `allowWriteMethod` is explicitly enabled. Real write checks send no body and no credentials. URL syntax, DNS resolution, connection-time addresses, and every redirect destination are checked against private, loopback, link-local, documentation, multicast, and reserved ranges.

## Security Notes

- Use HTTPS and a strong random JWT secret in production.
- JWTs are stored in browser local storage in this MVP.
- Configure `CLIENT_URL` to the exact frontend origin.
- Configure MongoDB authentication and network restrictions for deployments.

## Testing

Run the backend suite:

```powershell
npm test
```


## Application Screenshots

### 1. Dashboard
![Dashboard](./screenshots/dashboard.png)

### 2. Endpoints
![Endpoints](./screenshots/endpoints.png)

### 3. Add Endpoint
![Add Endpoint](./screenshots/add-endpoint.png)

### 4. Monitoring History
![Monitoring History](./screenshots/monitoring-history.png)

