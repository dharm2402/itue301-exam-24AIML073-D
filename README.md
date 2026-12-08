# MediSlot

MediSlot is the React frontend for the ITUE301 Set B clinic appointment booking system.

## Frontend setup

1. Install Node.js 20 or newer.
2. From the project root, run `npm install`.
3. Copy `.env.example` to `.env` and set `VITE_API_BASE_URL` to the backend API base URL. The default is `http://localhost:5000/api/v1`.
4. Start the development server with `npm run dev`, then open the URL printed by Vite.

The frontend expects the Express API to provide `POST /auth/login`, `GET /doctors`, `POST /appointments`, `GET /appointments/my`, `PATCH /appointments/:appointmentNo/cancel`, and `GET /doctor/appointments`. Requests other than login include the stored JWT as a Bearer token.

## Frontend build

Run `npm run build` to create the production frontend in `dist/`. The Doctor Panel is lazy-loaded and should be emitted as a separate JavaScript chunk.

## Backend and MongoDB

The backend and MongoDB setup are not part of this frontend implementation. Configure the Express API using its `.env.example`; do not commit real credentials.
