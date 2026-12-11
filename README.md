<div align="center">

# OpsPilot

### Enterprise IT Operations, Incident Intelligence & Service Reliability Platform

*Register services and dependency graphs, detect outages automatically with SSRF-hardened health checks, compute blast radius, enforce SLA deadlines, and preserve an immutable incident timeline.*

<p>
  <a href="https://drive.google.com/file/d/1mLjhUGzDcjvAr50YUGapIM4XrJcJWTg6/view?usp=sharing">
    <img src="https://img.shields.io/badge/Demo_Video-Watch_Walkthrough-6366F1?style=for-the-badge&logo=googledrive&logoColor=white" alt="Watch Demo Video" />
  </a>
  <a href="https://github.com/vinaybabannavar-create/Enterprise-IT-Operations-Incident-Intelligence-Service-Reliability-Platform/actions">
    <img src="https://img.shields.io/badge/CI-Lint_%7C_Jest_%7C_Vite_Build-10B981?style=for-the-badge&logo=githubactions&logoColor=white" alt="CI Pipeline" />
  </a>
  <a href="#known-limitations">
    <img src="https://img.shields.io/badge/Deploy-Render_Single_Service-0F172A?style=for-the-badge&logo=render&logoColor=white" alt="Render Deployment" />
  </a>
</p>

<p>
  <img src="https://img.shields.io/badge/MongoDB_Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Express.js-000000?style=flat-square&logo=express&logoColor=white" alt="Express.js" />
  <img src="https://img.shields.io/badge/React_18-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React" />
  <img src="https://img.shields.io/badge/Node.js_20_LTS-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/TanStack_Query-FF4154?style=flat-square&logo=reactquery&logoColor=white" alt="TanStack Query" />
  <img src="https://img.shields.io/badge/Zod-3E67B1?style=flat-square&logo=zod&logoColor=white" alt="Zod" />
  <img src="https://img.shields.io/badge/JWT_httpOnly-000000?style=flat-square&logo=jsonwebtokens&logoColor=white" alt="JWT" />
  <img src="https://img.shields.io/badge/Jest_%26_Supertest-C21325?style=flat-square&logo=jest&logoColor=white" alt="Jest" />
</p>

[Demo Video](https://drive.google.com/file/d/1mLjhUGzDcjvAr50YUGapIM4XrJcJWTg6/view?usp=sharing) · [Architecture](#architecture) · [Workflows](#core-workflows) · [API Reference](#api-reference) · [Build & Commit History](#build-progression--commit-history) · [Quick Start](#setup--installation-windows-powershell) · [AI Usage](#ai-development-workflow-antigravity--code0)

</div>

---

## Demo & Live Deployment

- **Walkthrough Demo Video:** [Watch OpsPilot End-to-End Demo on Google Drive](https://drive.google.com/file/d/1mLjhUGzDcjvAr50YUGapIM4XrJcJWTg6/view?usp=sharing)
- **Live Render URL:** _[Add deployed Render link here once live]_

---

## Why OpsPilot? (Problem → Engineering Solution)

| Real Operations Problem | How OpsPilot Solves It |
|---|---|
| **Alert fatigue & duplicate tickets** | Requires **3 consecutive failures** before marking a service `down` and opening a single incident, backed by a **MongoDB partial unique index**. |
| **Hidden downstream outage impact** | Models upstream `dependsOn` edges (rejecting cycles via BFS) and computes the full direct & indirect **Blast Radius** via reverse-dependency BFS. |
| **Concurrent edits overwriting state** | Enforces explicit **optimistic concurrency (`version`)** on transitions and assignments, returning `409 VERSION_CONFLICT` on stale updates. |
| **Tampered or lost post-mortem history** | Writes an `IncidentEvent` in the **same MongoDB transaction** as every incident change, guarded by application-level append-only hooks. |
| **Missed SLA targets between cron runs** | Evaluates `SEV1`–`SEV4` deadlines both in the background SLA sweep and inline on `acknowledge`/`resolve`, flagging each breach once and escalating to the team lead in-app. |
| **SSRF risks in user-supplied health URLs** | Restricts schemes to `http`/`https`, resolves DNS, blocks private/loopback/link-local CIDRs, and sets `redirect: 'manual'` to reject redirects. |

---

## Architecture

OpsPilot is designed as **one deployable MERN service**: Express serves the `/api/*` endpoints and falls back to the compiled Vite React bundle (`client/dist`) in production, keeping authentication cookies first-party (`httpOnly`, `SameSite=Lax`) without CORS complexity.

```mermaid
flowchart TD
    Browser["React 18 SPA (Vite + Tailwind + TanStack Query 10s Poll)"] -->|"HTTPS + httpOnly JWT Cookie (/api/*)"| Express["Express App (Helmet CSP + Auth Rate Limiter + Zod)"]
    Express -->|"Serves Static Build (client/dist)"| Browser

    subgraph Server["Layered Backend Architecture (server/src)"]
        Routes["Express Routes & RBAC Middleware"] --> Controllers["Thin Controllers (HTTP Mapping Only)"]
        Controllers --> Services["Domain Services (JSDoc + Transactions + Graph Logic)"]
        Jobs["Non-Overlapping Jobs (60s Health Monitor & 30s SLA Scanner)"] --> Services
        ErrorMW["Central Error Handler -> { error: { code, message, details } }"]
    end

    Routes -.-> ErrorMW
    Services -->|"Mongoose 8 + Replica Set Transactions"| Atlas[("MongoDB Atlas")]
    Jobs -->|"HTTP GET (5s Timeout, No Redirects, SSRF Guard)"| Targets["Monitored Endpoints & /api/demo/target"]
```

---

## Core Workflows

### 1. Incident Lifecycle State Machine & Concurrency

```mermaid
stateDiagram-v2
    [*] --> open: "Manual Open or 3 Monitor Failures (INC-xxxx)"
    open --> acknowledged: "Acknowledge (checks Ack SLA)"
    acknowledged --> investigating: "Start Investigating"
    investigating --> resolved: "Resolve (requires rootCause + fixNotes, checks Resolve SLA)"
    resolved --> closed: "Close Incident"
    resolved --> open: "Reopen (resets timestamps, breach flags & new SLA deadlines)"
    closed --> [*]
```

- Every transition requires the latest incident `version`; stale mutations return **`409 VERSION_CONFLICT`**.
- Reopening a `resolved` monitor incident when a newer active monitor incident exists collides safely with the partial unique index and returns **`409 ACTIVE_MONITOR_INCIDENT_EXISTS`** (never `500`).
- Every state change, assignment, comment, recovery note, and SLA breach writes an immutable `IncidentEvent` inside the **same MongoDB transaction**.

### 2. Automated Monitoring & Recovery Loop (`60s` Interval / `5s` Timeout)

```mermaid
flowchart LR
    Tick["60s Timer Tick (Mutex Lock)"] --> SSRF["Validate URL (http/https + DNS/CIDR check)"]
    SSRF --> Probe["HTTP GET (5s Timeout, redirect: manual)"]
    Probe -->|"2xx OK"| Pass["consecutiveSuccesses++"]
    Probe -->|"Error / Timeout / 3xx / 4xx-5xx"| Fail["consecutiveFailures++"]

    Fail -->|"1–2 failures"| Degraded["Mark Service: degraded"]
    Fail -->|">= 3 failures"| Down["Mark Service: down"]
    Down --> ActiveCheck{"Active Monitor Incident Exists?"}
    ActiveCheck -->|"No (or previous resolved)"| OpenInc["Open 1 Monitor Incident (SEV1) + created Event"]
    ActiveCheck -->|"Yes"| NoDup["Skip (Partial Unique Index Guard)"]

    Pass -->|"< 2 successes"| KeepState["Keep Current Status"]
    Pass -->|">= 2 successes"| Healthy["Mark Service: healthy + monitor_recovered Note (Human Resolves)"]
```

### 3. Role-Based Access Control (RBAC) & SLA Matrix

| Role | Permissions |
|---|---|
| **`admin`** | Full access: manage users & roles, teams & leads, services & dependencies, demo break/restore switch, and all incident actions. |
| **`engineer`** | Read all dashboards/services/incidents; open, assign, comment on, transition, resolve, close, and reopen incidents. |
| **`viewer`** | Read-only access across Dashboard, Services, and Incidents (created by public sign-up). |

| Severity | Acknowledge Target | Resolve Target | Breach Action |
|---|---|---|---|
| **`SEV1`** | `15` min | `240` min (`4h`) | Flagged once + escalated in-app to owning team's `leadUserId` |
| **`SEV2`** | `30` min | `480` min (`8h`) | Flagged once + escalated in-app to owning team's `leadUserId` |
| **`SEV3`** | `120` min (`2h`) | `1440` min (`24h`) | Flagged once + escalated in-app to owning team's `leadUserId` |
| **`SEV4`** | `480` min (`8h`) | `4320` min (`72h`) | Flagged once + escalated in-app to owning team's `leadUserId` |

*(Deadlines scale proportionally with `SLA_TIME_SCALE` for live demos.)*

---

## API Reference

All errors follow a consistent envelope: `{ error: { code, message, details } }`.

| Group | Method & Endpoint | Access | Description |
|---|---|---|---|
| **Health** | `GET /api/health` | Public | Server & MongoDB connection readiness |
| **Auth** | `POST /api/auth/signup` | Public (rate-limited) | Creates `viewer` account & sets `httpOnly` cookie |
| | `POST /api/auth/login` | Public (rate-limited) | Verifies bcrypt password & sets `httpOnly` cookie |
| | `POST /api/auth/logout` / `GET /api/auth/me` | Public / Authenticated | Clears session cookie / returns current user |
| **Users** | `GET /api/users` · `POST /api/users` · `PATCH /api/users/:id` | `admin` | Full user, role, team & activation management |
| | `GET /api/users/assignees` | `admin`, `engineer` | Returns active assignees (`{ id, name }` only) |
| **Teams** | `GET /api/teams` | Authenticated | Lists teams and escalation leads |
| | `POST /api/teams` · `PATCH /api/teams/:id` · `DELETE /api/teams/:id` | `admin` | Team CRUD (`409` if team still owns services) |
| **Services** | `GET /api/services` · `GET /api/services/:id` | Authenticated | Service catalog, blast radius & last 20 checks |
| | `POST /api/services` · `PATCH /api/services/:id` · `DELETE /api/services/:id` | `admin` | Service CRUD with SSRF & cycle validation |
| **Incidents** | `GET /api/incidents` · `GET /api/incidents/:id` | Authenticated | Incident list & detail (timeline + blast radius) |
| | `POST /api/incidents` | `admin`, `engineer` | Opens manual `INC-xxxx` incident in transaction |
| | `PATCH /api/incidents/:id/transition` | `admin`, `engineer` | Workflow transition with `version` (`409`) & SLA check |
| | `PATCH /api/incidents/:id/assign` · `POST /api/incidents/:id/comments` | `admin`, `engineer` | Assign owner / append timeline note |
| | `GET /api/incidents/:id/similar` | Authenticated | **`501` — `TODO(code0)`** (similar past incidents) |
| **Analytics** | `GET /api/analytics/summary` | Authenticated | **`501` — `TODO(code0)`** (MTTA, MTTR, SLA compliance) |
| **Demo** | `GET /api/demo/target` | Public | Returns `200` (healthy) or `503` (broken) |
| | `GET /api/demo/status` | Authenticated | Reads current demo target state |
| | `POST /api/demo/break` · `POST /api/demo/restore` · `POST /api/demo/run-monitor` | `admin` | Simulates outages & triggers instant sweeps |

---

## Build Progression & Commit History

This repository was engineered incrementally in structured phases—every layer verified with ESLint, Vite builds, and Jest + Supertest on a MongoDB Replica Set:

| Phase | Scope Delivered | Commits |
|---|---|---|
| **Phase 0** | Architecture plan, 7 Mongoose schemas + indexes, API table, risk register | _(Planning milestone)_ |
| **Phase 1** | Root/server scaffold, Zod env validation, central error handler, `httpOnly` JWT auth, RBAC (`GET /api/users` vs `/assignees`), Jest replica-set harness | [`6d3fc31`](https://github.com/vinaybabannavar-create/Enterprise-IT-Operations-Incident-Intelligence-Service-Reliability-Platform/commit/6d3fc31), [`1f383dd`](https://github.com/vinaybabannavar-create/Enterprise-IT-Operations-Incident-Intelligence-Service-Reliability-Platform/commit/1f383dd) |
| **Phase 2** | Teams & Services CRUD, 7-day TTL `HealthCheck`, SSRF IP/DNS protection, BFS cycle rejection & reverse-BFS blast radius | [`f563e66`](https://github.com/vinaybabannavar-create/Enterprise-IT-Operations-Incident-Intelligence-Service-Reliability-Platform/commit/f563e66) |
| **Phase 3** | `Counter`, `Incident` (partial unique index), application-level append-only `IncidentEvent`, SLA deadlines, `version` `409` locking, reopen & inline SLA breach checks | [`db0ed85`](https://github.com/vinaybabannavar-create/Enterprise-IT-Operations-Incident-Intelligence-Service-Reliability-Platform/commit/db0ed85), [`ee87001`](https://github.com/vinaybabannavar-create/Enterprise-IT-Operations-Incident-Intelligence-Service-Reliability-Platform/commit/ee87001) |
| **Phase 4** | 60s/5s non-overlapping monitor job (`3`-fail / `2`-pass), SLA breach escalation job, `/api/demo/target` switch, `501` Code0 analytics stub | [`52b233d`](https://github.com/vinaybabannavar-create/Enterprise-IT-Operations-Incident-Intelligence-Service-Reliability-Platform/commit/52b233d), [`cc9b12b`](https://github.com/vinaybabannavar-create/Enterprise-IT-Operations-Incident-Intelligence-Service-Reliability-Platform/commit/cc9b12b) |
| **Phase 5** | React 18 + Vite + Tailwind + TanStack Query (`10s` polling) screens, live SLA countdowns, responsive mobile UI & Code0 placeholders | [`cc4ed46`](https://github.com/vinaybabannavar-create/Enterprise-IT-Operations-Incident-Intelligence-Service-Reliability-Platform/commit/cc4ed46), [`c0a6fe1`](https://github.com/vinaybabannavar-create/Enterprise-IT-Operations-Incident-Intelligence-Service-Reliability-Platform/commit/c0a6fe1) |
| **Phase 6** | Idempotent `seed.js`, seed verification suite, GitHub Actions CI (`.github/workflows/ci.yml`), single-service `render.yaml` | [`1d06753`](https://github.com/vinaybabannavar-create/Enterprise-IT-Operations-Incident-Intelligence-Service-Reliability-Platform/commit/1d06753), [`6840d4a`](https://github.com/vinaybabannavar-create/Enterprise-IT-Operations-Incident-Intelligence-Service-Reliability-Platform/commit/6840d4a) |
| **Phase 7 & QA** | Comprehensive `README.md`, local HTTP Helmet CSP fix, `RENDER_EXTERNAL_URL` seed support, enterprise UI upgrade, Jest `.env` isolation, `demo:memory` preview & live browser QA polish | [`4c276f1`](https://github.com/vinaybabannavar-create/Enterprise-IT-Operations-Incident-Intelligence-Service-Reliability-Platform/commit/4c276f1), [`fe3bd56`](https://github.com/vinaybabannavar-create/Enterprise-IT-Operations-Incident-Intelligence-Service-Reliability-Platform/commit/fe3bd56), [`fdd8379`](https://github.com/vinaybabannavar-create/Enterprise-IT-Operations-Incident-Intelligence-Service-Reliability-Platform/commit/fdd8379), [`56a723d`](https://github.com/vinaybabannavar-create/Enterprise-IT-Operations-Incident-Intelligence-Service-Reliability-Platform/commit/56a723d), [`3f07998`](https://github.com/vinaybabannavar-create/Enterprise-IT-Operations-Incident-Intelligence-Service-Reliability-Platform/commit/3f07998), [`4816ae0`](https://github.com/vinaybabannavar-create/Enterprise-IT-Operations-Incident-Intelligence-Service-Reliability-Platform/commit/4816ae0) |

---

## Repository Structure

```text
├── .github/workflows/ci.yml   # GitHub Actions: ESLint, Jest replica-set suite, Vite build
├── client/src/
│   ├── api/                   # Typed fetch wrappers (credentials: include, ApiError)
│   ├── components/            # Sidebar/Mobile Layout, Icons, ProtectedRoute, Badges, Modal
│   ├── features/              # Services, BlastRadius, Timeline, SlaCountdown, Admin, Code0 stubs
│   ├── hooks/                 # AuthProvider, 10s usePollingQuery, 1s useCountdown
│   └── pages/                 # Login, Dashboard, Services, ServiceDetail, Incidents, IncidentDetail, Admin
├── server/src/
│   ├── config/                # Zod env config (isolated from .env during test), Mongoose DB
│   ├── controllers/           # Thin HTTP handlers
│   ├── jobs/                  # Non-overlapping monitor & SLA intervals
│   ├── middleware/            # JWT cookie auth, authorize(...roles), validate, rateLimit, errorHandler
│   ├── models/                # User, Team, Service, HealthCheck (TTL), Incident, IncidentEvent, Counter
│   ├── routes/                # Versionless /api routes + 501 TODO(code0) stubs
│   ├── services/              # Core domain logic with JSDoc
│   ├── utils/                 # AppError, asyncHandler, ssrf, sla, seed, demoMemoryServer
│   └── validators/            # Zod schemas
├── server/tests/              # 9 Jest + Supertest suites on MongoMemoryReplSet
├── docs/CODE0_LOG.md          # Engineering log for Code0 VS Code tasks
├── render.yaml                # Single-service Render deployment blueprint
└── .env.example               # Documented environment template
```

---

## Setup & Installation (Windows PowerShell)

### Prerequisites
- **Node.js 20 LTS** (`node -v`)
- **MongoDB Atlas** cluster URI (or use `npm run demo:memory` for zero-setup local preview)

### 1. Clone & Install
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
Update `.env` with:
- `MONGODB_URI` — your MongoDB Atlas connection string
- `JWT_SECRET` — a strong random string (32+ characters)
- `ALLOW_PRIVATE_TARGETS=true` — for testing `/api/demo/target` on `localhost` locally (`false` in production)
- Optional: `SLA_TIME_SCALE=0.05` to accelerate SLA countdowns during demos

### 3. Seed Sample Data & Run

#### Option A — Persistent MongoDB Atlas (Recommended)
```powershell
npm run seed
npm run build
npm start
```
Open **`http://localhost:4000`**. *(For hot-reload development, run `npm run dev:server` and `npm run dev:client` in two terminals and open `http://localhost:5173`.)*

#### Option B — Zero-Setup In-Memory Preview (No Atlas Required)
```powershell
npm run build
npm run demo:memory
```
Open **`http://localhost:4000`** with pre-seeded teams, services, and incidents (data resets on stop).

### Seeded Demo Accounts
| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@opspilot.local` | `ChangeMe123!` |
| **Engineer** | `priya@opspilot.local` | `Engineer123!` |
| **Viewer** | `viewer@opspilot.local` | `Viewer123!` |

*(Or use the one-click quick-fill buttons on the Login page.)*

---

## Testing & Quality Checks

```powershell
npm run lint    # ESLint 9 across server/src and server/tests
npm test        # Jest + Supertest on MongoMemoryReplSet (9 suites: 42 passing, 3 todo)
npm run build   # Vite production bundle verification
```

Covered scenarios across `server/tests/`:
- **RBAC & Auth:** public viewer sign-up, `httpOnly` cookie auth, disabled user lockout, admin-only `/api/users` vs `/api/users/assignees`
- **Services & Security:** SSRF blocking (private/loopback/link-local IPs, DNS-resolved private IPs, `3xx` redirects, `ALLOW_PRIVATE_TARGETS`), BFS cycle detection, multi-hop diamond Blast Radius, 7-day `HealthCheck` TTL index
- **Incidents & Concurrency:** workflow state machine, required resolution notes, `version` `409` conflict, reopen resets & partial-unique `409`, application-level append-only `IncidentEvent` guards
- **Monitoring & SLA:** `3`-failure rule, zero duplicate monitor incidents, `2`-success recovery + `monitor_recovered` note, re-opening after manual resolve while still down, non-overlapping monitor mutex, single-flag SLA breaches (job + inline), demo target switch, and idempotent seed

---

## Screenshots & Demo Checklist

> **Demo Video:** [Watch OpsPilot Walkthrough](https://drive.google.com/file/d/1mLjhUGzDcjvAr50YUGapIM4XrJcJWTg6/view?usp=sharing)

- `[ ]` **Login Screen** — Split-screen hero, Viewer Sign-Up toggle, and quick-fill demo accounts
- `[ ]` **Operations Dashboard** — Health status banner, KPI distribution bar, Live Demo Target Simulator, Active Incidents
- `[ ]` **Service Detail** — Upstream dependencies, multi-hop Blast Radius tree, and 7-day TTL Health Check history
- `[ ]` **Incident Detail** — 5-step Workflow Progress Stepper, live SLA Countdown, Append-Only Timeline, and `409` optimistic lock actions
- `[ ]` **Admin Console** — Users & RBAC table, Teams & Escalation Leads, and Demo Target Break/Restore controls

---

## Known Limitations

1. **DNS Rebinding (TOCTOU):** `validateHealthUrl` resolves DNS immediately before dispatching `fetch` and blocks redirects (`redirect: 'manual'`), stopping static private-IP records and redirect bypasses, but does not pin the resolved IP at the TCP socket dial layer against sub-second DNS rebinding.
2. **Single-Instance In-Process Scheduler:** Monitor (`60s`) and SLA (`30s`) loops run in-process via `setInterval` guarded by in-memory mutexes. Multi-instance horizontal scaling would require a distributed lease or external worker queue.
3. **Free-Tier Hosting Sleep:** On Render's free tier, the instance sleeps after 15 minutes of inactivity, pausing background health sweeps and SLA breach scans until the next request wakes the container.

---

## AI Development Workflow (Antigravity & Code0)

This project separates responsibilities transparently between two AI tools:

### 1. Antigravity (Architecture, Core MERN Platform & Test Harness)
Used as an engineering pair programmer across Phases 0–7 to design, implement, debug, and verify:
- Express + Mongoose backend (`models`, `services`, `controllers`, `validators`, `middleware`), replica-set transactions, SSRF protection, dependency graph algorithms, monitoring/SLA jobs, and seed tooling.
- Modern React + Vite + Tailwind + TanStack Query UI (`10s` polling, mobile drawer/cards, SLA countdowns).
- Jest + Supertest + `MongoMemoryReplSet` test suites, live browser QA verification, and GitHub Actions CI.

### 2. Code0 VS Code Extension (Reserved Feature Tasks & Independent Verification)
The **Code0 VS Code Extension** (`frigga.code0`) is reserved for completing the 4 `TODO(code0)` tasks intentionally left as typed contracts and `501`/placeholder stubs, documented in [docs/CODE0_LOG.md](docs/CODE0_LOG.md):

1. **Similar Past Incidents (`GET /api/incidents/:id/similar`):** Add MongoDB text index on `Incident` (`title`, `description`, `rootCause`) and implement similarity query in `server/src/controllers/incident.controller.js`. _(Pending Code0 session — log in `docs/CODE0_LOG.md`)_
2. **Reliability Analytics Aggregation (`GET /api/analytics/summary`):** Implement MongoDB aggregation pipeline for MTTA, MTTR, and SLA compliance rate in `server/src/controllers/analytics.controller.js`. _(Pending Code0 session — log in `docs/CODE0_LOG.md`)_
3. **Incident Filter & Pagination Component (`client/src/features/incidents/IncidentFilterBar.jsx`):** Build search, status/severity/service filters, and pagination controls wired to `IncidentsPage.jsx`. _(Pending Code0 session — log in `docs/CODE0_LOG.md`)_
4. **SLA Deadline Unit Tests (`server/tests/sla.test.js`):** Implement unit tests verifying `SEV1`–`SEV4` deadlines, `SLA_TIME_SCALE`, and invalid input handling for `server/src/utils/sla.js`. _(Pending Code0 session — log in `docs/CODE0_LOG.md`)_
