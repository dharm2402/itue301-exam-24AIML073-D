# MediSlot

MediSlot is a React + Express clinic appointment booking application using MongoDB and Mongoose.

## MongoDB and environment setup

1. Install Node.js 20 or newer and start a local MongoDB server, or create a MongoDB Atlas database.
2. From the project root, run `npm install`.
3. Copy `.env.example` to `.env`. Set `MONGO_URI` to your database connection string and replace `JWT_SECRET` with a private random secret of at least 32 characters. Keep `.env` out of Git.
4. `VITE_API_URL` defaults to `http://localhost:5001/api/v1`. Set `CLIENT_ORIGIN` to your frontend origin if using a non-default Vite port.

## Run the application

Open two terminals in the project root:

```sh
npm run dev:server
```

```sh
npm run dev
```

Open the Vite URL (normally `http://localhost:5173`). The API is at `http://localhost:5001/api/v1`; check `/api/v1/health` to see whether MongoDB is connected. The signup page creates patient accounts. Public registration always assigns the patient role. To create a doctor login and profile, set `DOCTOR_NAME`, `DOCTOR_EMAIL`, `DOCTOR_PASSWORD`, `DOCTOR_PHONE`, `DOCTOR_SPECIALIZATION`, and `DOCTOR_FEE` in local `.env`, then run `npm run seed:doctor`. This script inserts a doctor-role user and profile directly into MongoDB. For admin performance metrics, create an admin using the separate `npm run seed:admin` setup.

To run the API without the watcher, use `npm start`.

## API

The REST API uses JWT authentication with a one-hour expiry, bcrypt password hashing, role authorization, request logging, schema validation, doctor-list caching, and asynchronous appointment events.

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/v1/auth/register` | Public; always creates a patient |
| POST | `/api/v1/auth/login` | Public |
| GET | `/api/v1/doctors` | Public |
| PATCH | `/api/v1/doctors/:id` | Owning doctor |
| POST | `/api/v1/appointments` | Patient |
| GET | `/api/v1/appointments/my` | Patient |
| PATCH | `/api/v1/appointments/:id/cancel` | Owning patient |
| GET | `/api/v1/appointments/doctor` | Doctor |
| PATCH | `/api/v1/appointments/:id/status` | Doctor; next status only |
| GET | `/api/v1/admin/performance` | Admin |

Send a JWT using the Bearer authorization scheme for protected endpoints. Errors have the JSON shape `{ "success": false, "message": "..." }`; successful data responses have the shape `{ "success": true, "data": ... }`. Appointment creation validates the complete request before authentication or database queries. For manual testing, import the endpoint list into Postman or Thunder Client, register two patients and a doctor, then try cancelling the other patient's appointment (403) and sending malformed appointment input without authentication (400).

## Richardson Maturity Model

The API reaches **Level 2**: resources have distinct URI paths and use HTTP methods and status codes to represent operations and outcomes.
It does not reach Level 3 because responses do not include hypermedia links that guide clients to related actions.

## Frontend build

Run `npm run build` to create the production frontend in `dist/`. `React.lazy` keeps the Doctor Panel in a separate chunk that is requested only when the `/doctor` route is opened.

### Lazy-loading bundle measurements

Measured with `npm run build` on the same source, first without the lazy import and then with `React.lazy` restored:

| Build | Main JavaScript bundle | Doctor Panel chunk |
|---|---:|---:|
| Before lazy loading | 200.25 kB (64.88 kB gzip) | Included in main bundle |
| After lazy loading | 201.13 kB (65.34 kB gzip) | 0.56 kB (0.31 kB gzip), separate |

This Doctor Panel is only a small placeholder, so the main bundle does not shrink in this measurement; the result verifies code splitting and deferred loading rather than a meaningful size reduction. The successful production build emitted a separate `DoctorPanel-*.js` chunk. For the required submission screenshots, capture the `npm run build` output, then open browser DevTools **Network**, select **Slow 3G**, load a non-doctor route, and capture the Network tab after navigating to `/doctor` when the DoctorPanel chunk request appears.
