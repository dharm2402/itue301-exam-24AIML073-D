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
| Before lazy loading | 200.25 kB (64.88 kB gzip) | Included in main bundle |
| After lazy loading | 201.13 kB (65.34 kB gzip) | 0.56 kB (0.31 kB gzip), separate |

This Doctor Panel is only a small placeholder, so the main bundle does not shrink in this measurement; the result verifies code splitting and deferred loading rather than a meaningful size reduction. The successful production build emitted a separate `DoctorPanel-*.js` chunk. For the required submission screenshots, capture the `npm run build` output, then open browser DevTools **Network**, select **Slow 3G**, load a non-doctor route, and capture the Network tab after navigating to `/doctor` when the DoctorPanel chunk request appears.
