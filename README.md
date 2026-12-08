# MediSlot

MediSlot is a React + Express clinic appointment booking application using MongoDB and Mongoose.

## MongoDB and environment setup

1. Install Node.js 20 or newer and start a local MongoDB server, or create a MongoDB Atlas database.
2. From the project root, run `npm install`.
3. Copy `.env.example` to `.env`. Set `MONGO_URI` to your database connection string and replace `JWT_SECRET` with a private random secret of at least 32 characters. Keep `.env` out of Git.
4. `VITE_API_URL` defaults to `http://localhost:5001/api/v1`. Set `CLIENT_ORIGIN` to the frontend origin if using a non-default Vite port.

## Run the application

Open two terminals in the project root:

```sh
npm run dev:server
```

```sh
npm run dev
```

Open the Vite URL (normally `http://localhost:5173`). The API is at `http://localhost:5001/api/v1`; check `/health` to see whether MongoDB is connected. The signup page creates patient accounts. The initial admin is created separately after adding `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_PHONE` to local `.env`, then running `npm run seed:admin`. Sign in as admin to create doctor accounts and their profiles via `POST /api/v1/doctors`.

The API includes JWT auth, bcrypt password hashing, role authorization, request logging, schema validation, doctor-list caching, asynchronous appointment events, and the core login, doctor, booking, cancellation, doctor-status and performance endpoints. Protected API routes require `Authorization: Bearer <token>`.

To run the API without the watcher, use `npm start`.

## Frontend build

Run `npm run build` to create the production frontend in `dist/`. `React.lazy` keeps the Doctor Panel in a separate chunk that is requested only when the `/doctor` route is opened.

### Lazy-loading bundle measurements

Measured with `npm run build` on the same source, first without the lazy import and then with `React.lazy` restored:

| Build | Main JavaScript bundle | Doctor Panel chunk |
|---|---:|---:|
| Before lazy loading | 200.25 kB (64.88 kB gzip) | Included in main bundle |
| After lazy loading | 201.13 kB (65.34 kB gzip) | 0.56 kB (0.31 kB gzip), separate |

This Doctor Panel is only a small placeholder, so the main bundle does not shrink in this measurement; the result verifies code splitting and deferred loading rather than a meaningful size reduction. The successful production build emitted a separate `DoctorPanel-*.js` chunk. For the required submission screenshots, capture the `npm run build` output, then open browser DevTools **Network**, select **Slow 3G**, load a non-doctor route, and capture the Network tab after navigating to `/doctor` when the DoctorPanel chunk request appears.

## API usage

Patient signup is `POST /api/v1/auth/register`; login is `POST /api/v1/auth/login`. Other API paths include `GET /api/v1/doctors`, `POST /api/v1/appointments`, `GET /api/v1/appointments/my`, `PATCH /api/v1/appointments/:id/cancel`, `GET /api/v1/appointments/doctor`, and `PATCH /api/v1/appointments/:id/status`. Admins can create doctors and inspect `GET /api/v1/admin/performance` for cache and async-event measurements.
