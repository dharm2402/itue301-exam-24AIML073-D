# MediSlot

MediSlot is a React + Express clinic appointment booking application using MongoDB and Mongoose.

## MongoDB and environment setup

1. Install Node.js 20 or newer and start a local MongoDB server, or create a MongoDB Atlas database.
2. From the project root, run `npm install`.
3. Copy `.env.example` to `.env`. Set `MONGO_URI` to your database connection string, replace `JWT_SECRET` with a private random secret of at least 32 characters, and set `DOCUMENT_ENCRYPTION_KEY` to a private 32-byte base64 key. Generate a key with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"`. Keep `.env` out of Git and back up the encryption key securely; losing it makes stored doctor documents unreadable.
4. `VITE_API_URL` defaults to `http://localhost:5001/api/v1`. Set `CLIENT_ORIGIN` to your frontend origin if using a non-default Vite port.

## Run the application

Open two terminals in the project root:

```sh
npm run dev:server
```

```sh
npm run dev
```

Open the Vite URL (normally `http://localhost:5173`). The API is at `http://localhost:5001/api/v1`; check `/api/v1/health` to see whether MongoDB is connected. Patient signup always assigns the patient role. Doctors can use `/doctor/register` to submit their contact details, license number, qualifications, specialization, fee, required legal consent, and license/identity/qualification documents. Applications start pending, and doctor sign-in is enabled only after an administrator approves the application. For an admin reviewer account, set `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_PHONE` in local `.env`, then run `npm run seed:admin`. To make clearly marked fictional specialists appear in the patient booking form, run `npm run seed:demo-doctors`.

To run the API without the watcher, use `npm start`.

## MongoDB schemas and booking rules

The `User`, `Doctor`, and `Appointment` Mongoose schemas all use timestamps. Patient phone numbers are ten digits; doctor fees range from ₹100–₹5,000. Appointment indexes cover doctor/date/time (unique for non-cancelled appointments) and patient/date (newest first). Booking validates an available doctor, checks for a non-cancelled clash, computes the fee on the server, and stores the date at UTC midnight. A duplicate doctor/date/time booking returns HTTP 409 and the booking form shows a popup asking the patient to choose another time. Patients can choose any hour and minute using AM/PM controls; times are stored as 24-hour `HH:mm` and displayed in 12-hour format. The doctor seed creates four fictional doctors, including one unavailable profile. The booking form gives a clinic-wide estimate of ₹500–₹5,000 (₹400–₹4,000 for video) and confirms the selected doctor's actual server-calculated fee after booking.

Validation evidence: submitting phone `123` returns HTTP 400 with `{"success":false,"message":"Validation failed.","errors":[{"field":"phone","message":"Path \`phone\` is invalid (123)."}]}`. Duplicate email returns HTTP 409.

## Cache response-time evidence

Local development measurements against `GET /api/v1/doctors` (client-observed HTTP request duration; each MISS followed a doctor availability update that invalidated the cache):

| Result | Request 1 | Request 2 | Request 3 | Average |
|---|---:|---:|---:|---:|
| MISS | 1.11 ms | 0.92 ms | 1.06 ms | 1.03 ms |
| HIT | 0.39 ms | 0.38 ms | 0.30 ms | 0.36 ms |

Interpretation: in this local run, cached HIT responses averaged 0.36 ms versus 1.03 ms for database-backed MISS responses.

## Asynchronous appointment reminder

The shared `EventEmitter` emits `appointment-booked` after the appointment save. Its reminder listener starts a simulated SMS reminder and waits two seconds without delaying the 201 response. Console evidence from a local run (same appointment number) shows the response log before reminder completion:

```text
[POST] [/api/v1/appointments] [201] [5.2 ms]
[REMINDER] done 2026-12-08T09:22:01.686Z appointment=MS1796721719682372572 doctor=doctor ... date=2026-12-09 time=09:00
```

## Scaling analysis (three backend instances)

Each instance has its own `node-cache`, so a doctor update on one leaves stale entries on the others; replace it with shared Redis caching and cross-instance invalidation.
An in-process EventEmitter reaches only the instance handling the booking; publish reminders to a shared durable queue (such as BullMQ/Redis or RabbitMQ) with an independent worker.
Two instances can both pass the clash query at once; enforce booking uniqueness atomically with the MongoDB compound unique index/transaction, mapping duplicate-key errors to 409.
Keep API instances stateless: shared cache, database-enforced invariants, and externalized jobs allow any instance behind the load balancer to handle each request.

## API

The REST API uses JWT authentication with a one-hour expiry, bcrypt password hashing, role authorization, request logging, schema validation, doctor-list caching, and asynchronous appointment events.

Doctor applications use `POST /api/v1/auth/doctor-register` as `multipart/form-data`. License number, qualifications, specialization, consultation fee, explicit legal consent, and license/identity/qualification files are mandatory. Each file must be a PDF, JPEG, or PNG no larger than 5 MB. Document content is encrypted in MongoDB with AES-256-GCM and only downloadable by an admin. Applications are stored as pending, are not listed for booking, and cannot sign in until an administrator reviews and approves them.

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/v1/auth/register` | Public; always creates a patient |
| POST | `/api/v1/auth/doctor-register` | Public; credentials and legal documents required |
| POST | `/api/v1/auth/login` | Public |
| GET | `/api/v1/doctors` | Public |
| PATCH | `/api/v1/doctors/:id` | Approved owning doctor |
| POST | `/api/v1/appointments` | Patient |
| GET | `/api/v1/appointments/my` | Patient |
| PATCH | `/api/v1/appointments/:id/cancel` | Owning patient |
| GET | `/api/v1/appointments/doctor` | Doctor |
| PATCH | `/api/v1/appointments/:id/status` | Doctor; next status only |
| GET | `/api/v1/admin/performance` | Admin |
| GET | `/api/v1/admin/doctor-applications` | Admin; pending applications |
| GET | `/api/v1/admin/doctor-applications/:applicationId/documents/:documentId` | Admin; private document download |
| PATCH | `/api/v1/admin/doctor-applications/:applicationId` | Admin; approve or reject |

Send a JWT using the Bearer authorization scheme for protected endpoints. Errors have the JSON shape `{ "success": false, "message": "..." }`; successful data responses have the shape `{ "success": true, "data": ... }`. Appointment creation validates the complete request before authentication or database queries. Doctor legal files are limited to PDF/JPEG/PNG, 5 MB each, stored in MongoDB, and only downloadable by an admin; doctor listings never expose legal application data. To verify a doctor application, create an admin with `npm run seed:admin`, then use Postman/Thunder Client to list pending applications, download each document, and PATCH the application status to `approved` or `rejected`. For manual API tests, register two patients and try cancelling the other patient's appointment (403) and sending malformed appointment input without authentication (400).

## Richardson Maturity Model

The API reaches **Level 2**: resources have distinct URI paths and use HTTP methods and status codes to represent operations and outcomes.
It does not reach Level 3 because responses do not include hypermedia links that guide clients to related actions.

## Frontend build

Run `npm run build` to create the production frontend in `dist/`. `React.lazy` keeps the Doctor Panel in a separate chunk that is requested only when the `/doctor` route is opened.

### Lazy-loading bundle measurements

Measured with `npm run build` on the same source, first without the lazy import and then with `React.lazy` restored:

| Build | Main JavaScript bundle | Doctor Panel chunk |
|---|---:|---:|
| Before lazy loading | 208.61 kB (66.54 kB gzip) | Included in main bundle |
| After lazy loading | 209.33 kB (66.98 kB gzip) | 0.56 kB (0.31 kB gzip), separate |

This Doctor Panel is only a small placeholder, so the main bundle does not shrink in this measurement; the result verifies code splitting and deferred loading rather than a meaningful size reduction. The successful production build emitted a separate `DoctorPanel-*.js` chunk. For the required submission screenshots, capture the `npm run build` output, then open browser DevTools **Network**, select **Slow 3G**, load a non-doctor route, and capture the Network tab after navigating to `/doctor` when the DoctorPanel chunk request appears.
