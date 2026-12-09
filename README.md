# CMS

# Campus Maintenance System

A web application for reporting, assigning, and tracking campus maintenance problems at **Addis Ababa University**.

![Status](https://img.shields.io/badge/status-Sprint%201%20in%20progress-yellow)
![Stack](https://img.shields.io/badge/stack-MERN-green)
![Methodology](https://img.shields.io/badge/process-Agile%20Scrum-blue)
![Course](https://img.shields.io/badge/course-CoSc3311-lightgrey)

Course project for *Introduction to Software Engineering (CoSc3311)*, Department of Computer Science, Faculty of Computer and Mathematical Sciences, Addis Ababa University (Semester I, 2026/27).

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [User Roles](#user-roles)
- [Request Lifecycle](#request-lifecycle)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Documentation](#documentation)
- [Development Workflow](#development-workflow)
- [Roadmap](#roadmap)
- [Scope and Limitations](#scope-and-limitations)
- [Team](#team)

---

## Overview

Today, maintenance problems on campus (leaking toilets, broken locks, faulty lights, damaged furniture, missing water supply) are reported through verbal complaints to dormitory proctors, phone calls, or informal messages, or not reported at all. There is no central record, no visible status, and no clear owner for each problem.

The Campus Maintenance System replaces this with **one official channel and one standard workflow**:

- Students and staff submit a structured maintenance request.
- Administrators review and assign it to a maintenance worker.
- Workers update the job status and add notes.
- Everyone involved can see the current status and history of the request.

## Features

**Accounts and access**
- Register and log in with an institutional email address
- Role-based access for Students/Staff, Maintenance Workers, and Administrators
- Administrators create and deactivate maintenance worker accounts

**Submitting and tracking requests (Student/Staff)**
- Standard request form: title, description, category, campus area, building, floor, room
- Optional photo attachment (JPEG or PNG, up to 5 MB)
- Unique request ID and confirmation on submission
- "My requests" list and request details, including assigned worker and status history
- Edit or cancel a request while it is still in the *Submitted* status

**Reviewing and assigning (Administrator)**
- View all requests, with filters by status, category, building, and date range
- Search by request ID or title keywords
- Assign, reject (with a reason), and reassign requests
- Manage categories, campus areas, and buildings
- Summary counts of pending and completed work

**Performing jobs (Maintenance Worker)**
- View assigned requests
- Update status from *Assigned* to *In Progress* to *Completed*
- Add progress notes

**System-wide**
- Every status change is recorded with the old status, new status, user, and time
- Only valid status transitions are accepted

## User Roles

| Role | Main goal in the system |
|---|---|
| Student / University Staff | Submit maintenance problems and follow their progress |
| Maintenance Worker | Receive assigned jobs, update progress, and add notes |
| Administrator | Manage users and categories, review and assign requests, monitor all activity |
| University Management | Monitor maintenance activity through summary counts |

## Request Lifecycle

```
Submitted ──► Assigned ──► In Progress ──► Completed
    │             ▲
    ├──► Rejected │ (reassign)
    └──► Cancelled
```

The full list of allowed transitions is defined in the SRS (Table 3.6).

## Tech Stack

| Layer | Technology |
|---|---|
| Database | MongoDB (Mongoose) |
| Backend | Node.js, Express |
| Frontend | React |
| Authentication | JWT |
| Version control | Git and GitHub |
| Project tracking | Jira |
| API testing | Postman |

## Getting Started

> The setup commands below follow the planned project layout (`client/` and `server/`). Update them if the layout changes.

### Prerequisites

- [Node.js](https://nodejs.org) (LTS version)
- [MongoDB](https://www.mongodb.com/try/download/community) running locally, or a MongoDB Atlas connection string
- Git

### Installation

```bash
# 1. Clone the repository
git clone <repository-url>
cd <repository-folder>

# 2. Install server dependencies
cd server
npm install

# 3. Install client dependencies
cd ../client
npm install
```

### Configuration

Copy the example environment file in `server/` and fill in your values:

```bash
cd server
cp .env.example .env
```

| Variable | Description |
|---|---|
| `PORT` | Port for the API server (for example `5000`) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret key used to sign login tokens |

Never commit your `.env` file.

### Running the app

```bash
# Terminal 1: API server
cd server
npm run dev

# Terminal 2: React client
cd client
npm run dev
```

### Running tests

```bash
cd server
npm test
```

## Project Structure

```
.
├── client/        # React frontend
├── server/        # Express API, Mongoose models, tests
├── docs/          # Project documentation (SRS, sprint plan)
└── README.md
```

## Documentation

| Document | Description |
|---|---|
| [Software Requirement Specification](docs/SRS.md) | Functional and nonfunctional requirements, system models, ethical considerations |
| [Sprint 1 Plan](docs/SPRINT-1-PLAN.md) | Task assignment, schedule, API contract, Git workflow, and checklists for Sprint 1 |
| [Sprint 1 Requirements Sheet](docs/REQUIREMENTS-SHEET.md) | Field rules, login scenarios, categories, and campus locations for Sprint 1 (T-01) |

## Development Workflow

We use **Agile Scrum** with 2-week sprints, tracked in Jira.

**Branches**
- `main`: always stable and demo-ready
- `develop`: daily integration branch
- `feature/<task-id>-<short-name>`: one branch per task, for example `feature/T-07-register-api`

**Pull requests**
- Open a PR to `develop` for every task, and keep PRs small.
- Every PR needs a review from a teammate other than the author.
- Nobody pushes directly to `main` or `develop`.
- Start commit messages with the task ID, for example `T-07: add register endpoint`.

**Definition of Done**
- Code is peer-reviewed and merged to GitHub
- Acceptance criteria pass unit and integration tests
- Responsive view is verified
- User guide is updated
- The increment is demonstrable, and known defects are documented

## Roadmap

| Sprint | Focus | Status |
|---|---|---|
| **Sprint 1** | Register, log in, submit a request with category and location (US-01, US-02, US-04, US-05) | In progress |
| Sprint 2 | Image upload, request list and details (US-06, US-07, US-08) | Planned |
| Sprint 3 | Role management, assignment, worker status updates (US-03, US-09, US-10, US-11) | Planned |
| Sprint 4 | Comments, notifications, search and filter, dashboard (US-12 to US-15) | Planned |

## Scope and Limitations

**Out of scope:** native mobile apps, SMS or email notifications, AI-based diagnosis, inventory or spare-parts tracking, payments, chat between users, priority levels, and integration with university identity systems.

**Limitations:** the system is a web application, available in English only, and needs a campus network or internet connection. Maintenance worker accounts are created by an administrator.

## Team

| Member | Sprint 1 role |
|---|---|
| Abel Hadush | Backend lead, Product Owner |
| Beza Mitiku | Backend and integration |
| Bilisuma Jabesa | Requirements, documentation, test evidence |
| Dani Jafer | Frontend lead, Scrum Master |
| Hamid Mustefa | Data design and QA |
| Anwar Ademnur | Frontend (request flow) |
| Aklilebrhan Worku | Backend (request flow) |

**Supervisor:** Dr. Dagmawi Lemma