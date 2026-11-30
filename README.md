# EventSaarthi

Capstone starter project with a React frontend and a Node.js/Express backend backed by MongoDB.

## Run locally

1. To enable MongoDB, copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI` to your MongoDB connection string. The backend can also start without MongoDB configured.
2. Install dependencies in both `frontend` and `backend` with `npm install`.
3. Start MongoDB, then run `npm run dev` in `backend`.
4. In a separate terminal, run `npm run dev` in `frontend`.

The backend defaults to port 5001 to avoid macOS services that commonly occupy port 5000. The frontend is served by Vite and proxies `/api` requests to the backend on port 5001. To change the backend port, set `PORT` in `backend/.env` and update the proxy target in `frontend/vite.config.js` to match.
