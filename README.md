# OpsPilot — IT Incident & Service Reliability Platform

**OpsPilot** is a full-stack MERN operations and incident-management platform that helps engineering teams register services and dependencies, automatically detect outages via scheduled HTTP health checks, track ownership and SLA deadlines, escalate breaches to team leads, and maintain an immutable audit timeline.

> **Live Demo:** _[Add your Render deployment URL here after deploying]_

---

## Problem Statement

When a core service fails in a multi-service architecture, teams often struggle with four operational gaps:
1. **Alert noise vs. silent failures:** Single transient blips trigger false alarms, while sustained outages create duplicate incident tickets.
2. **Hidden blast radius:** Responders see one failing endpoint without knowing which downstream user-facing services depend on it.
3. **Missed SLA deadlines & silent conflicts:** Overdue acknowledge/resolve targets slip unnoticed, and concurrent edits by engineers overwrite status updates.
4. **Incomplete post-incident history:** Incident notes get edited or lost instead of preserved in an append-only timeline.

OpsPilot solves these with deterministic state machines, MongoDB transactions, dependency graph traversal, SSRF-hardened monitoring, and real-time SLA tracking.

---

## Features & Functionality

- **Role-Based Access Control (`admin`, `engineer`, `viewer`):**
  - Enforced server-side with `httpOnly`, `SameSite=Lax` JWT cookies and `bcrypt` password hashing.
  - Public sign-up creates read-only `viewer` accounts; `admin` manages users, teams, and services; `engineer` (and `admin`) manage incidents; `GET /api/users` is admin-only while `GET /api/users/assignees` exposes only `{ id, name }` for incident assignment.
- **Service Registry, SSRF Protection & Dependency Blast Radius:**
  - Services belong to an owning team and declare upstream `dependsOn` services.
  - Rejects self-references and dependency cycles via BFS graph reachability.
  - Computes downstream **blast radius** (every direct and indirect dependent service) via reverse-dependency BFS.
  - Validates `healthUrl` against SSRF (`http`/`https` only, rejects embedded credentials, resolves DNS and blocks private, loopback, and link-local CIDRs, and never follows HTTP redirects). `ALLOW_PRIVATE_TARGETS=true` is restricted to local development.
- **Automated Health Monitoring & Recovery (`60s` interval / `5s` timeout):**
  - Non-overlapping mutex lock prevents concurrent check sweeps.
  - **3 consecutive failures** mark a service `down` and open one `monitor` incident (enforced by a MongoDB partial unique index; opens a new incident if an active one was manually resolved while still failing).
  - **2 consecutive successes** mark the service `healthy` and append a `monitor_recovered` note—leaving final resolution to a human engineer.
  - `HealthCheck` records auto-expire via a **7-day MongoDB TTL index**.
- **Incident Workflow, Concurrency & Append-Only Timeline:**
  - Sequential incident numbers (`INC-0001`) via an atomic `Counter` collection.
  - Enforced workflow: `open → acknowledged → investigating → resolved → closed` (plus `resolved → open` reopen, requiring `rootCause` and `fixNotes` on resolve).
  - Optimistic concurrency (`version` field) returns `409 VERSION_CONFLICT` on stale updates; reopening a monitor incident when a newer active one exists returns a clear `409`.
  - Every mutation writes an `IncidentEvent` in the **same MongoDB transaction**, protected at the application layer against updates, replacements, deletes, and re-saves.
- **SLA Tracking & In-App Team Lead Escalation:**
  - Severity targets (acknowledge / resolve in minutes): `SEV1` (15/240), `SEV2` (30/480), `SEV3` (120/1440), `SEV4` (480/4320), scalable via `SLA_TIME_SCALE` for demos.
  - Evaluates breaches both in the background SLA job and inline on `acknowledge`/`resolve` so breaches are never missed and flagged **only once**, escalating in-app to the owning team's lead.
- **Demo Target & Seed Data:**
  - Includes `npm run seed` (`4` users, `3` teams, `6` services, `4` incidents) and `/api/demo/target` with an admin-only Break (`503`) / Restore (`200`) switch.

---

## Tech Stack

- **Database:** MongoDB Atlas & Mongoose (transactions, partial unique index, 7-day TTL index)
- **Backend:** Node.js LTS, Express, Zod validation, `jsonwebtoken`, `bcryptjs`, `helmet`, `express-rate-limit`, `cookie-parser`
- **Frontend:** React 18, Vite, Tailwind CSS, React Router, TanStack Query (`10s` polling)
- **Testing & CI:** Jest, Supertest, `mongodb-memory-server` (`MongoMemoryReplSet`), ESLint, GitHub Actions
- **Deployment:** Single-service Node/Express serving `client/dist` (Render Blueprint in [render.yaml](render.yaml))

---

## Architecture

```mermaid
flowchart TD
    Browser["React SPA (Vite + Tailwind + TanStack Query 10s Poll)"] -->|"HTTP + httpOnly JWT Cookie (/api/*)"| Express["Express API Server (Helmet + Rate Limit + Zod)"]
    Express -->|"Static Build (client/dist)"| Browser

    subgraph Backend["Express Layered Architecture"]
        Routes["Routes & RBAC Middleware"] --> Controllers["Thin Controllers"]
        Controllers --> Services["Business Services (Workflow, SSRF, Blast Radius, SLA)"]
        Jobs["In-Process Jobs (60s Monitor + 30s SLA Breach)"] --> Services
    end

    Services -->|"Mongoose + Replica Set Transactions"| MongoDB[("MongoDB Atlas")]
    Jobs -->|"HTTP GET (5s timeout, no redirects)"| Targets["Monitored Services & /api/demo/target"]
```

### Repository Structure

```text
├── .github/workflows/ci.yml   # GitHub Actions (lint, Jest suite, Vite build)
├── client/src/
│   ├── api/                   # Typed fetch wrappers (credentials: include)
│   ├── components/            # Layout, ProtectedRoute, Badges, Modal, StateFeedback
│   ├── features/              # Services, BlastRadius, Incidents, Timeline, Admin, Code0 stubs
│   ├── hooks/                 # AuthProvider, 10s polling hook, 1s SLA countdown hook
│   └── pages/                 # Login, Dashboard, Services, ServiceDetail, Incidents, IncidentDetail, Admin
├── server/src/
│   ├── config/                # Zod env loader, Mongoose connection
│   ├── controllers/           # Thin HTTP handlers
│   ├── jobs/                  # Non-overlapping monitor & SLA intervals
│   ├── middleware/            # Auth cookie, authorize(roles), validate, rateLimit, errorHandler
│   ├── models/                # User, Team, Service, HealthCheck, Incident, IncidentEvent, Counter
│   ├── routes/                # REST endpoints + 501 TODO(code0) routes
│   ├── services/              # Core domain logic with JSDoc
│   ├── utils/                 # AppError, asyncHandler, ssrf, sla, seed
│   └── validators/            # Zod request schemas
├── server/tests/              # Jest + Supertest + MongoMemoryReplSet suites
├── docs/CODE0_LOG.md          # Engineering log for Code0 VS Code tasks
├── render.yaml                # Render single-service deployment blueprint
└── .env.example               # Documented environment variables
```

---

## Setup & Installation (Windows PowerShell)

### Prerequisites
- Node.js 20 LTS (`node -v`)
- A MongoDB Atlas replica-set connection string (`MONGODB_URI`)

### 1. Clone & Install Dependencies
```powershell
git clone https://github.com/vinaybabannavar-create/Enterprise-IT-Operations-Incident-Intelligence-Service-Reliability-Platform.git
cd Enterprise-IT-Operations-Incident-Intelligence-Service-Reliability-Platform

npm --prefix server install
npm --prefix client install
```

### 2. Configure Environment Variables
```powershell
Copy-Item .env.example .env
notepad .env
```
Update at minimum:
- `MONGODB_URI` — your MongoDB Atlas URI
- `JWT_SECRET` — a random string of 32+ characters
- `ALLOW_PRIVATE_TARGETS=true` — for testing `/api/demo/target` on `localhost` locally (keep `false` in production)
- Optional: `SLA_TIME_SCALE=0.05` to accelerate SLA countdowns during live demos

### 3. Seed Sample Data
```powershell
npm run seed
```
Seeded demo credentials:
- **Admin:** `admin@opspilot.local` / `ChangeMe123!`
- **Engineer:** `priya@opspilot.local` / `Engineer123!`
- **Viewer:** `viewer@opspilot.local` / `Viewer123!`

---

## Running the Application

### Development Mode (Hot Reload)
Run the API server and Vite dev server in two PowerShell terminals:
```powershell
# Terminal 1 (Express API + Monitor/SLA jobs on :4000)
npm run dev:server

# Terminal 2 (Vite React SPA on :5173, proxies /api -> :4000)
npm run dev:client
```
Open `http://localhost:5173`.

### Production Single-Service Mode (Like Render)
```powershell
npm run build
npm start
```
Open `http://localhost:4000` (Express serves the built React app from `client/dist`).

---

## Running Tests & Lint

Tests run against an in-memory **MongoDB Replica Set** (`mongodb-memory-server`), so real multi-document transactions, partial unique indexes, and TTL indexes are tested without touching Atlas:

```powershell
npm run lint
npm test
npm run build
```

Test coverage includes:
- Role-based access control (`admin`, `engineer`, `viewer`, `GET /api/users` vs `GET /api/users/assignees`)
- Incident workflow transitions, resolution notes, reopen resets, and stale `version` `409`
- Application-level append-only `IncidentEvent` protection
- Automated monitoring (`3`-failure rule, no duplicate active incidents, `2`-success recovery without auto-resolve, re-opening after manual resolve)
- Dependency cycle detection & direct/indirect blast radius
- SLA breach single-flag detection (both background job and inline on acknowledge/resolve)
- SSRF blocking for private, loopback, link-local, DNS-resolved private IPs, and HTTP redirects
- Idempotent seed verification

---

## Screenshots & Demo Walkthrough

> _Add screenshots or a short screen recording before final submission:_
- `[ ] Dashboard (Service Health, Active Incidents & Team Lead Escalations)`
- `[ ] Service Detail (Upstream Dependencies, Blast Radius & Health Check History)`
- `[ ] Incident Detail (Live SLA Countdown, Workflow Actions & Append-Only Timeline)`
- `[ ] Admin Console (Users, Teams & Demo Target Break/Restore Switch)`

---

## Known Limitations

1. **DNS Rebinding (TOCTOU):** `validateHealthUrl` resolves DNS immediately before initiating the outbound HTTP `fetch`, which prevents static private-IP DNS records and blocks redirects (`redirect: 'manual'`), but does not pin the resolved socket IP at the TCP dial layer against ultra-short-TTL DNS rebinding.
2. **Single-Instance In-Process Scheduler:** Monitor (`60s`) and SLA (`30s`) loops run in-process via `setInterval` with an in-memory mutex. Scaling to multiple backend replicas would require a distributed lock or external scheduler.
3. **Free-Tier Hosting Sleep:** On Render's free tier, the web service spins down after 15 minutes of inactivity, pausing background health checks and SLA breach scans until the next incoming request wakes the server.

---

## AI Tool Usage (Antigravity & Code0)

This project was developed with clear separation between two AI tools:

### 1. Antigravity (Architecture, Core Platform & Test Harness)
Used as an engineering pair programmer across Phases 0–7 to design and scaffold:
- Layered Express + Mongoose backend (`models`, `services`, `controllers`, `validators`, `middleware`), transaction handling, SSRF checks, cycle/blast-radius graph algorithms, monitoring/SLA jobs, and seed script.
- React + Vite + Tailwind + TanStack Query UI shell and core operational pages.
- Jest + Supertest + `MongoMemoryReplSet` test suites and GitHub Actions CI.

### 2. Code0 VS Code Extension (Reserved Tasks & Independent Verification)
The **Code0 VS Code Extension** (`frigga.code0`) is designated for completing the 4 `TODO(code0)` tasks intentionally left as stubs/placeholders in the codebase, with every task documented and independently verified in [docs/CODE0_LOG.md](docs/CODE0_LOG.md):

1. **Similar Past Incidents (`GET /api/incidents/:id/similar`):** Add MongoDB text index on `Incident` (`title`, `description`, `rootCause`) and implement similarity search in `server/src/controllers/incident.controller.js`. _(Pending Code0 session — log outcome in `docs/CODE0_LOG.md`)_
2. **Reliability Analytics Aggregation (`GET /api/analytics/summary`):** Implement MongoDB aggregation pipeline for MTTA, MTTR, and SLA compliance rate in `server/src/controllers/analytics.controller.js`. _(Pending Code0 session — log outcome in `docs/CODE0_LOG.md`)_
3. **Incident Filter & Pagination Component (`client/src/features/incidents/IncidentFilterBar.jsx`):** Build search, status/severity/service filters, and pagination controls wired to `IncidentsPage.jsx`. _(Pending Code0 session — log outcome in `docs/CODE0_LOG.md`)_
4. **SLA Deadline Unit Tests (`server/tests/sla.test.js`):** Implement unit tests verifying `SEV1`–`SEV4` deadlines, `SLA_TIME_SCALE`, and invalid input handling for `server/src/utils/sla.js`. _(Pending Code0 session — log outcome in `docs/CODE0_LOG.md`)_
