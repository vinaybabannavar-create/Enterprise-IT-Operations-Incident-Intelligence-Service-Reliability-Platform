&#x20;\<div align="center">

# ⚡ OpsPilot

### Enterprise IT Operations, Incident Intelligence & Service Reliability Platform

**See the impact. Manage the incident. Restore reliability.**

OpsPilot is a full-stack IT operations platform designed to help engineering teams monitor services, manage incidents, understand dependency impact, track SLA commitments and maintain a reliable incident history.

\<p>
&#x20; \<a href="[https://drive.google.com/file/d/1mLjhUGzDcjvAr50YUGapIM4XrJcJWTg6/view?usp=sharing](https://drive.google.com/file/d/1mLjhUGzDcjvAr50YUGapIM4XrJcJWTg6/view?usp=sharing)">
&#x20;   \<img src="[https://img.shields.io/badge/▶\_Watch_Project_Demo-6366F1?style=for-the-badge&logo=google-drive&logoColor=white](https://img.shields.io/badge/▶_Watch_Project_Demo-6366F1?style=for-the-badge\&logo=google-drive\&logoColor=white)" alt="Project Demo" />
&#x20; \</a>
&#x20; \<a href="[https://github.com/vinaybabannavar-create/Enterprise-IT-Operations-Incident-Intelligence-Service-Reliability-Platform](https://github.com/vinaybabannavar-create/Enterprise-IT-Operations-Incident-Intelligence-Service-Reliability-Platform)">
&#x20;   \<img src="[https://img.shields.io/badge/GitHub-View_Repository-181717?style=for-the-badge&logo=github&logoColor=white](https://img.shields.io/badge/GitHub-View_Repository-181717?style=for-the-badge\&logo=github\&logoColor=white)" alt="GitHub Repository" />
&#x20; \</a>
\</p>

\<p>
&#x20; \<img src="[https://img.shields.io/badge/MERN-Full_Stack-47A248?style=flat-square](https://img.shields.io/badge/MERN-Full_Stack-47A248?style=flat-square)" />
&#x20; \<img src="[https://img.shields.io/badge/Architecture-Layered-6366F1?style=flat-square](https://img.shields.io/badge/Architecture-Layered-6366F1?style=flat-square)" />
&#x20; \<img src="[https://img.shields.io/badge/API-REST-0EA5E9?style=flat-square](https://img.shields.io/badge/API-REST-0EA5E9?style=flat-square)" />
&#x20; \<img src="[https://img.shields.io/badge/UI-Responsive-8B5CF6?style=flat-square](https://img.shields.io/badge/UI-Responsive-8B5CF6?style=flat-square)" />
\</p>

\</div>

---

## 📌 Table of Contents

1. [Project Overview](#-project-overview)
2. [The Problem](#-the-problem)
3. [Key Features](#-key-features)
4. [Technology Stack](#-technology-stack)
5. [System Architecture](#-system-architecture)
6. [How OpsPilot Works](#-how-opspilot-works)
7. [Incident Lifecycle](#-incident-lifecycle)
8. [Monitoring and Recovery](#-automated-monitoring-and-recovery)
9. [SLA Management](#-sla-management)
10. [Security and Reliability](#-security-and-reliability)
11. [API Reference](#-api-reference)
12. [Project Structure](#-project-structure)
13. [Installation and Setup](#-installation-and-setup)
14. [Demo Accounts](#-demo-accounts)
15. [Testing and Quality Assurance](#-testing-and-quality-assurance)
16. [Screenshots and Demonstration](#-screenshots-and-demonstration)
17. [Known Limitations](#-known-limitations)
18. [AI-Assisted Development](#-ai-assisted-development)
19. [Future Improvements](#-future-improvements)
20. [About the Developer](#-about-the-developer)

---

## 🚀 Project Overview

Modern applications depend on multiple interconnected services. When one service becomes unavailable, the failure can affect several downstream systems.

OpsPilot brings essential IT operations capabilities into one centralized platform.

It provides a structured environment where administrators and engineers can:

- Register and manage application services.
- Define relationships between dependent services.
- Monitor service health automatically.
- Identify the impact of service failures.
- Create, assign and track incidents.
- Monitor acknowledgement and resolution deadlines.
- Maintain a chronological incident activity timeline.
- Review operational reliability metrics.

### The engineering objective

Build a practical, maintainable and secure MERN application that demonstrates real-world backend engineering, frontend development, database management, API design, testing and system reliability concepts.

---

## 🎯 The Problem

IT operations teams often face several challenges:

| Challenge                                                   | OpsPilot Solution                                                          |
| ----------------------------------------------------------- | -------------------------------------------------------------------------- |
| Service outages are detected late.                          | Automated health monitoring with consecutive-failure detection.            |
| Duplicate incidents create confusion.                       | Database-level protection against duplicate active monitoring incidents.   |
| Downstream impact is difficult to understand.               | Dependency graph analysis and blast-radius calculation.                    |
| Multiple engineers may update the same incident.            | Optimistic concurrency control using version numbers.                      |
| SLA deadlines can be missed.                                | Automated SLA evaluation and in-app escalation.                            |
| Incident history can become inconsistent.                   | Transaction-based incident events and append-only application protections. |
| User-provided monitoring URLs can introduce security risks. | URL validation, DNS checks and redirect restrictions.                      |

---

## ✨ Key Features

### 1. Operations Dashboard

A centralized overview of the service environment.

- Service health distribution.
- Operational KPI cards.
- Active incident visibility.
- Live demo target simulator.
- Periodic data refresh.
- Quick access to important operations.

### 2. Service Registry

Manage the applications and infrastructure services that make up an environment.

- Register new services.
- Update service information.
- Manage ownership and teams.
- Track service health.
- View individual service details.
- Inspect recent health-check history.

### 3. Dependency Mapping and Blast Radius

Understand how services depend on one another.

- Define upstream and downstream dependencies.
- Detect circular dependencies using graph traversal.
- Calculate direct and indirect downstream impact.
- Display multi-hop blast-radius information.

**Example:** If a payment service becomes unavailable, OpsPilot can identify the downstream services that depend on it.

### 4. Incident Management

Manage incidents through a controlled workflow.

- Create incidents manually or through monitoring.
- Assign incidents to engineers.
- Set incident severity.
- Add investigation comments.
- Record root causes and resolution notes.
- Reopen resolved incidents when necessary.
- Maintain a chronological incident timeline.

### 5. Automated Health Monitoring

Monitor registered service endpoints automatically.

- Health checks run at a configured 60-second interval.
- Each request uses a 5-second timeout.
- Three consecutive failures mark a service as down.
- Two consecutive successful checks mark a service as healthy.
- Duplicate active monitoring incidents are prevented.
- Recovery is recorded in the incident timeline.

### 6. SLA Management and Escalation

Track acknowledgement and resolution targets according to incident severity.

- Automatic deadline calculation.
- Background SLA scanning.
- Inline SLA evaluation during important incident transitions.
- One-time breach flagging.
- In-app escalation to the owning team's lead.

### 7. Role-Based Access Control

OpsPilot supports three user roles:

| Role     | Capabilities                                                         |
| -------- | -------------------------------------------------------------------- |
| Admin    | Manage users, teams, services, dependencies and incident operations. |
| Engineer | View operations data and manage assigned or relevant incidents.      |
| Viewer   | Read-only access to dashboards, services and incidents.              |

Public registration creates viewer accounts. Administrative privileges are managed separately.

### 8. Incident Timeline and Audit History

Important incident activities are recorded as events.

Examples include:

- Incident creation.
- Status transitions.
- Assignment changes.
- Comments and investigation notes.
- Monitoring recovery events.
- SLA breach events.

Incident updates and their corresponding timeline events are written within the same MongoDB transaction.

### 9. Reliability Analytics

The analytics API provides operational metrics including:

- Mean Time to Acknowledge (MTTA).
- Mean Time to Resolve (MTTR).
- SLA compliance percentage.
- Incident severity breakdown.

### 10. Responsive User Interface

- Modern operations dashboard.
- Responsive navigation.
- Mobile-friendly incident cards.
- Service and incident detail pages.
- Workflow progress indicators.
- SLA countdown displays.
- Clear status and severity indicators.

---

## 🧰 Technology Stack

OpsPilot uses the MERN stack with additional libraries for validation, security, data fetching and testing.

### Frontend

\<p>   \<img src="[https://img.shields.io/badge/React_18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB](https://img.shields.io/badge/React_18-20232A?style=for-the-badge\&logo=react\&logoColor=61DAFB)" />   \<img src="[https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge\&logo=vite\&logoColor=white)" />   \<img src="[https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge\&logo=tailwindcss\&logoColor=white)" /> \</p>

| Technology     | Purpose                                    |
| -------------- | ------------------------------------------ |
| React 18       | Component-based user interface             |
| Vite           | Frontend development and production builds |
| Tailwind CSS   | Responsive styling                         |
| React Router   | Client-side navigation                     |
| TanStack Query | Server-state management and polling        |
| JavaScript     | Frontend application logic                 |

### Backend

\<p>   \<img src="[https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white](https://img.shields.io/badge/Node.js-339933?style=for-the-badge\&logo=nodedotjs\&logoColor=white)" />   \<img src="[https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white](https://img.shields.io/badge/Express.js-000000?style=for-the-badge\&logo=express\&logoColor=white)" />   \<img src="[https://img.shields.io/badge/Mongoose-880000?style=for-the-badge&logo=mongoose&logoColor=white](https://img.shields.io/badge/Mongoose-880000?style=for-the-badge\&logo=mongoose\&logoColor=white)" />   \<img src="[https://img.shields.io/badge/Zod-3E67B1?style=for-the-badge&logo=zod&logoColor=white](https://img.shields.io/badge/Zod-3E67B1?style=for-the-badge\&logo=zod\&logoColor=white)" /> \</p>

| Technology | Purpose                            |
| ---------- | ---------------------------------- |
| Node.js    | Server-side JavaScript runtime     |
| Express.js | REST API development               |
| Mongoose   | MongoDB object modelling           |
| Zod        | Request and environment validation |
| JWT        | Authentication                     |
| bcrypt     | Password hashing                   |
| Helmet     | HTTP security headers              |

### Database and Testing

\<p>   \<img src="[https://img.shields.io/badge/MongoDB_Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white](https://img.shields.io/badge/MongoDB_Atlas-47A248?style=for-the-badge\&logo=mongodb\&logoColor=white)" />   \<img src="[https://img.shields.io/badge/Jest-C21325?style=for-the-badge&logo=jest&logoColor=white](https://img.shields.io/badge/Jest-C21325?style=for-the-badge\&logo=jest\&logoColor=white)" />   \<img src="[https://img.shields.io/badge/GitHub_Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white](https://img.shields.io/badge/GitHub_Actions-2088FF?style=for-the-badge\&logo=githubactions\&logoColor=white)" /> \</p>

| Technology         | Purpose                                |
| ------------------ | -------------------------------------- |
| MongoDB Atlas      | Persistent database                    |
| MongoMemoryReplSet | In-memory replica-set test environment |
| Jest               | Automated testing                      |
| Supertest          | API integration testing                |
| GitHub Actions     | Continuous integration                 |

---

## 🏗️ System Architecture

OpsPilot follows a layered backend architecture.

The application is deployed as a single service. Express handles API requests and serves the compiled React application in production.

```mermaid
flowchart TD
    User["User / Browser"]
    UI["React 18 + Vite + Tailwind"]
    API["Express REST API"]
    Auth["Authentication & RBAC"]
    Routes["API Routes"]
    Controllers["Controllers"]
    Services["Business Logic Services"]
    DB[("MongoDB Atlas")]
    Jobs["Background Monitoring & SLA Jobs"]
    Target["Monitored Service Endpoints"]

    User --> UI
    UI --> API
    API --> Auth
    Auth --> Routes
    Routes --> Controllers
    Controllers --> Services
    Services --> DB
    Jobs --> Services
    Jobs --> Target
```

### Backend request flow

1. The frontend sends an API request.
2. Express receives and routes the request.
3. Authentication middleware validates the session.
4. Authorization middleware checks the user's role.
5. Validation middleware checks the request data.
6. Controllers handle HTTP-level operations.
7. Service modules execute business logic.
8. Mongoose interacts with MongoDB.
9. The response is returned using a consistent API format.

### Consistent error handling

API errors follow a centralized structure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The supplied data is invalid.",
    "details": {}
  }
}
```

---

## 🔄 How OpsPilot Works

The main operational workflow connects service monitoring, incident management and recovery.

```mermaid
flowchart TD
    A["Register Application Service"] --> B["Configure Dependencies"]
    B --> C["Monitor Service Health"]
    C --> D{"Health Check Result"}
    D -->|"Healthy"| E["Continue Monitoring"]
    D -->|"Repeated Failures"| F["Mark Service Down"]
    F --> G["Create Monitoring Incident"]
    G --> H["Calculate Blast Radius"]
    H --> I["Assign Engineer"]
    I --> J["Acknowledge & Investigate"]
    J --> K["Track SLA"]
    K --> L["Record Root Cause & Fix"]
    L --> M["Resolve Incident"]
    M --> N["Close or Reopen"]
```

---

## 🔁 Incident Lifecycle

Incidents follow a controlled state machine.

```mermaid
stateDiagram-v2
    [*] --> open
    open --> acknowledged
    acknowledged --> investigating
    investigating --> resolved
    resolved --> closed
    resolved --> open: Reopen
    closed --> [*]
```

### Workflow rules

| Transition                   | Requirement                                   |
| ---------------------------- | --------------------------------------------- |
| Open → Acknowledged          | Valid incident version                        |
| Acknowledged → Investigating | Valid incident version                        |
| Investigating → Resolved     | Root cause and fix notes required             |
| Resolved → Closed            | Valid incident version                        |
| Resolved → Open              | Reopen action with recalculated SLA deadlines |

Every mutation uses optimistic concurrency control.

If an outdated version is submitted, the API returns:

`409 VERSION_CONFLICT`

This prevents stale updates from silently overwriting newer incident information.

---

## ❤️ Automated Monitoring and Recovery

The monitoring engine periodically checks configured service endpoints.

### Monitoring configuration

| Setting                               |      Value |
| ------------------------------------- | ---------: |
| Monitoring interval                   | 60 seconds |
| HTTP request timeout                  |  5 seconds |
| Consecutive failures to mark down     |          3 |
| Consecutive successes to mark healthy |          2 |
| Health-check retention                |     7 days |

### Monitoring workflow

```mermaid
flowchart TD
    A["Scheduled Monitoring Tick"] --> B["Validate Monitoring URL"]
    B --> C["Perform HTTP Health Check"]
    C --> D{"Response Result"}
    D -->|"Successful"| E["Increment Success Counter"]
    D -->|"Failed / Timeout"| F["Increment Failure Counter"]
    F --> G{"3 Consecutive Failures?"}
    G -->|"No"| H["Mark Degraded"]
    G -->|"Yes"| I["Mark Down"]
    I --> J["Check Existing Active Incident"]
    J --> K["Create Incident If None Exists"]
    E --> L{"2 Consecutive Successes?"}
    L -->|"No"| M["Continue Monitoring"]
    L -->|"Yes"| N["Mark Healthy & Record Recovery"]
```

A recovered service does not automatically resolve its incident. An engineer remains responsible for verifying the recovery and resolving the incident.

---

## ⏱️ SLA Management

OpsPilot calculates acknowledgement and resolution deadlines according to incident severity.

| Severity | Acknowledgement Target | Resolution Target |
| -------- | ---------------------: | ----------------: |
| SEV1     |             15 minutes |       240 minutes |
| SEV2     |             30 minutes |       480 minutes |
| SEV3     |            120 minutes |     1,440 minutes |
| SEV4     |            480 minutes |     4,320 minutes |

### SLA behaviour

- Deadlines are calculated when incidents are created.
- Acknowledgement and resolution targets are evaluated.
- Background scanning checks for SLA breaches.
- Important incident transitions also perform inline SLA evaluation.
- Each breach is flagged once.
- Breaches are escalated in-app to the owning team's lead.
- Reopening an incident recalculates the relevant deadlines.

The `SLA_TIME_SCALE` environment variable can be used to accelerate SLA deadlines during demonstrations.

---

## 🔐 Security and Reliability

Security and data consistency are important parts of OpsPilot's implementation.

### Authentication and access control

- JWT-based authentication.
- HTTP-only authentication cookies.
- SameSite cookie configuration.
- bcrypt password hashing.
- Role-based authorization.
- Authentication rate limiting.
- Disabled-user access protection.

### Monitoring URL protection

User-configured health-check URLs are treated as untrusted input.

The application:

- Restricts URLs to HTTP and HTTPS.
- Rejects embedded credentials.
- Resolves DNS records before health-check requests.
- Blocks private, loopback and link-local destinations.
- Rejects redirects using manual redirect handling.
- Revalidates URLs when monitoring checks execute.

### Database consistency

- MongoDB transactions for important incident operations.
- Optimistic concurrency using incident versions.
- Partial unique indexes to prevent duplicate active monitor incidents.
- Application-level append-only protections for incident events.
- Database indexes for query performance and retention.

---

## 🔌 API Reference

All API routes use the `/api` prefix.

### Health and Authentication

| Method | Endpoint           | Access           |
| ------ | ------------------ | ---------------- |
| GET    | `/api/health`      | Public           |
| POST   | `/api/auth/signup` | Public           |
| POST   | `/api/auth/login`  | Public           |
| POST   | `/api/auth/logout` | Public / Session |
| GET    | `/api/auth/me`     | Authenticated    |

### User Management

| Method | Endpoint               | Access           |
| ------ | ---------------------- | ---------------- |
| GET    | `/api/users`           | Admin            |
| POST   | `/api/users`           | Admin            |
| PATCH  | `/api/users/:id`       | Admin            |
| GET    | `/api/users/assignees` | Admin / Engineer |

### Teams

| Method | Endpoint         | Access        |
| ------ | ---------------- | ------------- |
| GET    | `/api/teams`     | Authenticated |
| POST   | `/api/teams`     | Admin         |
| PATCH  | `/api/teams/:id` | Admin         |
| DELETE | `/api/teams/:id` | Admin         |

### Services

| Method | Endpoint            | Access        |
| ------ | ------------------- | ------------- |
| GET    | `/api/services`     | Authenticated |
| GET    | `/api/services/:id` | Authenticated |
| POST   | `/api/services`     | Admin         |
| PATCH  | `/api/services/:id` | Admin         |
| DELETE | `/api/services/:id` | Admin         |

### Incidents

| Method | Endpoint                        | Access           |
| ------ | ------------------------------- | ---------------- |
| GET    | `/api/incidents`                | Authenticated    |
| GET    | `/api/incidents/:id`            | Authenticated    |
| POST   | `/api/incidents`                | Admin / Engineer |
| PATCH  | `/api/incidents/:id/transition` | Admin / Engineer |
| PATCH  | `/api/incidents/:id/assign`     | Admin / Engineer |
| POST   | `/api/incidents/:id/comments`   | Admin / Engineer |
| GET    | `/api/incidents/:id/similar`    | Authenticated    |

Incident listing supports search, status, severity, service filtering and pagination.

### Analytics and Demo

| Method | Endpoint                 | Access        |
| ------ | ------------------------ | ------------- |
| GET    | `/api/analytics/summary` | Authenticated |
| GET    | `/api/demo/target`       | Public        |
| GET    | `/api/demo/status`       | Authenticated |
| POST   | `/api/demo/break`        | Admin         |
| POST   | `/api/demo/restore`      | Admin         |
| POST   | `/api/demo/run-monitor`  | Admin         |

---

## 📁 Project Structure

```text
OpsPilot/
│
├── .github/
│   └── workflows/
│       └── ci.yml
│
├── client/
│   └── src/
│       ├── api/
│       ├── components/
│       ├── features/
│       ├── hooks/
│       └── pages/
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── jobs/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   └── validators/
│   │
│   └── tests/
│
├── docs/
│   └── CODE0_LOG.md
│
├── .env.example
├── render.yaml
└── README.md
```

### Architecture responsibilities

| Folder                   | Responsibility                               |
| ------------------------ | -------------------------------------------- |
| `client/src/api`         | Frontend API communication                   |
| `client/src/components`  | Shared UI components                         |
| `client/src/features`    | Feature-specific UI modules                  |
| `client/src/hooks`       | Authentication and reusable hooks            |
| `client/src/pages`       | Application pages                            |
| `server/src/config`      | Environment and database configuration       |
| `server/src/controllers` | HTTP request handling                        |
| `server/src/jobs`        | Scheduled monitoring and SLA tasks           |
| `server/src/middleware`  | Authentication, authorization and validation |
| `server/src/models`      | MongoDB schemas and indexes                  |
| `server/src/routes`      | API route definitions                        |
| `server/src/services`    | Core business logic                          |
| `server/src/utils`       | Shared utility functions                     |
| `server/src/validators`  | Request validation schemas                   |
| `server/tests`           | Automated backend and API tests              |

---

## 💻 Installation and Setup

Follow these steps to run OpsPilot locally on Windows.

### Prerequisites

Install the following:

- Node.js 20 LTS.
- npm.
- MongoDB Atlas account, or use the in-memory demo mode.

Check your installations:

```powershell
node -v
npm -v
```

### Step 1 — Clone the repository

```powershell
git clone https://github.com/vinaybabannavar-create/Enterprise-IT-Operations-Incident-Intelligence-Service-Reliability-Platform.git

cd Enterprise-IT-Operations-Incident-Intelligence-Service-Reliability-Platform
```

### Step 2 — Install dependencies

```powershell
npm --prefix server install
npm --prefix client install
```

### Step 3 — Configure environment variables

Create your local environment file:

```powershell
Copy-Item .env.example .env
```

Open the file:

```powershell
notepad .env
```

Configure the required values:

| Variable                | Description                                     |
| ----------------------- | ----------------------------------------------- |
| `MONGODB_URI`           | MongoDB Atlas connection string                 |
| `JWT_SECRET`            | Strong secret used for JWT signing              |
| `ALLOW_PRIVATE_TARGETS` | Allows local private targets during development |
| `SLA_TIME_SCALE`        | Optional SLA timing multiplier                  |

Example development configuration:

```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=replace_with_a_long_random_secret
ALLOW_PRIVATE_TARGETS=true
SLA_TIME_SCALE=0.05
```

**Important:** Never commit your actual `.env` file, MongoDB credentials or JWT secret to GitHub. Use `ALLOW_PRIVATE_TARGETS=false` in production.

### Step 4 — Seed sample data

For persistent MongoDB Atlas storage:

```powershell
npm run seed
```

The seed process creates sample users, teams, services and incidents.

### Step 5 — Build the frontend

```powershell
npm run build
```

### Step 6 — Start the application

```powershell
npm start
```

Open your browser:

```text
http://localhost:4000
```

### Alternative — In-memory demo mode

If you want to explore the application without configuring MongoDB Atlas:

```powershell
npm run build
npm run demo:memory
```

Then open:

```text
http://localhost:4000
```

**Note:** In-memory demo data resets when the process stops.

### Development mode

For frontend and backend development with hot reload, open two terminals.

Terminal 1:

```powershell
npm run dev:server
```

Terminal 2:

```powershell
npm run dev:client
```

Open:

```text
http://localhost:5173
```

---

## 🔑 Demo Accounts

The following accounts are created by the development seed process.

| Role     | Email                   | Password       |
| -------- | ----------------------- | -------------- |
| Admin    | `admin@opspilot.local`  | `ChangeMe123!` |
| Engineer | `priya@opspilot.local`  | `Engineer123!` |
| Viewer   | `viewer@opspilot.local` | `Viewer123!`   |

The login screen also provides quick-fill options for demonstration.

**Security note:** These are development demonstration credentials. Change or remove default credentials before using a public deployment.

---

## 🧪 Testing and Quality Assurance

OpsPilot includes automated tests for important backend workflows and API behaviour.

### Run the checks

```powershell
npm run lint
```

```powershell
npm test
```

```powershell
npm run build
```

### Testing coverage

| Area            | Scenarios                                               |
| --------------- | ------------------------------------------------------- |
| Authentication  | Signup, login, cookies and disabled-user protection     |
| RBAC            | Admin, engineer and viewer permissions                  |
| Services        | CRUD operations and validation                          |
| SSRF protection | Private IPs, DNS resolution and redirects               |
| Dependencies    | Cycle detection and multi-hop blast radius              |
| Incidents       | Lifecycle transitions and required resolution notes     |
| Concurrency     | Stale version conflict handling                         |
| Timeline        | Incident event consistency and append-only protections  |
| Monitoring      | Consecutive failures, recovery and duplicate prevention |
| SLA             | Deadline calculation, breach detection and escalation   |
| Analytics       | MTTA, MTTR and SLA metrics                              |
| Seed            | Sample data creation and verification                   |

The automated test environment uses Jest, Supertest and an in-memory MongoDB replica set for transaction-related testing.

---

## 🖥️ Screenshots and Demonstration

### Project Walkthrough

🎬 [**Watch the OpsPilot Demonstration**](https://drive.google.com/file/d/1mLjhUGzDcjvAr50YUGapIM4XrJcJWTg6/view?usp=sharing)

### Application Screenshots

Add actual screenshots to the repository under `docs/screenshots/` and uncomment the corresponding image entries below.

| Screen           | Description                              |
| ---------------- | ---------------------------------------- |
| Login            | Authentication and demo account access   |
| Dashboard        | Service health and incident overview     |
| Services         | Service registry and health status       |
| Service Details  | Dependencies and blast-radius analysis   |
| Incidents        | Incident listing and filtering           |
| Incident Details | Workflow, SLA countdown and timeline     |
| Admin Console    | Users, teams and administrative controls |

Example screenshot embedding:

```markdown
![OpsPilot Dashboard](docs/screenshots/dashboard.png)

![Incident Management](docs/screenshots/incidents.png)

![Service Details](docs/screenshots/service-details.png)
```

---

## ⚠️ Known Limitations

OpsPilot documents the following engineering limitations:

### 1. DNS Rebinding (TOCTOU)

Health-check URLs are validated through DNS resolution immediately before the request and redirects are blocked. However, resolved IP addresses are not pinned at the TCP socket connection layer. A DNS rebinding race condition is therefore still possible.

### 2. Single-instance background scheduling

Monitoring and SLA jobs currently run inside the application process using scheduled intervals and in-memory mutex protection.

A horizontally scaled production deployment would require distributed locking or an external worker system.

### 3. Free-tier hosting behaviour

On a free Render instance, the service may sleep after inactivity. During sleep, scheduled monitoring and SLA scans are paused until the instance wakes up.

These limitations are documented to make future production improvements clear.

---

## 🤖 AI-Assisted Development

AI tools were used as development assistance during the engineering process, with implementation review and independent validation treated as important parts of the workflow.

### Antigravity — Engineering Assistance

Antigravity was used as an engineering pair-programming assistant for planning, implementation, debugging and development support.

Areas of assistance included:

- Backend architecture and API development.
- Mongoose models and database operations.
- Authentication and role-based authorization.
- Incident lifecycle and SLA logic.
- Monitoring and dependency graph implementation.
- React components and application UI.
- Automated testing and debugging.

### Code0 — VS Code Extension

The assessment specifically requests documentation of 3–5 activities completed with the Code0 VS Code extension.

The project includes:

`docs/CODE0_LOG.md`

This file is intended to document the actual Code0 activities, including:

1. The task and development context.
2. How Code0 assisted.
3. What was independently verified.
4. The outcome and relevant changes.

**Important:** Record only tasks actually performed with Code0. Antigravity assistance and independent testing should not be represented as Code0 usage.

---

## 🔮 Future Improvements

Potential next steps for evolving OpsPilot include:

- Distributed background job scheduling.
- Real-time incident updates using WebSockets.
- Email and messaging-based alert notifications.
- Advanced service dependency visualization.
- Historical reliability trends and reporting.
- More extensive integration and end-to-end testing.
- Production-grade DNS-to-socket IP pinning for health checks.
- Centralized observability and structured logging.

---

## 👨‍💻 About the Developer

**Vinay Babannavar**

Final-year Computer Science and Engineering student at T. John Institute of Technology, Bengaluru, graduating in 2027.

Interested in full-stack development, backend engineering, AI/ML and building practical software solutions.

\<p>
&#x20; \<a href="[https://github.com/vinaybabannavar-create](https://github.com/vinaybabannavar-create)">
&#x20;   \<img src="[https://img.shields.io/badge/GitHub-vinaybabannavar--create-181717?style=for-the-badge&logo=github](https://img.shields.io/badge/GitHub-vinaybabannavar--create-181717?style=for-the-badge\&logo=github)" />
&#x20; \</a>
&#x20; \<a href="[https://www.linkedin.com/in/vinay-babannavar-0057b6339](https://www.linkedin.com/in/vinay-babannavar-0057b6339)">
&#x20;   \<img src="[https://img.shields.io/badge/LinkedIn-Vinay_Babannavar-0A66C2?style=for-the-badge&logo=linkedin](https://img.shields.io/badge/LinkedIn-Vinay_Babannavar-0A66C2?style=for-the-badge\&logo=linkedin)" />
&#x20; \</a>
\</p>

---

\<div align="center">

### Built with engineering discipline and a focus on reliability.

**OpsPilot — Understand incidents. Protect services. Improve reliability.**

\</div>
