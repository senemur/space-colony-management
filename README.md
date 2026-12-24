# 🚀 Space Colony Management

[![CI — Build, Test & Docker Verify](https://github.com/senemur/space-colony-management/actions/workflows/ci.yml/badge.svg)](https://github.com/senemur/space-colony-management/actions/workflows/ci.yml)
![.NET 10](https://img.shields.io/badge/.NET-10.0-512BD4?logo=dotnet&logoColor=white)
![Next.js 16](https://img.shields.io/badge/Next.js-16.4-000000?logo=nextdotjs&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-3D%20Mars%20Base-000000?logo=threedotjs&logoColor=white)
![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Docker Ready](https://img.shields.io/badge/Docker-Compose%20Ready-2496ED?logo=docker&logoColor=white)

A full-stack 3D Mars colony management & strategy simulation built with **ASP.NET Core (.NET 10) Clean Architecture + CQRS** on the backend and **Next.js 16 (React 19, TypeScript, Three.js 3D Engine, TanStack Query v5, Tailwind CSS v4)** on the frontend.

Manage multiple Mars colonies (**Ares Prime**, **Olympus Station**, **Arcadia Base**), drive a Mars Rover across an interactive 3D surface, complete indoor station missions wired directly to live backend state, trade on a fluctuating Earth Cargo Market, transfer supplies between colonies, resolve choice-based strategic crises, and track 10-Sol resource trends & claimable campaign milestones.

---

## 📸 Screenshots

| 🪐 3D Mars Koloni Görünümü | 🔬 Teknoloji & Araştırma Ağacı (Sprint 7) |
|:---:|:---:|
| ![3D Mars Koloni Görünümü](docs/images/scm1.jpg) | ![Mars Teknoloji ve Araştırma Ağacı](docs/images/scm2.jpg) |

<p align="center">
  <img src="docs/images/scm3.jpg" alt="Çevrimdışı İlerleme Raporu" width="600" />
  <br />
  <em>⏱️ Çevrimdışı İlerleme (Offline Progression) Raporu (Sprint 4)</em>
</p>

---

## ✨ Key Features

### 🪐 3D Mars Base & Interactive Exploration (`/colony`)
- **Three.js 3D Colony Explorer:** Walk in FPS/TPS camera mode across proportionally scaled Mars buildings (`Solar Panel`, `Habitat`, `Greenhouse`, `Water Extractor`, `Mine`, `Research Lab`), dynamic building level rings/pylons, animated colonists, and live weather particles synced to backend colony events.
- **Drivable Mars Rover:** Drive across the Martian terrain with OBB/circle building collision physics and geological surface anomaly collection.
- **Indoor Station Missions:** Enter buildings and aim at interactive task stations wired directly to the backend API (completing a station updates live colony resources and stats).
- **Procedural Web Audio Sound Engine & Rocket Launch FX:** Synthesized ambient Mars wind, Rover motor hum, mission chimes, and animated supply rocket launches.

### 📈 Strategy, Economy & Simulation Depth
- **Multi-Colony Management:** Seamlessly switch between colonies (`Ares Prime`, `Olympus Station`, `Arcadia Base`) with isolated dashboards, rosters, buildings, research, and events.
- **Global Auto-Sol Simulation Clock:** Pause, run `1x` / `2x` real-time Sol progression, or manually advance `+1 Sol` with automatic resource production, consumption, construction, research, and event evaluation.
- **Inter-Colony Resource Transfer:** Ship Food, Water, Minerals, or Credits between your Mars bases (`POST /api/colonies/{id}/transfer`).
- **Dynamic Earth Cargo Market (`/trade`):** Sol-based fluctuating prices for buying/selling colony commodities (`GET/POST /api/colonies/{id}/market`).
- **Choice-Based Strategic Crises (`/events`):** Interactive emergency scenarios (e.g., Dust Storms, Solar Flares, Reactor Overloads) with risk/reward decisions persisted to colony history (`POST /api/events/{eventId}/resolve`).
- **Offline Progression:** Automatically calculates elapsed time since last activity and simulates missed Sols upon return.

### 📊 Analytics & Campaign Milestones (`/`)
- **10-Sol Resource Trend Charts:** Interactive SVG multi-metric visualization (Food, Water, Energy, Oxygen, Minerals) with hover tooltips and per-Sol net production vs. consumption balance cards (`GET /api/colonies/{id}/analytics`).
- **8 Claimable Colony Milestones:** Server-verified campaign achievements (`FIRST_GREENHOUSE`, `UPGRADE_MASTER`, `CREW_EXPANSION`, `TECH_PIONEER`, `MARS_EXPLORER`, `TRADE_TYCOON`, `INDUSTRIAL_GIANT`, `SOL_SURVIVOR`) with instant credit rewards and duplicate-claim protection (`POST /api/colonies/{id}/milestones/{code}/claim`).

---

## 🐳 Quick Start with Docker Compose (Recommended)

Run the entire stack (**PostgreSQL 16 + .NET 10 WebAPI + Next.js 16 Frontend**) with a single command:

```bash
# 1. (Optional) Copy environment template and customize credentials
cp .env.example .env

# 2. Build and start all services
docker compose up --build -d
```

Once healthy:
- **Frontend App:** http://localhost:3000
- **Backend Swagger UI:** http://localhost:5275/swagger
- **Backend Health Check:** http://localhost:5275/health

Stop and remove containers:
```bash
docker compose down
# Add -v to also reset the PostgreSQL data volume
```

> **Automatic Migration & Seeding:** In Docker Compose, `AutoMigrateAndSeed=true` automatically applies all EF Core migrations to PostgreSQL, seeds the 3 Mars colonies (`Ares Prime`, `Olympus Station`, `Arcadia Base`), and synchronizes PostgreSQL `Id` sequences.

---

## 💻 Manual Local Development

### Prerequisites
- [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0)
- [Node.js 20+](https://nodejs.org/)
- PostgreSQL 16 *(optional — Backend automatically falls back to an In-Memory seeded database if PostgreSQL is unreachable)*

### 1. Start Backend (.NET 10 WebAPI)
```bash
dotnet run --project Backend/src/WebAPI/WebAPI.csproj
# Runs on http://localhost:5275 (Swagger at http://localhost:5275/swagger)
```

### 2. Start Frontend (Next.js 16)
```bash
cd Frontend
npm install
npm run dev
# Runs on http://localhost:3000
```

### 3. Run Automated Tests & Checks
```bash
# Backend xUnit v3 Test Suite (67/67 tests)
dotnet run --project Backend/tests/Application.Tests/Application.Tests.csproj

# Frontend TypeScript & Production Build
cd Frontend && npx tsc --noEmit && npm run build
```

---

## ⚙️ CI/CD Pipeline (GitHub Actions)

Every push and pull request to `main` automatically runs [`.github/workflows/ci.yml`](.github/workflows/ci.yml) across 3 stages:

1. **`backend-ci`** — Restores NuGet packages, builds `WebAPI` in `Release` mode, and runs all **67 xUnit v3 tests**.
2. **`frontend-ci`** — Installs locked npm dependencies (`npm ci`), runs strict TypeScript type-checking (`tsc --noEmit`), and verifies the standalone Next.js production build.
3. **`docker-verify`** — Validates `docker-compose.yml` schema and builds both the multi-stage Backend and Frontend Docker images with Buildx caching.

---

## 🧱 Architecture

The project uses **Clean Architecture + CQRS (MediatR)** on the backend and a **Feature-Based Architecture** on the frontend.

### Backend (`Backend/`)
```text
Backend/
├── Dockerfile                         (Multi-stage .NET 10 SDK -> ASP.NET Runtime)
├── src/
│   ├── Domain/                        (Entities, Value Objects, Enums)
│   ├── Application/                   (CQRS Commands, Queries, Validators, DTOs, Rules)
│   ├── Persistence/                   (EF Core BaseDbContext, Migrations, Repositories, DbInitializer)
│   ├── Infrastructure/                (External & Cross-Cutting Integrations)
│   ├── corePackages/                  (Reusable Core.Application, Core.Persistence, Core.Security, Logging)
│   └── WebAPI/                        (ASP.NET Core Controllers, Health Probe, RFC 7807 Middleware, Serilog)
└── tests/
    └── Application.Tests/             (67 xUnit v3 Unit & Integration Tests)
```

### Frontend (`Frontend/src/`)
```text
Frontend/
├── Dockerfile                         (Multi-stage Node 20 Alpine -> Next.js Standalone Runner)
└── src/
    ├── app/                           (App Router: /, /colony, /buildings, /colonists, /research, /exploration, /events, /trade, /login, /register)
    ├── features/
    │   ├── game-3d/                   (Three.js 3D Engine: mars3d.js, interiors.js, soundEngine.js, Mars3DView)
    │   ├── colony/                    (Overview, 3D Mars Globe, ResourceTrendsChart, ColonyMilestonesPanel, Auto-Sol)
    │   ├── buildings/                 (Construction, Upgrades, Worker Assignment)
    │   ├── colonists/                 (Crew Roster, Morale/Health/Stamina)
    │   ├── research/                  (Tech Tree & Prerequisites)
    │   ├── exploration/               (Surface Missions & Risk/Reward)
    │   ├── events/                    (Event Feed & Interactive Crisis Decisions)
    │   ├── trade/                     (Earth Cargo Market & Inter-Colony Transfers)
    │   └── auth/                      (Login & Register)
    └── shared/                        (Navbar, Auto-Sol Bar, Axios Client, TanStack Query & Toast Providers)
```

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | C#, .NET 10, ASP.NET Core Web API, SignalR (WebSockets), MediatR (CQRS), FluentValidation, AutoMapper, Entity Framework Core, Serilog |
| **Database** | PostgreSQL 16 (Supabase / Docker) with automatic In-Memory fallback for zero-setup dev |
| **Frontend** | Next.js 16.4 (App Router, Standalone Output), React 19, TypeScript 5, Three.js, `@microsoft/signalr`, TanStack Query v5, Axios, Tailwind CSS v4, Lucide React |
| **Testing** | xUnit v3 (`72/72` passing tests), Microsoft Testing Platform, EF Core InMemory |
| **DevOps** | Docker (Multi-Stage Builds), Docker Compose, GitHub Actions CI/CD |

---

## 🗺️ Development Roadmap

- [x] **Sprint 0 — Game Design:** Colony rules, resources, buildings, colonists, research, events, exploration, offline progression.
- [x] **Sprint 1 — Project Setup:** Clean Architecture solution, EF Core + PostgreSQL migrations, seed data, DI setup.
- [x] **Sprint 2 — User & Colony:** Authentication, multi-colony creation & selection, initial resources/crew/buildings, Dashboard.
- [x] **Sprint 3 — Resource System:** Hybrid production/consumption model, storage capacity, validation.
- [x] **Sprint 4 — Offline Progression:** Elapsed-time simulation for resources, construction, research, events, and missions.
- [x] **Sprint 5 — Building System:** Construction, upgrades, power balance, worker capacity & assignment.
- [x] **Sprint 6 — Colonists:** Individual crew roster, health/morale/stamina, building assignments.
- [x] **Sprint 7 — Research:** Multi-branch tech tree, prerequisites, costs, durations, production bonuses.
- [x] **Sprint 8 — Random Events:** Dynamic positive & negative colony events with durations and history.
- [x] **Sprint 9 — Exploration:** Risk/reward Mars surface missions, costs, Sol timers, mission history.
- [x] **Sprint 10 — Polish & Testing:** RFC 7807 error handling, Serilog rolling file logs, FluentValidation, Toast/Skeleton UI, xUnit suite.
- [x] **Enhancement 1 — 3D Mars Base & Rover:** Live backend-synced 3D colony, indoor station missions, drivable Rover with building collision physics, proportional scaling, Web Audio SFX, rocket launch FX.
- [x] **Enhancement 2 — Strategy & Economy Depth:** Inter-colony transfers, dynamic Earth Cargo Market (`/trade`), choice-based crisis decisions, global Auto-Sol simulation clock.
- [x] **Enhancement 3 — Analytics & Milestones:** 10-Sol SVG resource trend charts, per-Sol net balance cards, 8 server-verified claimable colony milestones (`67/67` tests).
- [x] **Enhancement 4 — DevOps, Docker & CI/CD:** Multi-stage Backend/Frontend Dockerfiles, `docker-compose.yml` (Postgres + API + Web), `/health` endpoint, auto-migrate + sequence sync, GitHub Actions CI workflow.
- [x] **Enhancement 5 — Real-Time SignalR Synchronization:** ASP.NET Core SignalR Hub (`/hubs/colony`), colony group subscriptions (`colony-{id}`), Clean Architecture `IColonyRealtimeNotifier`, live push events across Sol advances, inter-colony transfers, trades, crises, milestones, buildings & 3D actions, Frontend `RealtimeProvider` with smart TanStack Query invalidation, 3D scene refresh & live Navbar status stream (`72/72` tests).
