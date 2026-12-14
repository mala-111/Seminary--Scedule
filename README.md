# Seminary Schedule — Automatic Timetable System

A full-stack system that builds a school timetable for a seminary.
Each teacher logs in and fills in her constraints (weekly hours, subjects, busy hours, preferred day off and more).
The administrator manages the school data, and a scheduling engine places every lesson in the weekly grid according to hard and soft rules.

![CI](https://github.com/mala-111/Seminary--Scedule/actions/workflows/ci-cd.yml/badge.svg)

## Features

**Teacher**
- Login with name and personal employee code
- Weekly hours, homeroom teacher (yes / no), grouping teacher (yes / no)
- Subjects she teaches, hours that are already booked, and 3 priorities for a day off
- The classes her daughters study in (taken into account when scheduling)
- Personal timetable view

**Administrator**
- Manage subjects, employees, classes and grades
- Timetable settings: school hours, working days, minimum lessons per day, maximum consecutive lessons
- Weekly hour requirements per subject and class
- Manage administrator users

**Scheduling engine**
- Builds the weekly time grid from the school settings
- Turns class and subject requirements into lesson demands and places them by priority
- Hard rules, checked for every placement: the slot is free and not blocked, the teacher is available (not in her booked hours), she is qualified and allowed to teach the subject, she has weekly hours left, and she does not teach her own daughter's class
- Soft rules, through slot scoring: the teacher's day-off priorities (first, second and third choice) lower the score of those days
- Scores each free slot and picks the best teacher for it

## Architecture

```
┌──────────────┐  HTTP /api  ┌──────────────────────┐       ┌──────────────┐
│ React client │ ──────────► │ ASP.NET Core Web API │ ────► │  SQL Server  │
│  (nginx)     │             │  (EF Core)           │       │              │
└──────────────┘             └──────────────────────┘       └──────▲───────┘
                                                                   │
                                       ┌─────────────────────────┐ │
                                       │ Scheduling engine       │─┘
                                       │ (Node.js + TypeScript)  │ reads data, writes the timetable
                                       └─────────────────────────┘
```

| Folder | What it is | Tech |
|---|---|---|
| `client/` | Web UI for teachers and the administrator | React 19, TypeScript, Redux Toolkit, React Router, MUI, Tailwind, Vite |
| `server/` | REST API, data model, migrations, history tables | .NET 10, ASP.NET Core Web API, Entity Framework Core, SQL Server, Swagger |
| `logic-server/` | Scheduling engine | Node.js, TypeScript, mssql |
| `server.Tests/` | API tests | xUnit, EF Core InMemory |

## Testing

| Part | Tests | Tools |
|---|---|---|
| Client | 52 tests in 14 files: components, forms, login, Redux slices and async thunks | Vitest, React Testing Library, user-event, MSW |
| Server | 53 tests: all controllers, against an in-memory database (a separate database per test) | xUnit, EF Core InMemory |

```bash
# client
cd client
npm ci
npm test -- --run

# server
dotnet test Seminary--Scedule.sln
```

## CI/CD

GitHub Actions (`.github/workflows/ci-cd.yml`) runs on every push to `main`:

1. **CI**: runs the server tests (`dotnet test`) and the client tests (Vitest)
2. **Build & push**: only if all tests pass, builds the Docker images and pushes them to Docker Hub
3. **Deploy**: pulls the new images on the server over SSH and restarts the containers

## Running locally

### With Docker

```bash
docker compose up --build
```

- App: http://localhost
- API: http://localhost:8080

### Without Docker (for development)

Requirements: .NET 10 SDK, Node.js 20+, SQL Server.

```bash
# 1. database (or use your own SQL Server and update the connection string in server/appsettings.json)
docker compose up -d sqlserver

# 2. API — applies migrations and seed data on start
cd server
dotnet run

# 3. client — /api is proxied to http://localhost:8080
cd client
npm ci
npm run dev
```

### Running the scheduling engine

After the teachers and the administrator have entered the data:

```bash
cd logic-server
npm ci
npm run dev
```

The engine reads the data from the database, builds the timetable and saves it.

### Demo login

- Administrator: `adminaration` / `1234`
- Teacher: a teacher's name and employee code, as added by the administrator in "ניהול עובדים"

## Known limitations

This is a learning project. Things I would change before real use:

- **Authentication runs in the browser.** Login is checked on the client, administrators are kept in `localStorage`, and `GET /api/Employee/all` returns the employee codes. A real version needs server-side login (for example JWT) and role checks on the API.
- **The scheduling engine is started by hand.** It is not yet exposed as an API endpoint or included in `docker-compose.yml`, and it does not have automated tests yet. Rules for homeroom lessons and grouped classes are written (`logic-server/src/rules`) but not yet connected to the engine.
- **Development credentials are in the repository.** The SQL Server password in `appsettings.json` and `docker-compose.yml` is for local development only; production values should come from environment variables or secrets.

## Author

Mala Kihn — [GitHub](https://github.com/mala-111)
