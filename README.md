# EventSaarthi

Full-stack event services marketplace with three dynamic role-based dashboards (**Customer**, **Multi-Type Vendor**, and **Admin**), real-time messaging/notifications (Socket.IO), and MongoDB persistence.

## Project Structure

```text
eventsaarthi/
├── backend/                  # Express + MongoDB + Socket.IO API (/api/v1)
│   ├── src/
│   │   ├── app.js            # Express app, security middleware, v1 route mounts
│   │   ├── server.js         # HTTP server + Socket.IO initialization
│   │   ├── config/           # Environment loader, MongoDB connection, CORS, Cloudinary
│   │   ├── middlewares/      # JWT auth, RBAC, Zod validation, error handling
│   │   ├── modules/          # Domain modules (auth, users, vendors, workspaces, catalog, enquiries, quotes, bookings, payments, messages, notifications, reviews, uploads, admin)
│   │   ├── scripts/seed.js   # Development seed script
│   │   └── utils/            # ApiError, ApiResponse, asyncHandler
│   └── tests/                # Vitest + Supertest integration test suite
└── frontend/                 # React + Vite + Tailwind CSS SPA
    └── src/
        ├── components/       # Shared UI & real-time messaging components
        ├── constants/        # Roles, vendor professions, status styles
        ├── context/          # AuthContext with JWT access + refresh token flow
        ├── pages/            # Public marketplace + Customer, Vendor, Admin dashboards
        ├── services/         # Modular Axios API clients (/api/v1)
        └── utils/            # Currency, date, error & payload formatters
```

## Documentation

- **MongoDB Atlas Database Structure & Schema Guide:** [DATABASE_README.md](./DATABASE_README.md)

## Run Locally

1. Ensure MongoDB is running locally (`mongodb://127.0.0.1:27017/eventsaarthi`) or set `MONGODB_URI` in `backend/.env` (copy from `backend/.env.example`).
2. Install dependencies:
   - `cd backend && npm install`
   - `cd frontend && npm install`
3. Seed sample accounts and vendors (optional, development only):
   - `cd backend && npm run seed`
4. Start both servers in separate terminals:
   - Terminal 1: `cd backend && npm run dev` (listens on port `5001`)
   - Terminal 2: `cd frontend && npm run dev` (Vite proxies `/api` and `/socket.io` to `http://localhost:5001`)

## Seeded Accounts (Password: `Password123!`)

- **Admin:** `admin@eventsaarthi.com`
- **Customer:** `customer@eventsaarthi.com`
- **Vendors:** `vendor@eventsaarthi.com` (multi-profession: Photographer + Decorator), `vendor.delhi@eventsaarthi.com`, `vendor.mumbai@eventsaarthi.com`, `vendor.jaipur@eventsaarthi.com`
