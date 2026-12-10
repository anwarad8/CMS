# Sprint 1 Requirements Sheet (T-01)

**Task:** T-01 — Requirements sheet: registration fields and rules, login scenarios, request fields, category list, campus location list (1.1, 2.1, 4.1, 5.1)  
**Owner:** Bilisuma Jabesa  
**Reviewer:** Abel Hadush  
**Status:** Ready for review  
**References:** [SRS.md](./SRS.md), [SPRINT-1-PLAN.md](./SPRINT-1-PLAN.md), [API_CONTRACT.md](../client/src/api/API_CONTRACT.md), [authSchemas.js](../client/src/validation/authSchemas.js)

---

## Table of Contents

1. [User Registration Fields & Validation Rules (FR1, FR2, NFR-1.9, NFR-12.1)](#1-user-registration-fields--validation-rules)
2. [Login Fields & Scenarios (FR3, NFR-10.1, NFR-10.5)](#2-login-fields--scenarios)
3. [Maintenance Request Fields & Validation Rules (FR7, FR8, FR10, FR11)](#3-maintenance-request-fields--validation-rules)
4. [Maintenance Categories List (FR7, FR20)](#4-maintenance-categories-list)
5. [Campus Location List — Areas & Buildings (FR7, FR8, FR20)](#5-campus-location-list--areas--buildings)
6. [Developer Handoff Notes (T-02, T-06, T-07, T-08, T-09, T-10)](#6-developer-handoff-notes)

---

## 1. User Registration Fields & Validation Rules

Public self-registration is restricted to **Student** and **Staff** users (`FR1`). Maintenance Worker and Administrator accounts are provisioned by an Administrator (`FR5`) and cannot be selected during self-registration.

### 1.1 Registration Fields

> **Contract Alignment Note:** The implemented React client ([authSchemas.js](../client/src/validation/authSchemas.js), [API_CONTRACT.md](../client/src/api/API_CONTRACT.md)) uses `name`, `email`, `role` (`student` | `staff`), and optional `universityId`, whereas [SPRINT-1-PLAN.md](./SPRINT-1-PLAN.md#L186-L192) originally drafted `fullName`, `userType`, and required `universityId`. The table below documents the active client contract alongside the SRS/Sprint 1 rules so backend (`T-07`) and frontend stay aligned.

| Field (API Key) | Label in UI | Type | Required | Validation & Normalization Rules | Error Message(s) | Traces To |
|---|---|---|---|---|---|---|
| `name` | Full name | String | Yes | Trimmed; minimum 2 characters; maximum 100 characters | `"Full name is required"` / `"Full name must be at least 2 characters"` | FR1, FR2, NFR-12.1 |
| `email` | Campus email | String | Yes | Trimmed, converted to lowercase; valid email format; unique in DB; institutional domain check when configured (e.g., `@aau.edu.et` / `@campus.edu`) | `"Email is required"` / `"Please enter a valid email address"` / `"Email already in use"` (`409`) | FR1, FR2, NFR-1.9 |
| `role` | Account type | Enum | Yes | Allowed values on self-registration: `"student"` or `"staff"` (defaults to `"student"`). Reject `"technician"` or `"admin"` on `/api/auth/register`. | `"Please select whether you are a student or staff member"` | FR1, NFR-10.2 |
| `universityId` | Student / Staff ID | String | No (Optional) | Trimmed; maximum 50 characters (e.g., `UGR/2304/17`) | `"Campus ID must be 50 characters or fewer"` | Sprint 1 Plan |
| `password` | Password | String | Yes | Minimum 8 characters; at least 1 uppercase (`A-Z`), 1 lowercase (`a-z`), and 1 digit (`0-9`). Stored **only** as a salted bcrypt hash; never returned in API responses. | `"Password is required"` / `"Password must be at least 8 characters"` / `"Password must include at least one uppercase letter"` / `"...lowercase letter"` / `"...number"` | FR1, NFR-10.3 |
| `confirmPassword` *(UI only)* | Confirm password | String | Yes (UI) | Must match `password` exactly before submission | `"Please confirm your password"` / `"Passwords do not match"` | NFR-6.1 |

### 1.2 Registration Business Rules

1. **Duplicate Email (`409 Conflict`):** If `email` (case-insensitive) already exists in `users`, reject with HTTP `409` and field error `errors.email = "Email already in use"`.
2. **Role Enforcement (`NFR-10.2`):** The backend must ignore or reject any attempt to self-register as `"admin"` or `"technician"`.
3. **Response Shape (`201 Created`):** Return `{ token, user: { id, name, email, role } }` (never return `password` or `passwordHash`).
4. **Privacy Notice (`NFR-12.2` / `NFR-12.1`):** Only collect minimal personal data (`name`, `email`, hashed `password`, optional `universityId`). Do not collect national ID, home address, or device location.

---

## 2. Login Fields & Scenarios

### 2.1 Login Fields

| Field | Label in UI | Type | Required | Validation Rules | Error Message(s) | Traces To |
|---|---|---|---|---|---|---|
| `email` | Campus email | String | Yes | Trimmed, lowercased, valid email format | `"Email is required"` / `"Please enter a valid email address"` | FR3, NFR-10.6 |
| `password` | Password | String | Yes | Non-empty string | `"Password is required"` | FR3 |

### 2.2 Login Scenarios (7 Scenarios)

| ID | Scenario | Precondition / Input | Expected System Behavior | HTTP Status | Traces To |
|---|---|---|---|---|---|
| **LS-01** | **Valid Student/Staff Login** | Registered active user enters matching `email` and `password` | Credentials verified against bcrypt hash; JWT token issued; user redirected to `/dashboard` | `200 OK` | FR3 |
| **LS-02** | **Valid Technician or Admin Login** | Registered active `technician` or `admin` enters matching credentials | JWT issued with user's `role`; user redirected to `/technician` or `/admin` respectively | `200 OK` | FR3 |
| **LS-03** | **Wrong Password** | Registered `email` with incorrect `password` | Login denied with generic message `"Invalid email or password"` (do **not** reveal whether email exists) | `401 Unauthorized` | FR3, Sprint 1 Plan |
| **LS-04** | **Unregistered Email** | `email` does not exist in database | Login denied with the same generic message `"Invalid email or password"` | `401 Unauthorized` | FR3, Sprint 1 Plan |
| **LS-05** | **Missing or Invalid Input** | Empty `email`, malformed `email` (e.g., `abc`), or empty `password` | Client prevents submit with inline field error; if sent to API, backend returns field errors | `400 Bad Request` | NFR-2.5, NFR-6.1, NFR-10.6 |
| **LS-06** | **Deactivated Account Login** | Account has `isActive: false` (e.g., deactivated Maintenance Worker) | Login denied with `"Your account has been deactivated. Contact an administrator."` | `403 Forbidden` | FR6 |
| **LS-07** | **Expired / Missing Session Token** | User accesses protected route or `/api/auth/me` without token or with expired JWT | Token cleared; user redirected to `/login` with `"Your session has expired. Please log in again."` | `401 Unauthorized` | NFR-10.1, NFR-10.4 |
| **LS-08** | **Server / Network Unreachable** | Backend is offline or times out (>15s) | Form stays populated and displays general alert banner (`"Unable to connect to the server..."`) | Network / `500` | NFR-6.1, NFR-6.2 |

*(Note: `NFR-10.5` specifies locking an account for 15 minutes after 5 consecutive failed logins — recommended for `T-08` or Sprint 2 security hardening.)*

---

## 3. Maintenance Request Fields & Validation Rules

Aligned with **SRS FR7, FR8, FR10, FR11** and **Annex 1** (with optional photo upload `FR9` deferred to Sprint 2 per [SPRINT-1-PLAN.md](./SPRINT-1-PLAN.md#L17)).

### 3.1 Request Fields

| Field | Label in UI | Type | Required | Validation Rules | Error Message(s) | Traces To |
|---|---|---|---|---|---|---|
| `title` | Request Title | String | Yes | Trimmed; 1 to 100 characters (recommended min 5 chars for clarity) | `"Title is required"` / `"Title must be 100 characters or fewer"` | FR7, Annex 1 |
| `description` | Problem Description | String | Yes | Trimmed; **10 to 1000 characters** (combines Sprint 1 min length of 10 with SRS max of 1000) | `"Description is required"` / `"Description must be between 10 and 1000 characters"` | FR7, Sprint 1 Plan |
| `category` | Category | String (Enum) | Yes | Must match an active category from [Section 4](#4-maintenance-categories-list) | `"Please select a category"` / `"Invalid category selected"` | FR7, NFR-1.1 |
| `location.campusArea` | Campus Area | String (Enum) | Yes | Must match a valid campus area from [Section 5](#5-campus-location-list--areas--buildings) | `"Please select a campus area"` | FR7, NFR-1.1 |
| `location.building` | Building / Block | String (Enum) | Yes | Must match an active building belonging to the selected `campusArea` from [Section 5](#5-campus-location-list--areas--buildings) | `"Please select a building"` / `"Selected building does not belong to the chosen campus area"` | FR7, NFR-1.1 |
| `location.floor` | Floor | String | Conditional | Trimmed; max 10 characters (e.g., `Ground`, `1`, `2`). **Required if selected building has `isDormitory: true`** (`FR8`); optional otherwise. | `"Floor is required for dormitory buildings"` / `"Floor must be 10 characters or fewer"` | FR7, FR8 |
| `location.room` | Room / Dorm Number | String | Conditional | Trimmed; max 20 characters (e.g., `Room 204`, `Dorm 112`). **Required if selected building has `isDormitory: true`** (`FR8`); optional otherwise. | `"Room or dorm number is required for dormitory buildings"` / `"Room number must be 20 characters or fewer"` | FR7, FR8 |
| `photo` *(Deferred: Sprint 2)* | Photo Attachment | File | No | Optional JPEG or PNG, max 5 MB | `"Photo must be a JPEG or PNG image up to 5 MB"` | FR9, NFR-10.7 |

### 3.2 System-Generated Fields & Submission Rules

| Rule / Field | Behavior | Traces To |
|---|---|---|
| `requestId` | Auto-generated unique identifier on creation, formatted `REQ-<YYYY>-<5-digit-sequence>` (e.g., `REQ-2026-00001`). | FR11, Sprint 1 Plan |
| `status` | Automatically initialized to `"Submitted"` on creation. | FR11, Table 3.2 |
| `requester` | Set server-side from the authenticated JWT (`req.user.id`), never trusted from request body. | FR11, NFR-10.2 |
| `statusHistory` | Initial entry recorded: `{ oldStatus: null, newStatus: "Submitted", changedBy: req.user.id, changedAt }`. | FR26 |
| **Preserve Form Data on Error** | If validation fails (`400`), the system must **not** save the request, must name each invalid/missing field, and must keep entered values intact. | FR10, NFR-6.1 |
| **Confirmation Screen** | On `201 Created`, display a confirmation message including the generated `requestId`. | FR11, T-12 |
| **Ethical & Safety Notices** | Show non-emergency notice (*"Not for emergencies — report fire, flooding, electric shock, or injury immediately to campus security or dormitory proctor"*) and reminder not to name/accuse individuals in description. | NFR-12.5, NFR-12.12 |

---

## 4. Maintenance Categories List

The system defines **8 categories** (expanding the 6 core categories in [SRS.md](./SRS.md#L276) with `HVAC & Ventilation` and `Sanitation & Civil Works` to meet the Sprint 1 minimum of **7+ categories**).

| # | Category Name (Exact String) | Examples of Issues |
|---|---|---|
| 1 | `Plumbing & Water` | Leaking pipes, clogged toilets, broken sinks/taps, missing water supply, overflowing tanks |
| 2 | `Electrical & Lighting` | Faulty lights/bulbs, broken switches, dead power sockets, exposed wiring, tripped breakers |
| 3 | `Furniture & Fixtures` | Broken chairs, damaged desks/tables, broken bunk beds, loose shelves, damaged whiteboards |
| 4 | `Doors, Windows & Locks` | Broken door locks, jammed doors, broken hinges/handles, cracked or missing window glass |
| 5 | `Network & IT Infrastructure` | Dead campus Wi-Fi access points, broken LAN/Ethernet ports, faulty classroom projectors |
| 6 | `HVAC & Ventilation` | Broken exhaust fans, faulty AC units in labs/server rooms, blocked air vents |
| 7 | `Sanitation & Civil Works` | Roof/ceiling leaks, broken floor tiles, cracked walls, blocked floor drains |
| 8 | `Other` | General campus maintenance issues not covered by the categories above |

---

## 5. Campus Location List — Areas & Buildings

Covers **4 Kilo (CNCS)** in detail alongside the main **Addis Ababa University** campuses (**6 Kilo**, **5 Kilo / AAiT**, and **FBE**).

Buildings marked **`isDormitory: true`** automatically trigger rule **FR8** (`floor` and `room` are required).

### 5.1 Campus Areas & Buildings Table

| Campus Area | Building / Block Name (Exact String) | Facility Type | `isDormitory` | Floor & Room Required? |
|---|---|---|---|---|
| **4 Kilo (CNCS)** | `New Building (Graduate & CS)` | Academic / Labs / Offices | `false` | Optional |
| **4 Kilo (CNCS)** | `Science Library (Digital Library)` | Library | `false` | Optional |
| **4 Kilo (CNCS)** | `Academic Block A (Classrooms)` | Classrooms | `false` | Optional |
| **4 Kilo (CNCS)** | `Academic Block B (Classrooms)` | Classrooms | `false` | Optional |
| **4 Kilo (CNCS)** | `Computer Science Lab Building` | Computer Labs | `false` | Optional |
| **4 Kilo (CNCS)** | `Natural Science Lab Building` | Physics / Chem / Bio Labs | `false` | Optional |
| **4 Kilo (CNCS)** | `4 Kilo Administration Building` | Administration / Offices | `false` | Optional |
| **4 Kilo (CNCS)** | `4 Kilo Student Cafeteria` | Dining / Common Area | `false` | Optional |
| **4 Kilo (CNCS)** | `4 Kilo Male Dormitory - Block A` | Student Residence | `true` | **Yes** |
| **4 Kilo (CNCS)** | `4 Kilo Male Dormitory - Block B` | Student Residence | `true` | **Yes** |
| **4 Kilo (CNCS)** | `4 Kilo Female Dormitory` | Student Residence | `true` | **Yes** |
| **6 Kilo (Main Campus)** | `Main Administration Building` | Administration | `false` | Optional |
| **6 Kilo (Main Campus)** | `Kennedy Library` | Library | `false` | Optional |
| **6 Kilo (Main Campus)** | `Nelson Mandela Hall` | Auditorium / Events | `false` | Optional |
| **6 Kilo (Main Campus)** | `NCR Classroom Building` | Classrooms | `false` | Optional |
| **6 Kilo (Main Campus)** | `6 Kilo Student Cafeteria` | Dining / Common Area | `false` | Optional |
| **6 Kilo (Main Campus)** | `6 Kilo Male Dormitory` | Student Residence | `true` | **Yes** |
| **6 Kilo (Main Campus)** | `6 Kilo Female Dormitory` | Student Residence | `true` | **Yes** |
| **5 Kilo (AAiT)** | `AAiT Main Academic Block` | Classrooms / Offices | `false` | Optional |
| **5 Kilo (AAiT)** | `AAiT Engineering Labs & Workshops` | Labs / Workshops | `false` | Optional |
| **5 Kilo (AAiT)** | `AAiT Library` | Library | `false` | Optional |
| **5 Kilo (AAiT)** | `5 Kilo Student Dormitory` | Student Residence | `true` | **Yes** |
| **FBE Campus** | `FBE Academic Building` | Classrooms / Offices | `false` | Optional |
| **FBE Campus** | `FBE Library` | Library | `false` | Optional |
| **FBE Campus** | `FBE Student Dormitory` | Student Residence | `true` | **Yes** |

---

## 6. Developer Handoff Notes

For **T-02 (Models)**, **T-06 (Request Form UI)**, and **T-09/T-10 (`server/constants.js` & Request API)**, the agreed lists can be exported in `server/constants.js` using the structure below:

```js
export const CATEGORIES = [
  'Plumbing & Water',
  'Electrical & Lighting',
  'Furniture & Fixtures',
  'Doors, Windows & Locks',
  'Network & IT Infrastructure',
  'HVAC & Ventilation',
  'Sanitation & Civil Works',
  'Other',
];

export const CAMPUS_AREAS = [
  '4 Kilo (CNCS)',
  '6 Kilo (Main Campus)',
  '5 Kilo (AAiT)',
  'FBE Campus',
];

export const BUILDINGS = [
  // 4 Kilo (CNCS)
  { campusArea: '4 Kilo (CNCS)', name: 'New Building (Graduate & CS)', isDormitory: false },
  { campusArea: '4 Kilo (CNCS)', name: 'Science Library (Digital Library)', isDormitory: false },
  { campusArea: '4 Kilo (CNCS)', name: 'Academic Block A (Classrooms)', isDormitory: false },
  { campusArea: '4 Kilo (CNCS)', name: 'Academic Block B (Classrooms)', isDormitory: false },
  { campusArea: '4 Kilo (CNCS)', name: 'Computer Science Lab Building', isDormitory: false },
  { campusArea: '4 Kilo (CNCS)', name: 'Natural Science Lab Building', isDormitory: false },
  { campusArea: '4 Kilo (CNCS)', name: '4 Kilo Administration Building', isDormitory: false },
  { campusArea: '4 Kilo (CNCS)', name: '4 Kilo Student Cafeteria', isDormitory: false },
  { campusArea: '4 Kilo (CNCS)', name: '4 Kilo Male Dormitory - Block A', isDormitory: true },
  { campusArea: '4 Kilo (CNCS)', name: '4 Kilo Male Dormitory - Block B', isDormitory: true },
  { campusArea: '4 Kilo (CNCS)', name: '4 Kilo Female Dormitory', isDormitory: true },

  // 6 Kilo (Main Campus)
  { campusArea: '6 Kilo (Main Campus)', name: 'Main Administration Building', isDormitory: false },
  { campusArea: '6 Kilo (Main Campus)', name: 'Kennedy Library', isDormitory: false },
  { campusArea: '6 Kilo (Main Campus)', name: 'Nelson Mandela Hall', isDormitory: false },
  { campusArea: '6 Kilo (Main Campus)', name: 'NCR Classroom Building', isDormitory: false },
  { campusArea: '6 Kilo (Main Campus)', name: '6 Kilo Student Cafeteria', isDormitory: false },
  { campusArea: '6 Kilo (Main Campus)', name: '6 Kilo Male Dormitory', isDormitory: true },
  { campusArea: '6 Kilo (Main Campus)', name: '6 Kilo Female Dormitory', isDormitory: true },

  // 5 Kilo (AAiT)
  { campusArea: '5 Kilo (AAiT)', name: 'AAiT Main Academic Block', isDormitory: false },
  { campusArea: '5 Kilo (AAiT)', name: 'AAiT Engineering Labs & Workshops', isDormitory: false },
  { campusArea: '5 Kilo (AAiT)', name: 'AAiT Library', isDormitory: false },
  { campusArea: '5 Kilo (AAiT)', name: '5 Kilo Student Dormitory', isDormitory: true },

  // FBE Campus
  { campusArea: 'FBE Campus', name: 'FBE Academic Building', isDormitory: false },
  { campusArea: 'FBE Campus', name: 'FBE Library', isDormitory: false },
  { campusArea: 'FBE Campus', name: 'FBE Student Dormitory', isDormitory: true },
];
```
