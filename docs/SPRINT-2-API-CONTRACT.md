# Sprint 2 API Contract — Request Photos & Requester Request Tracking

**Status:** Draft for S2-01 freeze  
**Owner:** Abel Hadush (Backend lead, Product Owner)  
**Scope:** Sprint 2 — US-06, US-07, US-08 (FR7–FR14, FR26, FR27)  
**Base URL:** `http://localhost:5001/api` (configured via `VITE_API_URL` on client, `PORT` on server)  
**Stack:** Express 5 (`^5.3.0`), Mongoose 9 (`^9.13.2`), Node ESM (`"type": "module"`)  
**References:** [SPRINT-2-3-ASSIGNMENT.md](./SPRINT-2-3-ASSIGNMENT.md), [SRS.md](./SRS.md), [REQUIREMENTS-SHEET.md](./REQUIREMENTS-SHEET.md), [API_CONTRACT.md](../client/src/api/API_CONTRACT.md)

This document is the **single source of truth** for all Sprint 2 request endpoints, photo upload rules, data schemas, and error payloads. Frontend (`client/`), backend (`server/`), and test work should build strictly against this contract.

---

## Table of Contents

1. [Endpoint Overview](#1-endpoint-overview)
2. [Authentication, Roles & Common Conventions](#2-authentication-roles--common-conventions)
3. [Standard Response & Error Envelope](#3-standard-response--error-envelope)
4. [Shared Domain Constants & Validation Rules](#4-shared-domain-constants--validation-rules)
5. [Optional Photo Metadata Schema & Storage Rules](#5-optional-photo-metadata-schema--storage-rules)
6. [Request Data Shapes (List, Detail & Mongoose Schema)](#6-request-data-shapes-list-detail--mongoose-schema)
7. [Endpoint Specifications](#7-endpoint-specifications)
   - [7.1 `POST /api/requests` — Create Request (with Optional Photo)](#71-post-apirequests--create-request-with-optional-photo)
   - [7.2 `GET /api/requests/mine` — List Own Requests](#72-get-apirequestsmine--list-own-requests)
   - [7.3 `GET /api/requests/:id` — Get Own Request Details](#73-get-apirequestsid--get-own-request-details)
   - [7.4 `GET /api/requests/:id/photo` — Fetch Protected Request Photo](#74-get-apirequestsidphoto--fetch-protected-request-photo)
   - [7.5 `PATCH /api/requests/:id` — Edit Own Request (`Submitted` Only)](#75-patch-apirequestsid--edit-own-request-submitted-only)
   - [7.6 `POST /api/requests/:id/cancel` — Cancel Own Request (`Submitted` Only)](#76-post-apirequestsidcancel--cancel-own-request-submitted-only)
8. [Codebase Alignment Gaps (Sprint 1 → Sprint 2)](#8-codebase-alignment-gaps-sprint-1--sprint-2)
9. [Test Matrix (S2-08 & S2-09 Traceability)](#9-test-matrix-s2-08--s2-09-traceability)

---

## 1. Endpoint Overview

All endpoints are mounted under `/api/requests` in `server/routes/requestRoutes.js`.

| Method | Path | Purpose | Task / Owners | FR / NFR | Auth & Role (Sprint 2) |
|---|---|---|---|---|---|
| `POST` | `/api/requests` | Create a request with optional JPEG/PNG photo (≤ 5 MB) | S2-05 (Abel), S2-06 (Dani) | FR7–FR11, FR26, NFR-6.3, NFR-10.7 | `Bearer` JWT; `student` or `staff` |
| `GET` | `/api/requests/mine` | List authenticated requester's requests, newest first (max 20/page) | S2-03 (Beza), S2-06 (Dani) | FR12, NFR-1.7, NFR-5.3 | `Bearer` JWT; `student` or `staff` |
| `GET` | `/api/requests/:id` | Get full details of an own request | S2-03 (Beza), S2-06 (Dani) | FR13, NFR-1.7, NFR-12.3 | `Bearer` JWT; `student` or `staff` **owner only** |
| `GET` | `/api/requests/:id/photo` | Stream stored photo bytes with auth & ownership check | S2-05 (Abel), S2-06 (Dani) | FR9, FR13, NFR-12.4 | `Bearer` JWT; `student` or `staff` **owner only** |
| `PATCH` | `/api/requests/:id` | Edit allowed fields and/or replace/remove photo while `Submitted` | S2-04 (Aklilebrhan), S2-07 (Anwar) | FR7–FR10, FR14, NFR-1.5, NFR-1.6 | `Bearer` JWT; `student` or `staff` **owner only** |
| `POST` | `/api/requests/:id/cancel` | Cancel own request while `Submitted` (preserves record & history) | S2-04 (Aklilebrhan), S2-07 (Anwar) | FR14, FR26, FR27, NFR-1.5, NFR-12.6 | `Bearer` JWT; `student` or `staff` **owner only** |

> **Express 5 Route Ordering Requirement:** `router.get('/mine', ...)` **must** be registered **before** `router.get('/:id', ...)` in `server/routes/requestRoutes.js`. Otherwise `/api/requests/mine` is matched as `:id = "mine"` and fails with `400 INVALID_ID`.

> **Sprint 3 Forward-Compatibility:** Existing auth endpoints (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`) remain governed by [API_CONTRACT.md](../client/src/api/API_CONTRACT.md). In Sprint 2, `GET /api/requests/:id`, `GET /api/requests/:id/photo`, `PATCH /api/requests/:id`, and `POST /api/requests/:id/cancel` allow **only the owning requester** (`student` or `staff`). Sprint 3 will extend read access on `GET /api/requests/:id` (and `/photo`) to `admin` and the currently assigned `technician` with role-scoped projections per `NFR-12.3`.

---

## 2. Authentication, Roles & Common Conventions

1. **Authentication Header:** Every Sprint 2 endpoint uses the existing `protect` middleware (`server/middleware/authMiddleware.js`) and requires:
   ```http
   Authorization: Bearer <jwt-token>
   ```
   Missing header, non-`Bearer` prefix, blank token, invalid/expired token, or deleted user returns `401 Unauthorized`.
2. **Role Authorization (`NFR-10.2`, `NFR-6.5`):**
   - `student` and `staff` are the requester roles allowed to create, list, view, edit, and cancel **their own** requests.
   - `technician` and `admin` calling requester-only endpoints in Sprint 2 receive `403 Forbidden` with message `"You do not have permission for this action"`.
3. **Ownership Check Order (`:id` Routes):**
   1. Validate `:id` is a valid 24-hex MongoDB `ObjectId` string (not the human-readable `REQ-YYYY-NNNNN`). Invalid format → `400 Bad Request` (`INVALID_ID`).
   2. Load request from MongoDB. Missing document → `404 Not Found` (`NOT_FOUND`).
   3. Confirm `String(request.requester) === String(req.user._id)` (and requester role). Mismatch → `403 Forbidden` (`FORBIDDEN`, `"You do not have permission for this action"`).
   4. For `PATCH` and `cancel`, enforce `status === 'Submitted'`. Any other status → `409 Conflict` (`INVALID_STATUS_TRANSITION`).
4. **Atomic Status Guard:** Perform `PATCH` and `POST /cancel` updates with a conditional filter (`{ _id: id, requester: requesterId, status: 'Submitted' }`). If the initial check found an owned document but the conditional write matches `0` documents (concurrent admin assignment/rejection), return `409 Conflict` (`INVALID_STATUS_TRANSITION`).
5. **Identifiers & Timestamps:**
   - `id`: MongoDB `_id` serialized as a string. Used in URL `:id` params.
   - `requestId`: Human-readable unique code generated on create via `Counter` (`REQ-<YYYY>-<5-digit-seq>`, e.g. `REQ-2026-00001`). Never writable by clients.
   - All timestamps (`createdAt`, `updatedAt`, `changedAt`, `uploadedAt`) are ISO 8601 UTC strings (e.g. `"2026-12-29T06:45:00.000Z"`).
6. **Why `POST /api/requests/:id/cancel` instead of `DELETE`:** Per SRS Table 3.2, Table 3.6, `FR26`, and `NFR-12.6`, cancelled requests are **not deleted**; they transition to `status: "Cancelled"`, append a `statusHistory` record, and are retained (with their photo) for the 2-year retention period.
7. **Privacy (`NFR-12.3`, `NFR-12.4`):**
   - Never expose `password`, internal file paths, `storageKey`, or storage credentials.
   - On requester detail responses, `assignedWorker` includes only `{ id, name }` (no `email` or `phone`).
   - Photos must never be served via an unauthenticated public static directory (such as `app.use('/uploads', express.static(...))`).

---

## 3. Standard Response & Error Envelope

### 3.1 Success Envelope

All JSON success responses include `success: true` plus the resource key:

```json
{
  "success": true,
  "request": { "...": "..." }
}
```

List responses (`GET /api/requests/mine`) return:

```json
{
  "success": true,
  "requests": [],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 0,
    "totalPages": 0
  }
}
```

### 3.2 Standard Error Envelope

Every error response across all Sprint 2 endpoints uses this JSON structure (backward-compatible with `server/app.js`, `authController.js`, and `client/src/api/errorUtils.js`):

```json
{
  "success": false,
  "code": "VALIDATION_ERROR",
  "message": "Validation failed",
  "errors": {
    "location.building": "Building is required",
    "photo": "Photo must be a JPEG or PNG image"
  }
}
```

| Property | Type | Required | Description |
|---|---|---|---|
| `success` | `boolean` | Yes | Always `false` on error responses. |
| `code` | `string` | Yes (Sprint 2) | Stable uppercase `SNAKE_CASE` machine-readable code for tests and UI logic. |
| `message` | `string` | Yes | Plain-language summary safe to show directly to users (`NFR-2.5`). |
| `errors` | `Record<string, string>` | Conditional | Field-level validation messages keyed by canonical API field path (`title`, `description`, `category`, `location.campusArea`, `location.building`, `location.floor`, `location.room`, `photo`, `removePhoto`, `page`, `limit`, or disallowed field name). Omitted when not field-specific. |

> Never include stack traces, raw database errors, local filesystem paths, or storage provider secrets in any response.

### 3.3 Canonical Error Codes

| HTTP Status | `code` | When Returned | Default `message` |
|---|---|---|---|
| `400` | `VALIDATION_ERROR` | Missing/invalid request fields, malformed JSON, empty `PATCH`, invalid pagination params, disallowed editable fields, empty (0-byte) photo, multiple photos, or unexpected multipart file field | `"Validation failed"` |
| `400` | `INVALID_ID` | `:id` path parameter is not a valid 24-hex MongoDB `ObjectId` | `"Invalid request ID"` |
| `401` | `UNAUTHORIZED` | Missing, malformed, invalid, or expired Bearer token, or user not found | `"Not authorized, token missing"` / `"Not authorized, invalid token"` / `"Not authorized, user not found"` |
| `403` | `FORBIDDEN` | User role is not permitted for the endpoint, or user does not own the target request | `"You do not have permission for this action"` |
| `404` | `NOT_FOUND` | Request with valid `:id` does not exist, or `GET /:id/photo` called when `photo` is `null` | `"Request not found"` / `"No photo attached to this request"` |
| `409` | `INVALID_STATUS_TRANSITION` | Editing or cancelling a request whose status is not `Submitted` (including already `Cancelled`), or concurrent status change | `"Only requests with status Submitted can be edited"` / `"Only requests with status Submitted can be cancelled"` / `"Request is already cancelled"` |
| `413` | `FILE_TOO_LARGE` | Uploaded `photo` exceeds `5,242,880` bytes (5 MB) | `"Photo must be 5 MB or smaller"` |
| `415` | `UNSUPPORTED_MEDIA_TYPE` | Request `Content-Type` is unsupported, or uploaded `photo` fails MIME type, extension, or magic-byte check (not real JPEG/PNG) | `"Photo must be a JPEG or PNG image"` / `"Unsupported Content-Type. Use multipart/form-data or application/json."` |
| `500` | `INTERNAL_SERVER_ERROR` | Unexpected server/database error | `"Internal server error"` |
| `502` | `PHOTO_STORAGE_ERROR` | Storage backend returned an error or failed to persist/read the photo | `"Could not store the photo right now. Your request was not saved. Please try again."` |
| `503` | `SERVICE_UNAVAILABLE` | Storage backend is unconfigured/unreachable/timed out, or database is temporarily unavailable (`NFR-6.2`, `NFR-6.3`) | `"Photo storage is temporarily unavailable. Your request was not saved. Please try again."` / `"Service temporarily unavailable. Please try again later."` |

---

## 4. Shared Domain Constants & Validation Rules

`server/constants.js` is the single backend source for enums and limits (keep mirrored with `client/src/constants/requestOptions.js`).

### 4.1 Categories (`CATEGORIES` — 8 values)

Active list from [REQUIREMENTS-SHEET.md](./REQUIREMENTS-SHEET.md) and `server/constants.js` (supersedes the 6-item draft in SRS FR7):

- `"Plumbing & Water"`
- `"Electrical & Lighting"`
- `"Furniture & Fixtures"`
- `"Doors, Windows & Locks"`
- `"Network & IT Infrastructure"`
- `"HVAC & Ventilation"`
- `"Sanitation & Civil Works"`
- `"Other"`

### 4.2 Campus Areas & Buildings (`CAMPUS_AREAS`, `BUILDING_METADATA`)

4 campus areas and 25 buildings (matching [REQUIREMENTS-SHEET.md](./REQUIREMENTS-SHEET.md) §5 and `client/src/constants/requestOptions.js`):

- **Campus areas:** `"4 Kilo (CNCS)"`, `"6 Kilo (Main Campus)"`, `"5 Kilo (AAiT)"`, `"FBE Campus"`
- **Dormitories (`isDormitory: true` — require both `floor` and `room` per `FR8`):**
  - `4 Kilo (CNCS)`: `"4 Kilo Male Dormitory - Block A"`, `"4 Kilo Male Dormitory - Block B"`, `"4 Kilo Female Dormitory"`
  - `6 Kilo (Main Campus)`: `"6 Kilo Male Dormitory"`, `"6 Kilo Female Dormitory"`
  - `5 Kilo (AAiT)`: `"5 Kilo Student Dormitory"`
  - `FBE Campus`: `"FBE Student Dormitory"`
- **Non-dormitory buildings (18 buildings):** `floor` and `room` are optional.
- Every building must match an entry in `BUILDING_METADATA` whose `campusArea` equals `location.campusArea`.

### 4.3 Request Statuses (`REQUEST_STATUSES` — SRS Table 3.2, `NFR-8.2`)

Fixed set (exact case):

`"Submitted"` | `"Assigned"` | `"In Progress"` | `"Completed"` | `"Rejected"` | `"Cancelled"`

Sprint 2 transitions:
- `(none)` → `"Submitted"` (`POST /api/requests`, Student/Staff)
- `"Submitted"` → `"Cancelled"` (`POST /api/requests/:id/cancel`, owning requester)
- All other transitions are rejected in Sprint 2 (Assignment, Rejection, In Progress, and Completed arrive in Sprint 3).

### 4.4 Field Validation Matrix

| Canonical Field Key | FormData Key (`multipart/form-data`) | Type | Required | Rule | Validation Error Message |
|---|---|---|---|---|---|
| `title` | `title` | String | Yes | Trimmed; `1`–`100` chars | `"Title is required"` / `"Title must be 100 characters or fewer"` |
| `description` | `description` | String | Yes | Trimmed; `10`–`1000` chars *(note 1)* | `"Description is required"` / `"Description must be at least 10 characters"` / `"Description must be 1000 characters or fewer"` |
| `category` | `category` | String | Yes | Exact match in `CATEGORIES` | `"Category is required"` / `"Category must be one of the supported values"` |
| `location.campusArea` | `location[campusArea]` | String | Yes | Exact match in `CAMPUS_AREAS` | `"Campus area is required"` / `"Campus area must be one of the supported values"` |
| `location.building` | `location[building]` | String | Yes | Exact match in `BUILDINGS`; must belong to `location.campusArea` | `"Building is required"` / `"Building must be one of the supported values"` / `"Building must be in the selected campus area"` |
| `location.floor` | `location[floor]` | String | Dormitory only | Trimmed; max `10` chars. Required when `isDormitory === true`; blank omits/clears when `false` | `"Floor is required for dormitories"` / `"Floor must be 10 characters or fewer"` |
| `location.room` | `location[room]` | String | Dormitory only | Trimmed; max `20` chars. Required when `isDormitory === true`; blank omits/clears when `false` | `"Room or dorm number is required for dormitories"` / `"Room or dorm number must be 20 characters or fewer"` |
| `photo` | `photo` | File | No | At most 1 file; `image/jpeg` or `image/png`; valid extension & magic bytes; `1` B to `5,242,880` B (5 MB) | See §5.2 |
| `removePhoto` | `removePhoto` | Boolean / `"true"` / `"false"` | No (`PATCH` only) | Only valid on `PATCH`. Cannot be `true` together with an uploaded `photo` file | `"Cannot upload and remove a photo in the same request"` |

> *Note 1:* `docs/SRS.md` FR7 states 1–1000 chars for `description`, whereas `docs/REQUIREMENTS-SHEET.md`, `server/models/MaintenanceRequest.js`, `server/controllers/requestController.js`, and `client/src/validation/requestSchemas.js` all enforce **10–1000 chars**. Sprint 2 keeps **10–1000 chars** to match active code and tests.

> **Wire Encoding Rule for `location`:**
> - In `application/json`, send nested object: `{ "location": { "campusArea": "...", "building": "...", "floor": "...", "room": "..." } }`.
> - In `multipart/form-data`, send bracket-notation keys: `location[campusArea]`, `location[building]`, `location[floor]`, `location[room]` (parsed into `req.body.location` automatically by Multer/`append-field`). Do **not** mix JSON-stringified `location` or dotted keys.
> - Error keys in `errors` always use dot notation (`location.campusArea`, `location.building`, `location.floor`, `location.room`) regardless of request `Content-Type`.

---

## 5. Optional Photo Metadata Schema & Storage Rules

### 5.1 Photo Metadata Schema (Mongoose Subdocument + API Projection)

Stored on `MaintenanceRequest.photo` as a nested subdocument defaulting to `null` (when no photo is attached). Use **`storageKey`** as the single canonical persistence field (if Cloudinary or another cloud object store is used, store its `publicId` inside `storageKey`—do **not** add both columns).

| Field | Mongoose Type | Constraints | Stored in DB | Returned in API | Notes |
|---|---|---|---|---|---|
| `url` | `String` | Required when `photo !== null`; trimmed; non-empty | Yes | Yes | Preferred value: protected app path `"/api/requests/<id>/photo"` (enforces `NFR-12.4`). If object storage with short-lived signed URLs is used later, return the signed URL here. |
| `storageKey` | `String` | Required when `photo !== null`; trimmed; opaque server-generated identifier (UUID/timestamp + `.jpg`/`.png`, or provider `publicId`) | Yes | **No** | Internal key used for read/delete/cleanup. Never derived from untrusted `originalName`. **Omitted from HTTP JSON responses** to avoid leaking internal paths or provider keys. |
| `mimeType` | `String` | Required when `photo !== null`; enum `['image/jpeg', 'image/png']` | Yes | Yes | Normalized from validated magic bytes / MIME type. |
| `size` | `Number` | Required when `photo !== null`; integer bytes; `min: 1`, `max: 5242880` | Yes | Yes | Exact stored byte size (`5 * 1024 * 1024` = `5242880`). |
| `originalName` | `String` | Required when `photo !== null`; trimmed; `maxlength: 255` | Yes | Yes | Sanitized basename only (strip directory paths, null bytes, and control chars). Display text only. |
| `uploadedAt` | `Date` | Optional; defaults to `Date.now` | Yes (optional) | Optional (ISO 8601) | Aids 2-year retention cleanup (`NFR-12.6`). |

**Persisted Mongoose Subdocument Example (`MaintenanceRequest.photo`):**

```js
const photoSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    storageKey: { type: String, required: true, trim: true }, // provider publicId if using cloud storage
    mimeType: {
      type: String,
      enum: ['image/jpeg', 'image/png'],
      required: true,
    },
    size: {
      type: Number,
      required: true,
      min: 1,
      max: 5 * 1024 * 1024,
    },
    originalName: { type: String, required: true, trim: true, maxlength: 255 },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);
```

**API Response Projection Example (`request.photo`):**

```json
{
  "url": "/api/requests/676f1a2b3c4d5e6f7a8b9c0d/photo",
  "mimeType": "image/jpeg",
  "size": 482910,
  "originalName": "leaking-pipe.jpg"
}
```

When no photo is attached, `request.photo` is `null`.

### 5.2 Upload Validation & Security Rules (`FR9`, `NFR-10.7`, `NFR-12.4`, `NFR-12.9`)

- **Upload parser:** Use `multer` in memory storage (`limits: { fileSize: 5 * 1024 * 1024, files: 1 }`) or equivalent streaming middleware restricted to single field `photo`.
- **Allowed MIME types:** `image/jpeg`, `image/png`.
- **Allowed extensions (case-insensitive):** `.jpg`, `.jpeg`, `.png` (must match the detected format).
- **Magic-byte verification (mandatory on server — do not trust `Content-Type` header alone):**
  - JPEG starts with `FF D8 FF`.
  - PNG starts with `89 50 4E 47 0D 0A 1A 0A`.
- **Size boundary:**
  - `size === 0` → `400 VALIDATION_ERROR` (`errors.photo`: `"Photo file cannot be empty"`).
  - `1 <= size <= 5,242,880` → allowed.
  - `size > 5,242,880` → `413 FILE_TOO_LARGE` (`errors.photo`: `"Photo must be 5 MB or smaller"`).
- **Type mismatch (GIF, WebP, SVG, PDF, HTML, spoofed `.jpg`, etc.)** → `415 UNSUPPORTED_MEDIA_TYPE` (`errors.photo`: `"Photo must be a JPEG or PNG image"`).
- **Multiple files (`files > 1`) or unexpected file field name** → `400 VALIDATION_ERROR` (`errors.photo`: `"Only one photo may be attached using the 'photo' field"`).
- **Data residency & privacy (`NFR-12.4`, `NFR-12.9`):**
  - Production storage must stay in Ethiopia (local server disk outside public web root, or Ethiopia-hosted S3-compatible store). Do not commit uploaded files to Git (`.gitignore` local upload dir, e.g. `server/uploads/`).
  - For local development and automated tests, inject a storage adapter (`{ savePhoto, deletePhoto, getPhotoStream }`) so unit/integration tests run without external cloud accounts.
  - UI note (`NFR-12.4`): Keep the reminder advising requesters to photograph only the damaged item and avoid capturing faces or private belongings.

### 5.3 Storage Failure & Atomicity Guarantees (`NFR-6.3`)

1. **Validate first:** Validate all text fields and the photo buffer (size, MIME, extension, magic bytes) **before** writing to storage or MongoDB.
2. **Never save an invalid request (`POST /api/requests`):**
   - Upload to storage only after validation succeeds.
   - If storage upload throws/times out → do **not** call `Counter` or `MaintenanceRequest.create()`; return `502` (`PHOTO_STORAGE_ERROR`) or `503` (`SERVICE_UNAVAILABLE`).
   - If MongoDB save fails **after** storage upload succeeded → call `deletePhoto(storageKey)` (best-effort cleanup; log failure without masking the DB error), then pass error to the Express error handler.
3. **Preserve existing state on edit failure (`PATCH /api/requests/:id`):**
   - Validate merged fields + new photo before uploading.
   - Upload new photo first. If upload fails → return `502`/`503` and leave the existing request and photo untouched.
   - Commit MongoDB update conditionally (`status: 'Submitted'`).
     - If DB write fails or returns `409` → delete the **new** `storageKey` (best-effort) and leave the **old** photo untouched.
     - Only **after** DB update succeeds, delete the **old** `storageKey` (best-effort; log cleanup failures without failing the `200` response).
4. **Do not delete photo on cancel (`POST /api/requests/:id/cancel`):** Retained for 2 years per `NFR-12.6`.

---

## 6. Request Data Shapes (List, Detail & Mongoose Schema)

### 6.1 Extended `MaintenanceRequest` Mongoose Schema (for Hamid — S2-02)

Extends `server/models/MaintenanceRequest.js` while keeping Sprint 1 fields compatible:

```js
{
  requestId:       { type: String, required: true, unique: true },           // REQ-<YYYY>-<5-digit-seq>
  title:           { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
  description:     { type: String, required: true, trim: true, minlength: 10, maxlength: 1000 },
  category:        { type: String, enum: CATEGORIES, required: true },
  location: {
    campusArea:    { type: String, enum: CAMPUS_AREAS, required: true },
    building:      { type: String, enum: BUILDING_NAMES, required: true },
    floor:         { type: String, trim: true, maxlength: 10 },              // required if dormitory (validated)
    room:          { type: String, trim: true, maxlength: 20 },              // required if dormitory (validated)
  },
  photo:           { type: photoSchema, default: null },                     // §5.1; storageKey never returned in API
  status:          { type: String, enum: REQUEST_STATUSES, default: 'Submitted', required: true },
  requester:       { type: ObjectId, ref: 'User', required: true, index: true },

  // Forward-compatible fields displayed on GET /api/requests/:id (FR13);
  // populated on create/cancel (statusHistory) and expanded in Sprint 3.
  assignedWorker:  { type: ObjectId, ref: 'User', default: null },
  rejectionReason: { type: String, trim: true, maxlength: 500, default: null },
  notes: [{
    text:          { type: String, required: true, trim: true, minlength: 1, maxlength: 500 },
    author:        { type: ObjectId, ref: 'User', required: true },
    createdAt:     { type: Date, default: Date.now },
  }],
  statusHistory: [{
    oldStatus:     { type: String, enum: [...REQUEST_STATUSES, null], default: null },
    newStatus:     { type: String, enum: REQUEST_STATUSES, required: true },
    changedBy:     { type: ObjectId, ref: 'User', required: true },
    changedAt:     { type: Date, default: Date.now },
  }],
}
// Schema options: { timestamps: true }
// Recommended index for GET /api/requests/mine:
// maintenanceRequestSchema.index({ requester: 1, createdAt: -1, _id: -1 });
```

> **Legacy Sprint 1 Documents:** Existing documents inserted before Sprint 2 may lack `title`, `location.campusArea`, `photo`, `assignedWorker`, `rejectionReason`, `notes`, or `statusHistory`. Response formatters should normalize missing fields safely (`title: doc.title ?? ''`, `photo: doc.photo ? formatPhoto(doc.photo, doc._id) : null`, `assignedWorker: null`, `rejectionReason: doc.rejectionReason ?? null`, `notes: doc.notes ?? []`, `statusHistory: doc.statusHistory ?? []`).

### 6.2 Request Summary Shape (`GET /api/requests/mine` items — FR12)

| Field | Type | Source / Meaning |
|---|---|---|
| `id` | `string` | `String(doc._id)` (use for `/api/requests/:id` navigation) |
| `requestId` | `string` | Human-readable ID (`REQ-2026-00001`) |
| `title` | `string` | Request title |
| `category` | `string` | Exact value from `CATEGORIES` |
| `building` | `string` | Projected from `doc.location.building` |
| `campusArea` | `string` | Projected from `doc.location.campusArea` |
| `status` | `string` | Exact value from `REQUEST_STATUSES` |
| `hasPhoto` | `boolean` | `Boolean(doc.photo?.url)` (lightweight indicator for list UI) |
| `createdAt` | `string` | Submission date/time (ISO 8601 UTC) |

### 6.3 Request Detail Shape (`POST` 201, `GET /:id` 200, `PATCH /:id` 200, `POST /:id/cancel` 200 — FR13)

| Field | Type | Nullable | Privacy / Notes |
|---|---|---|---|
| `id` | `string` | No | `String(doc._id)` |
| `requestId` | `string` | No | `REQ-<YYYY>-<5-digit-seq>` |
| `title` | `string` | No | Trimmed, 1–100 chars |
| `description` | `string` | No | Trimmed, 10–1000 chars |
| `category` | `string` | No | Exact value from `CATEGORIES` |
| `location` | `object` | No | `{ campusArea, building, floor?, room? }` (`floor` and `room` omitted when blank/unset, matching Sprint 1 convention) |
| `photo` | `object \| null` | Yes | `null` or `{ url, mimeType, size, originalName }` (**never** `storageKey`) |
| `status` | `string` | No | Exact value from `REQUEST_STATUSES` |
| `requester` | `string` | No | `String(doc.requester)` (no email/phone) |
| `assignedWorker` | `object \| null` | Yes | `null` or `{ id, name }` (**never** `email` or `phone` — `NFR-12.3`) |
| `rejectionReason` | `string \| null` | Yes | `null` unless `Rejected` (Sprint 3) |
| `notes` | `array` | No | `[]` or `{ id, text, author: { id, name }, createdAt }[]` (Sprint 3) |
| `statusHistory` | `array` | No | Chronological (oldest first): `{ oldStatus, newStatus, changedBy: { id, name, role }, changedAt }[]` (never email/phone) |
| `createdAt` | `string` | No | ISO 8601 UTC |
| `updatedAt` | `string` | No | ISO 8601 UTC |

---

## 7. Endpoint Specifications

### 7.1 `POST /api/requests` — Create Request (with Optional Photo)

- **Owner:** Abel (S2-05) | **Frontend:** Dani (S2-06)
- **Auth:** `Bearer` JWT (`student` or `staff`)
- **Accepted `Content-Type`:**
  - `multipart/form-data` — canonical format when attaching `photo` (also valid without `photo`)
  - `application/json` — supported for backward compatibility with no-photo submissions
  - Anything else → `415 UNSUPPORTED_MEDIA_TYPE`

**Request Example — `multipart/form-data`**

```http
POST /api/requests HTTP/1.1
Authorization: Bearer <jwt-token>
Content-Type: multipart/form-data; boundary=----CmsBoundary

title: Leaking pipe under sink
description: Water is continuously leaking beneath the second-floor washroom sink.
category: Plumbing & Water
location[campusArea]: 4 Kilo (CNCS)
location[building]: 4 Kilo Male Dormitory - Block A
location[floor]: 2
location[room]: Dorm 204
photo: <binary JPEG or PNG, <= 5242880 bytes>
```

**Request Example — `application/json` (no photo)**

```json
{
  "title": "Flickering hallway light",
  "description": "The light near the main stairwell flickers continuously.",
  "category": "Electrical & Lighting",
  "location": {
    "campusArea": "4 Kilo (CNCS)",
    "building": "New Building (Graduate & CS)",
    "floor": "2"
  }
}
```

> **Server-side initialization:** `requestId` generated via `Counter`, `status: "Submitted"`, `requester: req.user._id`, `assignedWorker: null`, `rejectionReason: null`, `notes: []`, `statusHistory: [{ oldStatus: null, newStatus: "Submitted", changedBy: req.user._id, changedAt }]`.

**Success Response — `201 Created`**

```json
{
  "success": true,
  "request": {
    "id": "676f1a2b3c4d5e6f7a8b9c0d",
    "requestId": "REQ-2026-00012",
    "title": "Leaking pipe under sink",
    "description": "Water is continuously leaking beneath the second-floor washroom sink.",
    "category": "Plumbing & Water",
    "location": {
      "campusArea": "4 Kilo (CNCS)",
      "building": "4 Kilo Male Dormitory - Block A",
      "floor": "2",
      "room": "Dorm 204"
    },
    "photo": {
      "url": "/api/requests/676f1a2b3c4d5e6f7a8b9c0d/photo",
      "mimeType": "image/jpeg",
      "size": 482910,
      "originalName": "leaking-pipe.jpg"
    },
    "status": "Submitted",
    "requester": "675a0b1c2d3e4f5a6b7c8d9e",
    "assignedWorker": null,
    "rejectionReason": null,
    "notes": [],
    "statusHistory": [
      {
        "oldStatus": null,
        "newStatus": "Submitted",
        "changedBy": {
          "id": "675a0b1c2d3e4f5a6b7c8d9e",
          "name": "Abebe Bikila",
          "role": "student"
        },
        "changedAt": "2026-12-29T06:45:00.000Z"
      }
    ],
    "createdAt": "2026-12-29T06:45:00.000Z",
    "updatedAt": "2026-12-29T06:45:00.000Z"
  }
}
```

*(If no photo was attached, `"photo": null`.)*

**Error Responses**

- **`400 Bad Request` — Validation failed / empty file / multiple files / malformed JSON**
  ```json
  {
    "success": false,
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "errors": {
      "title": "Title is required",
      "location.floor": "Floor is required for dormitories",
      "location.room": "Room or dorm number is required for dormitories"
    }
  }
  ```
- **`401 Unauthorized`:** Missing/invalid/expired JWT (`code: "UNAUTHORIZED"`).
- **`403 Forbidden`:** Authenticated user role is not `student` or `staff` (`code: "FORBIDDEN"`, `message: "You do not have permission for this action"`).
- **`413 Payload Too Large` — Photo > 5 MB (`5,242,880` bytes)**
  ```json
  {
    "success": false,
    "code": "FILE_TOO_LARGE",
    "message": "Photo must be 5 MB or smaller",
    "errors": {
      "photo": "Photo must be 5 MB or smaller"
    }
  }
  ```
- **`415 Unsupported Media Type` — Invalid photo type or spoofed magic bytes / unsupported `Content-Type`**
  ```json
  {
    "success": false,
    "code": "UNSUPPORTED_MEDIA_TYPE",
    "message": "Photo must be a JPEG or PNG image",
    "errors": {
      "photo": "Photo must be a JPEG or PNG image"
    }
  }
  ```
- **`502 Bad Gateway` — Storage write failed (no request saved)**
  ```json
  {
    "success": false,
    "code": "PHOTO_STORAGE_ERROR",
    "message": "Could not store the photo right now. Your request was not saved. Please try again."
  }
  ```
- **`503 Service Unavailable` — Storage unavailable/unconfigured/timeout or DB unavailable (no request saved)**
  ```json
  {
    "success": false,
    "code": "SERVICE_UNAVAILABLE",
    "message": "Photo storage is temporarily unavailable. Your request was not saved. Please try again."
  }
  ```
- **`500 Internal Server Error`:** Unexpected error (`code: "INTERNAL_SERVER_ERROR"`).

---

### 7.2 `GET /api/requests/mine` — List Own Requests

- **Owner:** Beza (S2-03) | **Frontend:** Dani (S2-06)
- **Auth:** `Bearer` JWT (`student` or `staff`)
- **Ownership filter:** Always queried strictly with `{ requester: req.user._id }` (ignore any client-supplied `requester` or `requesterId` query params).
- **Sorting:** **Newest first** — `{ createdAt: -1, _id: -1 }`.

**Query Parameters**

| Param | Type | Default | Constraints |
|---|---|---|---|
| `page` | integer | `1` | Must be integer `>= 1` |
| `limit` | integer | `20` | Must be integer `1`–`20` (per `NFR-5.3`: max 20 requests per page) |

**Success Response — `200 OK`**

```json
{
  "success": true,
  "requests": [
    {
      "id": "676f1a2b3c4d5e6f7a8b9c0d",
      "requestId": "REQ-2026-00012",
      "title": "Leaking pipe under sink",
      "category": "Plumbing & Water",
      "building": "4 Kilo Male Dormitory - Block A",
      "campusArea": "4 Kilo (CNCS)",
      "status": "Submitted",
      "hasPhoto": true,
      "createdAt": "2026-12-29T06:45:00.000Z"
    },
    {
      "id": "676e990123456789abcdef01",
      "requestId": "REQ-2026-00011",
      "title": "Broken desk leg",
      "category": "Furniture & Fixtures",
      "building": "Academic Block A (Classrooms)",
      "campusArea": "4 Kilo (CNCS)",
      "status": "Assigned",
      "hasPhoto": false,
      "createdAt": "2026-12-28T11:20:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 2,
    "totalPages": 1
  }
}
```

- Empty result returns `200 OK` with `"requests": []` and `"pagination": { "page": 1, "limit": 20, "total": 0, "totalPages": 0 }`.
- `page` beyond `totalPages` (when valid integer `>= 1`) returns `200 OK` with `"requests": []` and the true `total` / `totalPages`.

**Error Responses**

- **`400 Bad Request` (`VALIDATION_ERROR`):** Invalid `page` (e.g. `0`, `-1`, `"abc"`) or `limit` (e.g. `0`, `25`, `"abc"`), with `errors.page` / `errors.limit`.
- **`401 Unauthorized` (`UNAUTHORIZED`):** Missing/invalid/expired JWT.
- **`403 Forbidden` (`FORBIDDEN`):** Role is not `student` or `staff` (`"You do not have permission for this action"`).
- **`500 Internal Server Error` (`INTERNAL_SERVER_ERROR`):** Unexpected error.

---

### 7.3 `GET /api/requests/:id` — Get Own Request Details

- **Owner:** Beza (S2-03) | **Frontend:** Dani (S2-06)
- **Auth:** `Bearer` JWT (`student` or `staff`, **owner only** in Sprint 2)
- **Path param `:id`:** MongoDB `ObjectId` string (`request.id`, **not** `REQ-YYYY-NNNNN`).

**Success Response — `200 OK`**

```json
{
  "success": true,
  "request": {
    "id": "676f1a2b3c4d5e6f7a8b9c0d",
    "requestId": "REQ-2026-00012",
    "title": "Leaking pipe under sink",
    "description": "Water is continuously leaking beneath the second-floor washroom sink.",
    "category": "Plumbing & Water",
    "location": {
      "campusArea": "4 Kilo (CNCS)",
      "building": "4 Kilo Male Dormitory - Block A",
      "floor": "2",
      "room": "Dorm 204"
    },
    "photo": {
      "url": "/api/requests/676f1a2b3c4d5e6f7a8b9c0d/photo",
      "mimeType": "image/jpeg",
      "size": 482910,
      "originalName": "leaking-pipe.jpg"
    },
    "status": "Submitted",
    "requester": "675a0b1c2d3e4f5a6b7c8d9e",
    "assignedWorker": null,
    "rejectionReason": null,
    "notes": [],
    "statusHistory": [
      {
        "oldStatus": null,
        "newStatus": "Submitted",
        "changedBy": {
          "id": "675a0b1c2d3e4f5a6b7c8d9e",
          "name": "Abebe Bikila",
          "role": "student"
        },
        "changedAt": "2026-12-29T06:45:00.000Z"
      }
    ],
    "createdAt": "2026-12-29T06:45:00.000Z",
    "updatedAt": "2026-12-29T06:45:00.000Z"
  }
}
```

**Populated Sprint 3 Field Shapes (for UI Rendering in S2-06):**

```json
{
  "assignedWorker": { "id": "675b...", "name": "Kebede Tesfaye" },
  "rejectionReason": "Duplicate report; already addressed under REQ-2026-00009.",
  "notes": [
    {
      "id": "6770...",
      "text": "Shut off valve and replaced the washer.",
      "author": { "id": "675b...", "name": "Kebede Tesfaye" },
      "createdAt": "2026-12-30T09:15:00.000Z"
    }
  ]
}
```

> **Privacy check (`NFR-12.3`):** Never include `email` or `phone` inside `assignedWorker`, `notes[].author`, or `statusHistory[].changedBy`.
> **Edit/Cancel UI gate:** Frontend derives `canEditOrCancel = request.status === 'Submitted'` and always respects backend `409` responses.

**Error Responses**

- **`400 Bad Request` (`INVALID_ID`):** `:id` is not a valid 24-hex ObjectId.
- **`401 Unauthorized` (`UNAUTHORIZED`):** Missing/invalid/expired JWT.
- **`403 Forbidden` (`FORBIDDEN`):** Request belongs to another user or role is not `student`/`staff` (`"You do not have permission for this action"`).
- **`404 Not Found` (`NOT_FOUND`):** No request exists with `:id`.
- **`500 Internal Server Error` (`INTERNAL_SERVER_ERROR`):** Unexpected error.

---

### 7.4 `GET /api/requests/:id/photo` — Fetch Protected Request Photo

- **Owner:** Abel (S2-05) | **Frontend:** Dani (S2-06)
- **Auth:** `Bearer` JWT (`student` or `staff`, **owner only** in Sprint 2; same guard as §7.3)
- **Purpose:** Enforces `NFR-12.4` so photos cannot be fetched without login and request permission.

**Success Response — `200 OK`**

- Raw binary image bytes
- Response headers:
  - `Content-Type`: `image/jpeg` or `image/png` (from `request.photo.mimeType`)
  - `Content-Length`: `request.photo.size`
  - `Content-Disposition`: `inline; filename="<sanitized originalName>"`
  - `X-Content-Type-Options`: `nosniff`
  - `Cache-Control`: `private, no-store`

**Error Responses**

- `400 INVALID_ID`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND` (request missing or `photo === null`), `502 PHOTO_STORAGE_ERROR`, `503 SERVICE_UNAVAILABLE`.

> **Frontend Note (Dani):** Because browser `<img src="...">` tags cannot send `Authorization: Bearer <token>` headers, fetch `/requests/:id/photo` via `apiClient.get(photo.url, { responseType: 'blob' })`, create a temporary URL with `URL.createObjectURL(blob)`, and revoke it on unmount (`URL.revokeObjectURL`).

---

### 7.5 `PATCH /api/requests/:id` — Edit Own Request (`Submitted` Only)

- **Owner:** Aklilebrhan (S2-04) | **Frontend:** Anwar (S2-07)
- **Auth:** `Bearer` JWT (`student` or `staff`, **owner only**)
- **Accepted `Content-Type`:** `application/json` or `multipart/form-data` (required when uploading a new `photo`)
- **Status Guard (`FR14`, `NFR-1.5`, `NFR-1.6`):** Allowed **only** when current `status === "Submitted"`.

**Allowed Editable Fields (Allowlist)**

| Field | Multipart Key | Behavior |
|---|---|---|
| `title` | `title` | Replaces title if provided (`1`–`100` chars) |
| `description` | `description` | Replaces description if provided (`10`–`1000` chars) |
| `category` | `category` | Replaces category if provided (must be in `CATEGORIES`) |
| `location.campusArea` | `location[campusArea]` | Replaces campus area (must match effective `location.building`) |
| `location.building` | `location[building]` | Replaces building (must belong to effective `location.campusArea`) |
| `location.floor` | `location[floor]` | Updates floor; `""` clears it if non-dormitory; required if effective building is a dormitory |
| `location.room` | `location[room]` | Updates room; `""` clears it if non-dormitory; required if effective building is a dormitory |
| `photo` | `photo` (file) | Optional new JPEG/PNG (≤ 5 MB); replaces previous photo |
| `removePhoto` | `removePhoto` | Optional boolean (`true` / `"true"`); removes existing photo and sets `photo: null` |

**Disallowed / Immutable Fields (Rejected with `400 VALIDATION_ERROR`)**

Sending any non-allowlisted or server-managed key (`id`, `_id`, `requestId`, `status`, `requester`, `assignedWorker`, `rejectionReason`, `notes`, `statusHistory`, `createdAt`, `updatedAt`, or nested `photo.url` / `photo.storageKey`) **must** return `400 Bad Request` naming each disallowed field in `errors` (e.g. `"status": "Status cannot be modified via this endpoint"`).

**Key Rules**

1. **Merged-state validation:** Merge existing document fields with supplied patch fields and validate the full resulting request before uploading a photo or saving. Examples:
   - Changing `building` to a dormitory without a `floor` or `room` (existing or supplied) → `400` (`errors["location.floor"]`, `errors["location.room"]`).
   - Changing `campusArea` without supplying a matching `building` → `400` (`errors["location.building"]`).
   - Clearing `floor` or `room` (`""`) on a dormitory → `400`.
2. **Conflict check on photo actions:** Sending a `photo` file AND `removePhoto: true` in the same request → `400 VALIDATION_ERROR`.
3. **Empty update:** Providing no editable fields, no `photo` file, and `removePhoto !== true` → `400 VALIDATION_ERROR` (`message: "Provide at least one field to update"`).
4. **No status-history entry:** Editing keeps `status: "Submitted"`; only `updatedAt` changes (`FR26` logs status transitions only).
5. **Preserve existing values on failure (`FR10`, `NFR-6.1`, `NFR-6.3`):** On any `400`/`409`/`413`/`415`/`502`/`503` response, both the database document and the previous stored photo remain unchanged.

**Request Example — `application/json`**

```json
{
  "title": "Leaking pipe under washroom sink (urgent drip)",
  "location": {
    "room": "Dorm 205"
  }
}
```

**Request Example — `multipart/form-data` (replace photo)**

```http
PATCH /api/requests/676f1a2b3c4d5e6f7a8b9c0d HTTP/1.1
Authorization: Bearer <jwt-token>
Content-Type: multipart/form-data; boundary=----CmsBoundary

photo: <binary PNG, <= 5242880 bytes>
```

**Success Response — `200 OK`**

Returns `{ "success": true, "request": { ... } }` with the full updated detail payload (same shape as `GET /api/requests/:id`, §6.3).

**Error Responses**

- **`400 Bad Request` (`VALIDATION_ERROR` or `INVALID_ID`):** Invalid/merged-invalid field(s), disallowed field(s), empty patch, `photo` + `removePhoto: true`, empty file, or bad `:id`.
- **`401 Unauthorized` (`UNAUTHORIZED`):** Missing/invalid/expired JWT.
- **`403 Forbidden` (`FORBIDDEN`):** Not the owner or not `student`/`staff` (`"You do not have permission for this action"`).
- **`404 Not Found` (`NOT_FOUND`):** Request does not exist.
- **`409 Conflict` (`INVALID_STATUS_TRANSITION`):** Request status is `Assigned`, `In Progress`, `Completed`, `Rejected`, or `Cancelled`:
  ```json
  {
    "success": false,
    "code": "INVALID_STATUS_TRANSITION",
    "message": "Only requests with status Submitted can be edited"
  }
  ```
- **`413 Payload Too Large` (`FILE_TOO_LARGE`):** Replacement photo > 5 MB.
- **`415 Unsupported Media Type` (`UNSUPPORTED_MEDIA_TYPE`):** Invalid replacement photo format / magic bytes or unsupported `Content-Type`.
- **`502` / `503` (`PHOTO_STORAGE_ERROR` / `SERVICE_UNAVAILABLE`):** Storage failure; existing document and photo remain untouched.
- **`500 Internal Server Error` (`INTERNAL_SERVER_ERROR`):** Unexpected error.

---

### 7.6 `POST /api/requests/:id/cancel` — Cancel Own Request (`Submitted` Only)

- **Owner:** Aklilebrhan (S2-04) | **Frontend:** Anwar (S2-07)
- **Auth:** `Bearer` JWT (`student` or `staff`, **owner only**)
- **Request Body:** None required (empty body accepted).
- **Transition (`FR27`, Table 3.6 row 2):** `Submitted` → `Cancelled` only (atomic conditional update).
- **Side Effects:**
  - Sets `status: "Cancelled"`.
  - Appends `{ oldStatus: "Submitted", newStatus: "Cancelled", changedBy: req.user._id, changedAt: new Date() }` to `statusHistory` (`FR26`).
  - Retains the request document and any attached `photo` (`NFR-12.6`).

**Success Response — `200 OK`**

```json
{
  "success": true,
  "request": {
    "id": "676f1a2b3c4d5e6f7a8b9c0d",
    "requestId": "REQ-2026-00012",
    "title": "Leaking pipe under sink",
    "description": "Water is continuously leaking beneath the second-floor washroom sink.",
    "category": "Plumbing & Water",
    "location": {
      "campusArea": "4 Kilo (CNCS)",
      "building": "4 Kilo Male Dormitory - Block A",
      "floor": "2",
      "room": "Dorm 204"
    },
    "photo": {
      "url": "/api/requests/676f1a2b3c4d5e6f7a8b9c0d/photo",
      "mimeType": "image/jpeg",
      "size": 482910,
      "originalName": "leaking-pipe.jpg"
    },
    "status": "Cancelled",
    "requester": "675a0b1c2d3e4f5a6b7c8d9e",
    "assignedWorker": null,
    "rejectionReason": null,
    "notes": [],
    "statusHistory": [
      {
        "oldStatus": null,
        "newStatus": "Submitted",
        "changedBy": {
          "id": "675a0b1c2d3e4f5a6b7c8d9e",
          "name": "Abebe Bikila",
          "role": "student"
        },
        "changedAt": "2026-12-29T06:45:00.000Z"
      },
      {
        "oldStatus": "Submitted",
        "newStatus": "Cancelled",
        "changedBy": {
          "id": "675a0b1c2d3e4f5a6b7c8d9e",
          "name": "Abebe Bikila",
          "role": "student"
        },
        "changedAt": "2026-12-29T07:10:00.000Z"
      }
    ],
    "createdAt": "2026-12-29T06:45:00.000Z",
    "updatedAt": "2026-12-29T07:10:00.000Z"
  }
}
```

**Error Responses**

- **`400 Bad Request` (`INVALID_ID`):** `:id` is not a valid 24-hex ObjectId.
- **`401 Unauthorized` (`UNAUTHORIZED`):** Missing/invalid/expired JWT.
- **`403 Forbidden` (`FORBIDDEN`):** Not the owner or not `student`/`staff` (`"You do not have permission for this action"`).
- **`404 Not Found` (`NOT_FOUND`):** Request does not exist.
- **`409 Conflict` (`INVALID_STATUS_TRANSITION`):**
  - If already `Cancelled`: `"Request is already cancelled"`.
  - If `Assigned`, `In Progress`, `Completed`, or `Rejected`: `"Only requests with status Submitted can be cancelled"`.
- **`500 Internal Server Error` (`INTERNAL_SERVER_ERROR`):** Unexpected error.

---

## 8. Codebase Alignment Gaps (Sprint 1 → Sprint 2)

During inspection of the existing repository, the following gaps were identified between Sprint 1 code and this contract. Owners should address them in their assigned Sprint 2 tasks:

| File | Current Sprint 1 State | Required Sprint 2 Update | Task / Owner |
|---|---|---|---|
| `server/package.json` | No multipart upload library installed | Add `multer` (and any lightweight magic-byte helper, or hand-roll the 8-byte PNG / 3-byte JPEG header check) | S2-05 (Abel) |
| `server/constants.js` | Only exports `CATEGORIES` and flat `BUILDINGS` string array | Add `CAMPUS_AREAS`, `BUILDING_METADATA` (`{ campusArea, name, isDormitory }`), `REQUEST_STATUSES`, `ALLOWED_PHOTO_MIME_TYPES`, `PHOTO_MAX_SIZE_BYTES`, `TITLE_MAX_LENGTH`, `FLOOR_MAX_LENGTH`, `ROOM_MAX_LENGTH` | S2-02 / S2-05 |
| `server/models/MaintenanceRequest.js` | Only `requestId`, `description`, `category`, `location.{building,room}`, unconstrained `status`, `requester` | Add `title`, `location.campusArea`, `location.floor`, `location.room` (`maxlength: 20`), `photo` subdocument (`url`, `storageKey`, `mimeType`, `size`, `originalName`, `uploadedAt`), `status` enum, `assignedWorker`, `rejectionReason`, `notes`, `statusHistory`, and requester/date index | S2-02 (Hamid) |
| `server/controllers/requestController.js` | Only `createRequest` (JSON only; omits `title`, `campusArea`, `floor`, `photo`, `statusHistory`, role check) | Add `title`, `campusArea`, `floor`, dormitory `FR8` check, `room` max length, role check (`student`/`staff`), photo validation/storage rollback, initial `statusHistory`, plus handlers for `mine`, `getById`, `getPhoto`, `update`, `cancel` | S2-03 (Beza), S2-04 (Aklilebrhan), S2-05 (Abel) |
| `server/routes/requestRoutes.js` | Only `POST /` | Register `POST /`, `GET /mine` **before** `GET /:id`, `GET /:id/photo`, `PATCH /:id`, `POST /:id/cancel` | S2-03, S2-04, S2-05 |
| `server/app.js` | Global error handler always returns `500` `{ success: false, message: 'Internal server error' }` | Map `MulterError` (`LIMIT_FILE_SIZE` → `413`, `LIMIT_FILE_COUNT`/`LIMIT_UNEXPECTED_FILE` → `400`), JSON `SyntaxError` → `400`, and typed `AppError` status codes (`415`, `502`, `503`) to the §3.2 envelope with `code` and optional `errors` | S2-05 (Abel) |
| `server/tests/requestApi.test.js` & `server/tests/routesIntegration.test.js` | Assert Sprint 1 payload without `title` / `campusArea` / `floor` / `photo` | Update existing fixtures for `title` + `location.campusArea`, and add Sprint 2 test coverage per §9 | S2-08 (Hamid) |
| `client/src/api/axios.js` | Sets default header `'Content-Type': 'application/json'` | When sending `FormData`, omit/override `Content-Type` (`headers: { 'Content-Type': undefined }`) so the browser sets `multipart/form-data; boundary=...` | S2-06 (Dani) |
| `client/src/api/requestApiCore.js` & `requestApiCore.test.js` | Sends JSON without `campusArea` or `photo` | Build `FormData` with `location[campusArea]`, `location[building]`, optional `location[floor]`, `location[room]`, optional `photo`; add `getMyRequests`, `getRequestById`, `fetchRequestPhoto`, `updateRequest`, `cancelRequest` | S2-06 (Dani), S2-07 (Anwar) |
| `client/src/components/request/RequestForm.jsx` | Photo input marked preview-only; `REQUEST_SERVER_FIELD_ALIASES` lacks `'location.campusArea'` | Enable photo upload submission, add `'location.campusArea': 'campusArea'` alias, keep `NFR-12.4` photo guidance, preserve form values on API errors | S2-06 (Dani), S2-07 (Anwar) |
| `client/src/api/errorUtils.js` | `STATUS_FALLBACK_MESSAGES` lacks `413`, `415`, `502`, `503` | Add user-friendly fallback messages for `413`, `415`, `502`, and `503` | S2-06 (Dani) |
| `client/src/pages/MyRequests.jsx` & `client/src/App.jsx` | `MyRequests.jsx` is a placeholder; no request detail/edit route | Build `MyRequests` list (newest first, pagination), request detail view (with protected photo preview, worker/rejection/notes/statusHistory), and edit/cancel UI with confirmation | S2-06 (Dani), S2-07 (Anwar) |

> **Out of Scope for Sprint 2 (Noted Only):** `server/controllers/authController.js` currently issues 7-day JWTs without `NFR-10.4` idle timeout or `NFR-10.5` login lockout, and `User` lacks `isActive` (`FR6` — Sprint 3). Existing `auth` responses omit `code`; adding `code` to Sprint 2 endpoints does not break `client/src/api/errorUtils.js`.

---

## 9. Test Matrix (S2-08 & S2-09 Traceability)

| Area | Test Case | Expected Result | Traces To |
|---|---|---|---|
| Create (`POST /requests`) | Valid `multipart/form-data` with JPEG or PNG ≤ 5 MB | `201`, `photo` metadata returned (`url`, `mimeType`, `size`, `originalName`; no `storageKey`), `status: "Submitted"`, initial `statusHistory` recorded | FR7, FR9, FR11, FR26 |
| Create (`POST /requests`) | Valid `application/json` or multipart without `photo` | `201`, `photo: null` | FR7, FR9 |
| Create (`POST /requests`) | Dormitory building missing `floor` or `room`, or `building` not in `campusArea` | `400 VALIDATION_ERROR` with exact `errors` keys; nothing saved | FR8, FR10 |
| Create (`POST /requests`) | Photo > 5,242,880 bytes | `413 FILE_TOO_LARGE` with `errors.photo`; nothing saved | FR9, FR10, NFR-10.7 |
| Create (`POST /requests`) | Non-JPEG/PNG file, or SVG/HTML renamed to `.jpg` (bad magic bytes) | `415 UNSUPPORTED_MEDIA_TYPE` with `errors.photo`; nothing saved | FR9, FR10, NFR-10.7 |
| Create (`POST /requests`) | 0-byte photo, or 2 attached photos | `400 VALIDATION_ERROR` with `errors.photo`; nothing saved | FR9, FR10 |
| Create (`POST /requests`) | Storage adapter fails / unavailable | `502 PHOTO_STORAGE_ERROR` or `503 SERVICE_UNAVAILABLE`; no DB document created | NFR-6.3 |
| Create (`POST /requests`) | DB write fails after storage upload succeeds | `deletePhoto(storageKey)` called; error returned (`500`) | NFR-6.3 |
| Create (`POST /requests`) | Missing token / `technician` or `admin` token | `401 UNAUTHORIZED` / `403 FORBIDDEN` | NFR-10.1, NFR-10.2 |
| List (`GET /requests/mine`) | Multiple own requests + another user's request | `200`, only own requests, sorted `{ createdAt: -1, _id: -1 }`, summary fields present | FR12, NFR-1.7 |
| List (`GET /requests/mine`) | No requests yet | `200`, `requests: []`, `total: 0`, `totalPages: 0` | FR12 |
| List (`GET /requests/mine`) | `limit=21`, `limit=0`, `page=0`, `page=abc` | `400 VALIDATION_ERROR` | NFR-5.3 |
| List (`GET /requests/mine`) | Route matching check | `/api/requests/mine` never hits `/:id` handler | S2-03 |
| Detail (`GET /requests/:id`) | Owner fetches request | `200`, full detail payload incl. `photo`, `assignedWorker` (no email/phone), `rejectionReason`, `notes`, `statusHistory` | FR13, NFR-12.3 |
| Detail (`GET /requests/:id`) | Another student/staff, technician, or admin (in Sprint 2) | `403 FORBIDDEN` (`"You do not have permission for this action"`) | NFR-1.7, NFR-6.5 |
| Detail (`GET /requests/:id`) | Malformed `:id` vs nonexistent valid ObjectId | `400 INVALID_ID` vs `404 NOT_FOUND` | NFR-2.5 |
| Photo (`GET /requests/:id/photo`) | Unauthenticated / non-owner / no photo attached | `401` / `403` / `404` | NFR-12.4 |
| Photo (`GET /requests/:id/photo`) | Owner with attached photo | `200`, image bytes, `Content-Type`, `X-Content-Type-Options: nosniff`, `Cache-Control: private, no-store` | NFR-12.4 |
| Edit (`PATCH /requests/:id`) | Owner edits subset of allowed fields while `Submitted` | `200`, updated request returned; no extra `statusHistory` entry | FR14, NFR-1.5 |
| Edit (`PATCH /requests/:id`) | Owner replaces photo, or sends `removePhoto: true` | `200`, DB updated before old `storageKey` deleted | FR14, NFR-6.3 |
| Edit (`PATCH /requests/:id`) | Switch to dormitory without `floor`/`room`; or send `status`/`requestId`/`requester` | `400 VALIDATION_ERROR`; existing DB record & photo preserved | FR8, FR10, FR14 |
| Edit (`PATCH /requests/:id`) | Send `photo` AND `removePhoto: true`, or empty body | `400 VALIDATION_ERROR`; nothing changed | FR10, FR14 |
| Edit (`PATCH /requests/:id`) | Status is `Assigned`, `In Progress`, `Completed`, `Rejected`, or `Cancelled` | `409 INVALID_STATUS_TRANSITION`; nothing changed | FR14, NFR-1.5, NFR-1.6 |
| Edit (`PATCH /requests/:id`) | Non-owner attempts edit | `403 FORBIDDEN`; nothing changed | NFR-1.7, NFR-6.5 |
| Edit (`PATCH /requests/:id`) | Replacement photo invalid (413/415) or storage fails (502/503) | Rejected; previous DB values & previous photo intact | FR10, NFR-6.1, NFR-6.3 |
| Cancel (`POST /requests/:id/cancel`) | Owner cancels `Submitted` request | `200`, `status: "Cancelled"`, `statusHistory` appended (`Submitted` → `Cancelled`), photo retained | FR14, FR26, NFR-12.6 |
| Cancel (`POST /requests/:id/cancel`) | Status already `Cancelled` or past `Submitted` | `409 INVALID_STATUS_TRANSITION`; no duplicate history entry | FR27, NFR-1.5, NFR-1.6 |
| Cancel (`POST /requests/:id/cancel`) | Non-owner attempts cancel | `403 FORBIDDEN`; status unchanged | NFR-1.7, NFR-6.5 |
