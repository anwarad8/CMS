# Sprint 1 Plan: Campus Maintenance System

**Course:** Introduction to Software Engineering (CoSc3311), Addis Ababa University
**Stack:** MERN (MongoDB, Express, React, Node.js) | **Tracking:** Jira | **Version control:** GitHub
**Sprint start:** Sat Dec 5, 2026 | **Demo:** Sat Dec 12, 2026

**Sprint goal:** Enable a student or university staff member to create an account, log in, and submit a maintenance request with its category and campus location.

| Story | Points | Acceptance criteria |
|---|---|---|
| US-01 Register an account | 5 | Valid details create an account. A duplicate email is rejected. |
| US-02 Log in | 5 | Valid credentials grant access. Invalid credentials are denied with an error. |
| US-04 Submit a maintenance request | 5 | Valid details are saved with a generated identifier. Missing required information gives a validation error naming what is missing. |
| US-05 Specify category and location | 3 | A valid category and location are saved with the request. If either is missing, submission is blocked. |

**Total:** 18 story points.
**Deferred (not in Sprint 1):** image upload, request history/details, assignment, status updates, comments, notifications, filtering, dashboard.

**Assumptions**
- The sprint runs for one week, ending with the demo on Sat Dec 12.
- Each member has about 10 hours for the week.
- The original 62-hour plan was sized for 2 weeks and 5 people. Overlapping Docs, DB, and QA tasks were merged, giving **56 hours (8h per person)**, which leaves about 20% buffer.

---

## Table of Contents

1. [Task assignment table](#1-task-assignment-table)
2. [Individual task cards](#2-individual-task-cards)
3. [Schedule](#3-schedule)
4. [Dependencies and handoffs](#4-dependencies-and-handoffs)
5. [API contract and data models](#5-api-contract-and-data-models)
6. [Git workflow](#6-git-workflow)
7. [Risks and communication](#7-risks-and-communication)
8. [Final checklist and demo script](#8-final-checklist-and-demo-script)

---

## 1. Task assignment table

| ID | Task (original IDs) | Owner | Reviewer | Hours | Due |
|---|---|---|---|---|---|
| T-01 | Requirements sheet: registration fields and rules, login scenarios, request fields, category list, campus location list (1.1, 2.1, 4.1, 5.1) | Bilisuma | Abel | 3 | Sun Dec 6 |
| T-02 | Mongoose models (User, MaintenanceRequest) and DB connection (1.3, 4.3) | Hamid | Abel | 3 | Sun Dec 6 |
| T-03 | GitHub repo, Express server skeleton, CORS, error handler, `.env.example`, stub `protect` middleware | Abel | Hamid | 1.5 | Sat Dec 5 (repo), Sun Dec 6 |
| T-04 | React client skeleton (Vite, router, API helper, layout) | Anwar | Dani | 1 | Sun Dec 6 |
| T-05 | Register and Login pages, form validation, responsive (1.2, 2.2) | Dani | Anwar | 5 | Mon Dec 7 |
| T-06 | Request form UI with category and location inputs (4.2, 5.2) | Anwar | Dani | 3 | Mon Dec 7 |
| T-07 | Register endpoint, duplicate-email check, password hashing (1.4) | Beza | Abel | 3.5 | Mon Dec 7 |
| T-08 | Login endpoint, JWT, real `protect` middleware (2.3) | Abel | Beza | 4.5 | Tue Dec 8 |
| T-09 | Create-request endpoint and generated request ID (4.4) | Aklilebrhan | Hamid | 4 | Tue Dec 8 |
| T-10 | Server-side validation and saving of category/location (5.3) | Aklilebrhan | Hamid | 2 | Tue Dec 8 |
| T-16 | Postman collection for all 3 endpoints | Hamid | Aklilebrhan | 1 | Tue Dec 8 |
| T-11 | Connect register/login forms to the API, token storage, protected route (1.5, 2.4) | Beza | Dani | 4.5 | Wed Dec 9 |
| T-12 | Connect request form to the API, confirmation and errors (4.5) | Anwar | Aklilebrhan | 3 | Wed Dec 9 |
| T-13 | Auth tests: register and login (1.6, 2.5) | Hamid | Beza | 4 | Wed Dec 9 |
| T-14 | Request API unit tests (part of 4.6, 5.4) | Aklilebrhan | Hamid | 2 | Wed Dec 9 |
| T-15 | Manual end-to-end test of request submission, with screenshots as evidence (4.6, 5.4) | Bilisuma | Hamid | 3 | Thu Dec 10 |
| T-17 | Responsive check of all pages | Anwar | Bilisuma | 1 | Thu Dec 10 |
| T-18 | Merge to main, resolve conflicts, integration build (part of 5.5) | Abel | Dani | 2 | Thu Dec 10 |
| T-19 | Update user guide (part of 5.5) | Bilisuma | Dani | 2 | Thu Dec 10 |
| T-20 | Demo script and rehearsal (part of 5.5) | Dani | Abel | 2 | Fri Dec 11 |
| T-21 | Scrum facilitation: standups, Jira board, retrospective | Dani | n/a | 1 | Ongoing |

### Hours per member

| Member | Hours |
|---|---|
| Abel | 8 |
| Beza | 8 |
| Bilisuma | 8 |
| Dani | 8 |
| Hamid | 8 |
| Anwar | 8 |
| Aklilebrhan | 8 |
| **Total** | **56** |

---

## 2. Individual task cards

### Abel: Backend lead and Product Owner
- **Tasks:** T-03 (Sat/Sun), T-08 (Tue), T-18 (Thu). You also review T-01, T-02, T-07, and T-20.
- **You need:** the models from Hamid (Sun) and the contract in section 5.
- **You deliver:** the repo and server skeleton (Sun), then the stub `protect` middleware (Sun) so Aklilebrhan isn't blocked. You also deliver login with JWT (Tue) and the merged main branch (Thu).
- **Done when:**
  - [ ] `POST /api/auth/login` works in Postman.
  - [ ] `protect` rejects missing or bad tokens.
  - [ ] `main` runs end to end.

### Beza: Backend and integration
- **Tasks:** T-07 (Mon), T-11 (Wed). You also review T-08 and T-13.
- **You need:** the User model (Hamid, Sun), the login endpoint (Abel, Tue), and the UI pages (Dani, Mon).
- **You deliver:** the register endpoint (Mon) and the working register/login flow in the UI (Wed).
- **Done when:**
  - [ ] A duplicate email returns 409.
  - [ ] Passwords are stored hashed.
  - [ ] A user can register, log in, and reach a protected page.

### Bilisuma: Requirements, docs, and test evidence
- **Tasks:** T-01 (Sun noon), T-15 (Thu), T-19 (Thu). You also review T-17.
- **You need:** a working UI and API from Wed on.
- **You deliver:** the requirements sheet by Sun noon, since the team needs the category and location lists on day 2. You also deliver the test evidence and the updated user guide.
- **Done when:**
  - [ ] The sheet lists field rules, 5+ login scenarios, 7+ categories, and all campus locations.
  - [ ] The tests cover valid submission, missing category, missing location, and missing description.
  - [ ] The user guide has screenshots.

### Dani: Frontend lead and Scrum Master
- **Tasks:** T-05 (Mon), T-21 (daily), T-20 (Fri). You also review T-04, T-06, T-11, T-18, and T-19.
- **You need:** the client skeleton (Anwar, Sun) and the contract.
- **You deliver:** the Register and Login pages with mock responses (Mon), so Beza can integrate them. You also run standups and the Jira board, and deliver the demo script.
- **Done when:**
  - [ ] Both pages work at 375px and 1280px width.
  - [ ] Field errors are shown.
  - [ ] The demo has been rehearsed once end to end.

### Hamid: Data design and QA
- **Tasks:** T-02 (Sun), T-16 (Tue), T-13 (Wed). You also review T-03, T-09, T-10, T-14, and T-15.
- **You need:** the field list from Bilisuma and Abel's server skeleton.
- **You deliver:** the models (Sun), which unblock Beza and Aklilebrhan. You also deliver the Postman collection (Tue) and the auth tests (Wed).
- **Done when:**
  - [ ] The models match section 5.
  - [ ] The Postman collection runs all 3 endpoints.
  - [ ] The tests cover valid registration, missing fields, duplicate email, valid login, and invalid login.

### Anwar: Frontend (request flow)
- **Tasks:** T-04 (Sun), T-06 (Mon), T-12 (Wed), T-17 (Thu). You also review T-05.
- **You need:** the category and location lists (Bilisuma, Sun), the request endpoint (Aklilebrhan, Tue), and the login token (Beza, Wed).
- **You deliver:** the client skeleton (Sun, needed by Dani), then the form with the dropdown lists (Mon) and the connected form (Wed).
- **Done when:**
  - [ ] The form blocks submission if category or location is missing.
  - [ ] The generated request ID is shown after success.
  - [ ] All pages pass the responsive check.

### Aklilebrhan: Backend (request flow)
- **Tasks:** T-09 and T-10 (Tue), T-14 (Wed). You also review T-12 and T-16.
- **You need:** the models (Hamid, Sun) and the stub `protect` middleware (Abel, Sun).
- **You deliver:** `POST /api/requests`, which Anwar needs on Tue to connect the form.
- **Done when:**
  - [ ] A valid request returns 201 with a `requestId`.
  - [ ] Missing or invalid category/location returns 400 with a field list.
  - [ ] A missing token returns 401.

---

## 3. Schedule

| Day | Plan |
|---|---|
| **Sat Dec 5** | 45-min kickoff: confirm the contract, create the repo (Abel), and put the tasks into Jira. |
| **Sun Dec 6** | The requirements sheet (Bilisuma), models (Hamid), and both skeletons are done. |
| **Mon Dec 7** | The UI pages are done with mocks (Dani, Anwar), and the register endpoint is done (Beza). |
| **Tue Dec 8** | The login and request endpoints are merged and the Postman collection is ready. **Mid-sprint check, 30 min (evening):** is everything on track, and is any scope at risk? |
| **Wed Dec 9** | Integration is done (T-11, T-12) and the tests are written and run. |
| **Thu Dec 10** | Manual testing, responsive check, merge to main, and user guide. **Feature freeze at 6 PM**, after which only bug fixes. |
| **Fri Dec 11** | Bug fixes, the DoD checklist, and a full demo rehearsal. |
| **Sat Dec 12** | **Sprint review and demo**, followed by a 30-min **retrospective**. |

**Daily standup:** 15 minutes at a fixed time everyone can attend, for example 7:00 PM on a Telegram call. Each person answers three questions: what did I finish, what am I doing today, and what is blocking me?

---

## 4. Dependencies and handoffs

| Blocked task | Waiting on | How to avoid idle time |
|---|---|---|
| T-07, T-09 | T-02 models | Hamid finishes the models by Sun. Until then, Beza and Aklilebrhan code against the schema in section 5. |
| T-09 | `protect` middleware | Abel commits a stub that sets `req.user` on Sun. The real version replaces it Tue. |
| T-05, T-06 | Backend | Dani and Anwar use mock responses that match the contract. |
| T-11 | T-07, T-08 | Beza starts with Dani's mocks and switches to the real API on Tue. |
| T-12 | T-09, T-11 | Anwar tests with a hardcoded token from Postman until login works. |
| T-18 | All PRs | Merge to `develop` daily. Abel does the final merge to `main`, so there are no last-day surprises. |

**Rule:** the contract in section 5 is frozen on Sat Dec 5. Any change must be posted in the group chat and confirmed by Abel.

---

## 5. API contract and data models

**Base URL:** `/api`. Every response has the shape `{ "success": true|false, ... }`.

### POST /api/auth/register

```json
// Request
{ "fullName": "Abel H", "universityId": "UGR/2304/17", "email": "abel@aau.edu.et",
  "password": "min8chars", "userType": "student" }

// 201
{ "success": true, "user": { "id": "...", "fullName": "Abel H", "email": "abel@aau.edu.et", "role": "requester" } }

// 400 validation
{ "success": false, "message": "Validation failed", "errors": [ { "field": "email", "message": "Email is required" } ] }

// 409 duplicate
{ "success": false, "message": "Email already registered" }
```

### POST /api/auth/login

```json
// Request
{ "email": "abel@aau.edu.et", "password": "min8chars" }

// 200
{ "success": true, "token": "<JWT>", "user": { "id": "...", "fullName": "...", "role": "requester" } }

// 400 missing fields | 401 invalid credentials
// Use one generic message for both bad email and bad password
{ "success": false, "message": "Invalid email or password" }
```

### POST /api/requests

Header: `Authorization: Bearer <token>`

```json
// Request
{ "description": "Bulb not working in classroom", "category": "Electrical/Lighting",
  "location": { "building": "Block A", "room": "Room 204" } }

// 201
{ "success": true, "request": { "id": "...", "requestId": "REQ-2026-00001", "description": "...",
  "category": "Electrical/Lighting", "location": { "building": "Block A", "room": "Room 204" },
  "status": "Submitted", "createdAt": "..." } }

// 400 missing or invalid fields: the errors list names each missing field
//     (category, location.building, description)
// 401 missing or invalid token
```

### Validation rules

- **Registration:**
  - `fullName`, `universityId`, `email`, and `password` are required.
  - The email must be valid and unique.
  - The password must be at least 8 characters.
  - `userType` is `student` or `staff`.
- **Request:**
  - `description` is required, 10 to 1000 characters.
  - `category` must be in the agreed list.
  - `location.building` must be in the agreed list.
  - `room` is optional.
- **Lists:** Bilisuma's T-01 defines the category and building lists. Put them in one shared file, `server/constants.js`, and have the client fetch or copy them from there.

### Mongoose models

```js
// User
{
  fullName:     { type: String, required: true },
  universityId: { type: String, required: true },
  email:        { type: String, required: true, unique: true, lowercase: true },
  password:     { type: String, required: true },   // bcrypt hash, never returned in responses
  userType:     { type: String, enum: ['student', 'staff'], required: true },
  role:         { type: String, enum: ['requester', 'maintenance', 'admin'], default: 'requester' }
}, { timestamps: true }

// MaintenanceRequest
{
  requestId:   { type: String, unique: true },      // REQ-<year>-<5-digit counter>
  description: { type: String, required: true },
  category:    { type: String, enum: CATEGORIES, required: true },
  location: {
    building:  { type: String, enum: BUILDINGS, required: true },
    room:      String
  },
  status:      { type: String, default: 'Submitted' },
  requester:   { type: ObjectId, ref: 'User', required: true }
}, { timestamps: true }
```

Aklilebrhan picks the request ID method. A small counters collection is simplest and avoids duplicates.

---

## 6. Git workflow

- **Repo:** one monorepo with `client/`, `server/`, and `docs/`. Put `.env` in `.gitignore` and commit `.env.example`.
- **Branches:**
  - `main` is always demo-ready.
  - `develop` is the daily integration branch.
  - Feature branches are named `feature/<task>-<short-name>`, for example `feature/T-07-register-api`.
- **PRs:** open a PR to `develop` for every task, and keep PRs small. The reviewer from the table approves within 12 hours, and nobody merges their own PR. Nobody pushes directly to `main` or `develop`.
- **Merges:** the reviewer merges to `develop`. Abel merges `develop` to `main` on Thu after checks pass.
- **Commit messages:** `T-07: add register endpoint` (task ID first).
- **Database:** each member uses a local MongoDB. Hamid sets up one shared Atlas database for the demo only.

---

## 7. Risks and communication

| # | Risk | Mitigation |
|---|---|---|
| 1 | Backend delays block the frontend | Mocks that match the contract, and the stub middleware on Sun. |
| 2 | Merge conflicts on the last day | Merge to `develop` daily, and freeze features on Thu 6 PM. |
| 3 | Members are busy with other courses | 20% buffer, and the reviewer is also the backup for each task. |
| 4 | Contract changes mid-sprint | The contract is frozen, and changes need Abel's approval. |
| 5 | Demo failure (database, environment) | Test the demo on the same laptop on Fri, prepare seed data and a screen recording as a fallback. |

**Communication**
- **Channel:** one Telegram group for daily chat, plus Jira and GitHub for tasks and PRs.
- **Blockers:** post in the group right away using the format `BLOCKED: T-xx, waiting on <name>, need <what>`. The owner replies within 4 hours. If it isn't resolved, Dani escalates at the next standup.

---

## 8. Final checklist and demo script

### Definition of Done

- [ ] All PRs are reviewed and merged to `main`.
- [ ] The acceptance criteria for US-01, 02, 04, and 05 pass their tests.
- [ ] The Postman collection and the auth and request tests pass.
- [ ] Every page works at mobile and desktop width.
- [ ] The user guide is updated with screenshots.
- [ ] Known defects are listed in `docs/known-issues.md`.
- [ ] A fresh clone runs by following the README.

### Demo script (about 8 minutes, Dani leads)

1. Show the goal and the 4 stories (30 sec).
2. Register a new user, then try the same email again to show the duplicate rejection.
3. Try a wrong password to show the error, then log in correctly.
4. Submit a request with category and location, and show the generated request ID.
5. Submit with a missing category or location to show the validation error.
6. Show the saved record in MongoDB and the passing tests.
7. State what is deferred, such as image upload, history, and assignment.
