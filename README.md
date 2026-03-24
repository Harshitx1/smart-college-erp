# Smart College ERP

Full-stack college ERP with role-based access (admin, student, faculty), JWT auth, MongoDB, real-time Lost & Found (Socket.IO), notes with uploads, rule-based AI chat (optional Hugging Face), attendance and performance charts, fee reminders, calendar events, and dark mode.

## Stack

- **Backend:** Node.js, Express, MongoDB (Mongoose), Socket.IO, JWT, bcrypt, Multer (validated uploads)
- **Frontend:** React (Vite), React Router, Axios, Recharts, Socket.IO client, Lucide icons

## Prerequisites

1. [Node.js](https://nodejs.org/) 18+ (includes `fetch` for optional Hugging Face calls)
2. [MongoDB](https://www.mongodb.com/) running locally, or a MongoDB Atlas URI

## Setup

### 1. MongoDB

Start local MongoDB (example):

```bash
# If installed as a service, it may already be running.
mongod --dbpath "C:\data\db"
```

Or use Atlas and copy the connection string.

### 2. Backend

```powershell
cd backend
copy .env.example .env
# Edit .env: set MONGODB_URI and JWT_SECRET for production
npm install
npm run seed
npm start
```

API listens on **http://localhost:5000** (REST + Socket.IO).

### 3. Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**. The dev server proxies `/api` and `/uploads` to the backend.

### Environment variables (backend)

| Variable | Required | Description |
|----------|----------|-------------|
| `MONGODB_URI` or `DB_URL` | Yes* | MongoDB connection string (*defaults to local if unset) |
| `JWT_SECRET` | Strongly recommended | Same secret signs REST JWTs and validates Socket.IO handshakes |
| `PORT` | No | API port (default `5000`) |
| `HUGGINGFACE_API_KEY` | No | Enables short AI answers for general chat questions |

Copy `backend/.env.example` to `backend/.env` and adjust values. In Docker Compose, `MONGODB_URI` and `DB_URL` are set for you; override `JWT_SECRET` via shell or a `.env` file beside `docker-compose.yml`.

### 4. Docker (MongoDB + API)

From the **project root** (where `docker-compose.yml` lives):

```powershell
docker compose up --build
```

- API: **http://localhost:5000** (same as local Node)
- MongoDB: **localhost:27017** (optional; data in volume `mongo_data`)
- Uploads persist in Docker volume `api_uploads`

Seed demo users and sample data (run once after Mongo is up):

```powershell
docker compose run --rm api npm run seed
```

Override the JWT secret for containers:

```powershell
$env:JWT_SECRET="your_production_secret_at_least_32_chars"; docker compose up --build
```

Or create a `.env` file next to `docker-compose.yml`:

```env
JWT_SECRET=your_long_random_secret_here
```

The frontend still runs on your machine with `npm run dev` in `frontend/` (it talks to `localhost:5000`). For production, build the frontend with `VITE_API_URL` / `VITE_SOCKET_URL` pointing at your deployed API.

### 5. Optional: AI chat (Hugging Face)

In `backend/.env` set:

```env
HUGGINGFACE_API_KEY=your_hf_token
```

If unset, the assistant stays rule-based only.

### 6. Production / custom API URL

Build the frontend with a public API base:

```powershell
cd frontend
$env:VITE_API_URL="https://your-api.example.com"
$env:VITE_SOCKET_URL="https://your-api.example.com"
npm run build
```

## Demo accounts (after seed)

| Role    | Email               | Password    |
|---------|---------------------|------------|
| Admin   | admin@college.edu   | Admin12345 |
| Student | student@college.edu | Student123 |
| Faculty | faculty@college.edu | Faculty123 |

## Project layout

```
smart-college-erp/
  backend/
    server.js          # HTTP + Express + Socket.IO
    config/            # DB
    models/            # Mongoose schemas
    routes/            # REST modules
    middleware/        # Auth, uploads
    utils/             # JWT, chat engine
    uploads/           # Created at runtime (notes, lost-found)
    scripts/seed.js    # Sample data (`npm run seed`)
  frontend/
    src/
      api/             # Axios client
      components/      # Layout, chat, modals, socket popup
      context/         # Auth, theme (dark mode)
      pages/           # Dashboard, Notes, Lost & Found, Admin, Login
```

## API overview

| Area        | Examples |
|------------|----------|
| Auth       | `POST /api/auth/login`, `POST /api/auth/signup`, `GET /api/auth/me` |
| Student    | `GET /api/student/attendance`, `.../marks`, `.../fees`, `.../timetable` |
| Faculty    | `POST /api/faculty/attendance`, `POST /api/faculty/marks` |
| Admin      | `GET/POST /api/admin/users`, `PUT /api/admin/timetable`, `POST /api/admin/fees` |
| Notes      | `POST /api/upload-note`, `GET /api/notes/:subject`, `DELETE /api/note/:id` |
| Lost/Found | `POST /api/report-item`, `GET /api/all-items`, `PUT /api/mark-found/:id` |
| Chat       | `POST /api/chat` (Bearer token) |
| Campus     | `GET /api/notifications`, `GET /api/calendar-events`, `POST /api/fee-reminders/run` |

Socket event: **`new_lost_item`** — broadcast when a new item is reported.

## Security notes

- Passwords are hashed with bcrypt (12 rounds).
- Uploads are restricted by MIME type and size in `middleware/upload.js`.
- Use a strong `JWT_SECRET` and HTTPS in production.
- **Socket.IO** connections require a valid JWT in `handshake.auth.token` (same secret as REST). Anonymous clients cannot subscribe to real-time events.
- Validate and sanitize any extra fields before exposing them publicly.

## Bonus ideas (not included)

Face recognition (OpenCV), ML grade prediction, Web Push, voice UI — can be added on top of this structure.
