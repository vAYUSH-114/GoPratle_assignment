# GP-MEET — One-to-One Real-Time Video Communication Platform

GP-MEET is a clean, production-ready MVP for private one-to-one video meetings built with React, Vite, Tailwind CSS, Express, MongoDB Atlas, LiveKit Cloud, Docker, and Nginx.

Users can register, log in, create meeting rooms, share invitation links, join a strictly two-participant video/audio call with real-time chat, persist chat and meeting history in MongoDB Atlas, and deploy independently to Render.

---

## Features

- **Authentication**: Register, login, logout, protected routes, HTTP-only JWT cookies, and automatic redirect back to invited meeting links after sign-in.
- **Meeting Management**: Create unique room IDs, copy shareable invitation links, view meeting history with status (`Scheduled`, `Live`, `Ended`), and rejoin active rooms.
- **Pre-Join Lobby**: Camera & microphone preview, permission handling, device toggle controls, room fullness and ended-meeting checks.
- **One-to-One Video Calls**: Powered by LiveKit Cloud WebRTC with server-signed access tokens (API secrets never touch the frontend), strict 2-participant cap, audio/video mute toggles, connection status, meeting duration timer, participant counter, Leave button, and Host-only End Meeting button.
- **Real-Time Persistent Chat**: Instant message delivery via LiveKit data channel plus MongoDB Atlas persistence so chat history survives page refreshes.
- **Error Recovery**: Clear states for invalid/missing rooms, ended/full meetings, denied media permissions, expired sessions, API downtime, and network reconnections.
- **Containerized & Deployment Ready**: Official Node.js & Nginx Alpine Docker images, multi-stage frontend build, Nginx reverse proxy with an upstream block ready for future backend scaling, Docker Compose orchestration (no local MongoDB container), and independent Render deployment support.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18 (JavaScript), Vite, React Router DOM, Tailwind CSS, Axios, LiveKit React SDK, Lucide React |
| Backend | Node.js 20, Express.js, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, `cookie-parser`, LiveKit Server SDK, CORS, `dotenv` |
| Database | MongoDB Atlas (external managed database) |
| Real-Time Media | LiveKit Cloud (WebRTC media & data channel) |
| Containers & Proxy | Docker, Docker Compose, `node:20-alpine`, `nginx:1.27-alpine` |
| Hosting | Render.com (separate Docker web services for frontend and backend) |

---

## Architecture Overview

```
Browser
  │
  ├── Local Docker Compose: http://localhost:8080
  │     └── Nginx Container (serves React build + proxies /api/* -> backend:5000)
  │           └── Backend Container (Node.js / Express)
  │
  ├── Render Deployment:
  │     ├── Frontend Docker Service (Nginx standalone SPA, NGINX_STANDALONE=true)
  │     └── Backend Docker Service  (Node.js / Express, called via VITE_API_URL)
  │
  ├── MongoDB Atlas (users, meetings, participants, messages)
  └── LiveKit Cloud (WebRTC audio/video streams & real-time chat data channel)
```

---

## Project Structure

```
goPrtale/
├── frontend/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── components/       # Reusable UI, VideoTile, MeetingControls, ChatPanel, modals
│   │   ├── context/          # AuthContext, ToastContext
│   │   ├── hooks/            # useMediaDevices, useMeetingDuration
│   │   ├── layouts/          # AppLayout, AuthLayout
│   │   ├── pages/            # Landing, Register, Login, Dashboard, Meetings, Join, Room, NotFound
│   │   ├── services/         # Axios instance & API wrappers
│   │   ├── utils/            # Formatters, validators, error helpers
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── Dockerfile
│   ├── docker-entrypoint-select.sh
│   ├── nginx.conf            # Docker Compose config (with upstream backend_servers)
│   ├── nginx.render.conf     # Standalone SPA config for Render
│   └── package.json
├── backend/
│   ├── src/
│   │   ├── config/           # env loader & MongoDB Atlas connection
│   │   ├── controllers/      # auth, meeting, chat controllers
│   │   ├── middleware/       # JWT auth middleware & error handler
│   │   ├── models/           # User, Meeting, Participant, Message schemas
│   │   ├── routes/           # Express route groups
│   │   ├── services/         # LiveKit token/room service & meeting reconciliation logic
│   │   ├── utils/            # API response/error helpers, room ID generator, validators
│   │   └── server.js
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** 20+ (only needed for running outside Docker)
- **Docker** & **Docker Compose** (for containerized setup)
- A **MongoDB Atlas** cluster (free tier M0 works)
- A **LiveKit Cloud** project (free tier works)

---

## External Service Setup

### 1. MongoDB Atlas Setup
1. Create an account and cluster at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a database user with read/write privileges.
3. Under **Network Access**, allow your local IP (or `0.0.0.0/0` for Render deployment).
4. Copy the connection string (`mongodb+srv://...`) and specify a database name such as `/gpmeet`:
   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/gpmeet?retryWrites=true&w=majority
   ```

### 2. LiveKit Cloud Setup
1. Create a project at [LiveKit Cloud](https://cloud.livekit.io/).
2. Copy the WebSocket URL, API Key, and API Secret:
   ```env
   LIVEKIT_URL=wss://<your-project>.livekit.cloud
   LIVEKIT_API_KEY=<your-api-key>
   LIVEKIT_API_SECRET=<your-api-secret>
   ```
3. Never put `LIVEKIT_API_SECRET` in frontend environment variables.

---

## Environment Variables

Copy `.env.example` to `.env` in the project root (for Docker Compose) or copy the per-service templates (`backend/.env.example`, `frontend/.env.example`) for running locally without Docker.

| Variable | Service | Description |
| --- | --- | --- |
| `PORT` | Backend | Express port (default `5000`) |
| `NODE_ENV` | Backend | `development` or `production` |
| `MONGODB_URI` | Backend | MongoDB Atlas connection string |
| `JWT_SECRET` | Backend | Strong random signing secret for JWTs |
| `JWT_EXPIRES_IN` | Backend | JWT lifetime (default `7d`) |
| `CLIENT_URL` | Backend | Allowed CORS origin(s), comma-separated |
| `COOKIE_SAMESITE` | Backend | `lax` for same-origin/Nginx; `none` for cross-domain HTTPS (Render) |
| `COOKIE_SECURE` | Backend | `false` for local HTTP; `true` for HTTPS production |
| `LIVEKIT_URL` | Backend | LiveKit Cloud WebSocket URL (`wss://...`) |
| `LIVEKIT_API_KEY` | Backend | LiveKit API key |
| `LIVEKIT_API_SECRET` | Backend | LiveKit API secret (backend only!) |
| `VITE_API_URL` | Frontend | `/api` for Docker Compose / Vite proxy; `https://<backend>.onrender.com/api` for Render |
| `NGINX_PORT` | Compose | Host port mapped to Nginx (default `8080`) |
| `NGINX_STANDALONE` | Frontend | `false` for Docker Compose; `true` for standalone Render deployment |

Generate a strong `JWT_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

---

## Running with Docker Compose (Recommended)

1. Create `.env` from `.env.example` and fill in `MONGODB_URI`, `JWT_SECRET`, `LIVEKIT_URL`, `LIVEKIT_API_KEY`, and `LIVEKIT_API_SECRET`.
   ```bash
   cp .env.example .env
   ```
2. Build and start the frontend (Nginx) and backend (Node.js) containers:
   ```bash
   docker compose up --build
   ```
3. Open **http://localhost:8080** in your browser.
4. Backend health check is available at **http://localhost:8080/api/health** (via Nginx) or **http://localhost:5000/api/health**.

> Note: When running `docker compose up --build`, if you change `ports` to remove direct host binding on the backend, you can also test multi-instance startup cleanly because no `container_name` is hardcoded. However, the checked-in `nginx.conf` configures a single `backend:5000` upstream target (ready for additional servers later).

### Useful Docker Commands

```bash
# Start in detached mode
docker compose up -d --build

# View logs
docker compose logs -f
docker compose logs -f backend
docker compose logs -f frontend

# Check running services and health
docker compose ps

# Stop and remove containers
docker compose down
```

---

## Running Locally Without Docker (Optional)

### Backend
```bash
cd backend
cp .env.example .env
# Fill in MONGODB_URI, JWT_SECRET, and LiveKit credentials in backend/.env
npm install
npm run dev
```

### Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Open **http://localhost:5173**. Vite proxies `/api` to `http://localhost:5000` during local development, or uses `VITE_API_URL` if set.

---

## API Reference

All responses use a consistent JSON envelope:
- Success: `{ "success": true, "message": "...", "data": { ... } }`
- Error: `{ "success": false, "message": "...", "code": "ERROR_CODE", "details": { ... } }`

### Health
- `GET /api/health` — Returns API status, MongoDB connection state, and LiveKit config state.

### Authentication
- `POST /api/auth/register` — Register a new user and set HTTP-only JWT cookie.
- `POST /api/auth/login` — Verify credentials and set HTTP-only JWT cookie.
- `POST /api/auth/logout` — Clear authentication cookie.
- `GET /api/auth/me` — Return current authenticated user (protected).

### Meetings (All Protected)
- `POST /api/meetings` — Create a new meeting room with a unique `roomId`.
- `GET /api/meetings` — List meetings created or joined by the current user.
- `GET /api/meetings/:roomId` — Get meeting details and current active participant count.
- `POST /api/meetings/:roomId/join` — Validate capacity (max 2) and register participant join.
- `POST /api/meetings/:roomId/leave` — Mark current user as left.
- `POST /api/meetings/:roomId/cancel` — Host-only: cancel a scheduled meeting before it goes live.
- `POST /api/meetings/:roomId/end` — Host-only: mark meeting ended, disconnect participants, delete LiveKit room.
- `POST /api/meetings/:roomId/token` — Verify access & capacity, then issue a LiveKit JWT access token.

### Chat (All Protected & Participant-Scoped)
- `GET /api/meetings/:roomId/chat` — Fetch persisted chat history (up to 200 messages).
- `POST /api/meetings/:roomId/chat` — Validate and persist a new message to MongoDB Atlas.

---

## Deploying to Render.com

Deploy the frontend and backend as **two separate Docker Web Services** on Render (do not deploy Docker Compose as a single Render service).

### 1. Deploy Backend Service
1. In Render, click **New + -> Web Service** and connect your GitHub repository.
2. Configure:
   - **Root Directory**: `backend`
   - **Runtime**: `Docker`
   - **Health Check Path**: `/api/health`
3. Set Environment Variables:
   - `NODE_ENV=production`
   - `PORT=5000` (or let Render assign `PORT`)
   - `MONGODB_URI=<your-atlas-uri>`
   - `JWT_SECRET=<strong-random-secret>`
   - `JWT_EXPIRES_IN=7d`
   - `CLIENT_URL=https://<your-frontend-service>.onrender.com`
   - `COOKIE_SAMESITE=none`
   - `COOKIE_SECURE=true`
   - `LIVEKIT_URL=wss://<your-project>.livekit.cloud`
   - `LIVEKIT_API_KEY=<your-api-key>`
   - `LIVEKIT_API_SECRET=<your-api-secret>`
4. Deploy and note the backend URL (e.g. `https://gp-meet-api.onrender.com`).

### 2. Deploy Frontend Service
1. In Render, click **New + -> Web Service** and connect the same repository.
2. Configure:
   - **Root Directory**: `frontend`
   - **Runtime**: `Docker`
   - **Health Check Path**: `/nginx-health`
3. Set Environment Variables (also make sure `VITE_API_URL` is available as a **Docker build arg** in Render):
   - `VITE_API_URL=https://<your-backend-service>.onrender.com/api`
   - `NGINX_STANDALONE=true`
4. Deploy, then verify `CLIENT_URL` on the backend matches the exact frontend HTTPS URL.

> Note: Render exposes `PORT` dynamically if configured; the frontend container listens on port `80` internally (set Render's internal port to `80` or configure `PORT=80` if prompted).

---

## Known Limitations

- **Maximum 2 Participants**: Rooms are intentionally capped at two active participants per the MVP scope.
- **No Screen Sharing / File Sharing / Recording**: Kept focused on core one-to-one video, audio, and text chat.
- **Cross-Domain Cookies**: When deploying frontend and backend on different domains (e.g. two `.onrender.com` subdomains), browsers require `HTTPS`, `SameSite=None`, and `Secure=true`. Some strict privacy browsers block third-party cookies across unrelated domains; using a custom domain with subdomains (`app.example.com` and `api.example.com`) avoids this completely.
- **Single Backend Target in Compose**: `frontend/nginx.conf` defines an `upstream backend_servers` block with one server (`backend:5000`) so it is ready to scale later; it is not claiming multi-instance load balancing out of the box.
- **LiveKit & MongoDB Credentials Required**: The app does not include mock video streams or an embedded local database. Valid MongoDB Atlas and LiveKit Cloud credentials are required to test authentication, meeting persistence, and video calls end-to-end.
