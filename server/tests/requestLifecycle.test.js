import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import mongoose from 'mongoose';
import { createApp } from '../app.js';
import {
  BUILDING_METADATA,
  CAMPUS_AREAS,
  CATEGORIES,
  REQUEST_STATUSES,
} from '../constants.js';
import {
  cancelRequestHandler,
  createRequestHandler,
  rejectRequestHandler,
  updateRequestHandler,
  updateRequestStatusHandler,
  validateRejection,
  validateStatusTransition,
  validateUpdateRequest,
  validateWorkerStatusUpdate,
} from '../controllers/requestController.js';
import { createProtectMiddleware } from '../middleware/authMiddleware.js';
import { uploadRequestPhotoMiddleware } from '../middleware/photoUploadMiddleware.js';
import MaintenanceRequest from '../models/MaintenanceRequest.js';
import { createRequestRouter } from '../routes/requestRoutes.js';
import { StorageError } from '../services/photoStorage.js';

const JPEG_BYTES = Buffer.concat([
  Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
  Buffer.from('valid-jpeg-bytes'),
]);

const PNG_BYTES = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from('valid-png-bytes'),
]);

const IDS = {
  student1: '675a0b1c2d3e4f5a6b7c8d01',
  student2: '675a0b1c2d3e4f5a6b7c8d02',
  staff1: '675a0b1c2d3e4f5a6b7c8d03',
  admin1: '675a0b1c2d3e4f5a6b7c8d04',
  inactiveAdmin: '675a0b1c2d3e4f5a6b7c8d05',
  tech1: '675a0b1c2d3e4f5a6b7c8d06',
  tech2: '675a0b1c2d3e4f5a6b7c8d07',
  inactiveTech: '675a0b1c2d3e4f5a6b7c8d08',
  req1: '676f1a2b3c4d5e6f7a8b9c01',
  req2: '676f1a2b3c4d5e6f7a8b9c02',
  missingReq: '676f1a2b3c4d5e6f7a8b9c99',
};

const USERS = {
  [IDS.student1]: {
    _id: IDS.student1,
    fullName: 'Abebe Bikila',
    email: 'abebe@aau.edu.et',
    phone: '0911000001',
    role: 'student',
  },
  [IDS.student2]: {
    _id: IDS.student2,
    fullName: 'Sara Tadesse',
    email: 'sara@aau.edu.et',
    phone: '0911000002',
    role: 'student',
  },
  [IDS.staff1]: {
    _id: IDS.staff1,
    fullName: 'Dawit Bekele',
    email: 'dawit@aau.edu.et',
    phone: '0911000003',
    role: 'staff',
  },
  [IDS.admin1]: {
    _id: IDS.admin1,
    fullName: 'Admin One',
    email: 'admin@aau.edu.et',
    phone: '0911000004',
    role: 'admin',
  },
  [IDS.inactiveAdmin]: {
    _id: IDS.inactiveAdmin,
    fullName: 'Inactive Admin',
    email: 'inactive.admin@aau.edu.et',
    role: 'admin',
    isActive: false,
  },
  [IDS.tech1]: {
    _id: IDS.tech1,
    fullName: 'Kebede Tesfaye',
    email: 'kebede@aau.edu.et',
    phone: '0911000005',
    role: 'technician',
  },
  [IDS.tech2]: {
    _id: IDS.tech2,
    fullName: 'Mekdes Alemu',
    email: 'mekdes@aau.edu.et',
    phone: '0911000006',
    role: 'technician',
  },
  [IDS.inactiveTech]: {
    _id: IDS.inactiveTech,
    fullName: 'Inactive Tech',
    email: 'inactive.tech@aau.edu.et',
    role: 'technician',
    isActive: false,
  },
};

function createBaseRequestDoc(overrides = {}) {
  return {
    _id: IDS.req1,
    requestId: 'REQ-2026-00001',
    title: 'Leaking pipe under sink',
    description: 'Water is continuously leaking beneath the second-floor washroom sink.',
    category: CATEGORIES[0],
    location: {
      campusArea: CAMPUS_AREAS[0],
      building: BUILDING_METADATA[0].name,
      floor: '2',
      room: '204',
    },
    photo: null,
    status: 'Submitted',
    requester: IDS.student1,
    assignedWorker: null,
    rejectionReason: null,
    notes: [],
    statusHistory: [
      {
        oldStatus: null,
        newStatus: 'Submitted',
        changedBy: USERS[IDS.student1],
        changedAt: '2026-12-29T06:45:00.000Z',
      },
    ],
    createdAt: '2026-12-29T06:45:00.000Z',
    updatedAt: '2026-12-29T06:45:00.000Z',
    ...overrides,
  };
}

function createInMemoryRequestModel(initialDocs = []) {
  const store = new Map(
    initialDocs.map((doc) => [String(doc._id), structuredClone(doc)])
  );

  function matchesFilter(doc, filter) {
    return Object.entries(filter).every(([key, expected]) => {
      if (key === '_id') return String(doc._id) === String(expected);
      if (key === 'requester') return String(doc.requester) === String(expected);
      if (key === 'assignedWorker') {
        const docWorker = doc.assignedWorker?._id ?? doc.assignedWorker;
        return docWorker && String(docWorker) === String(expected);
      }
      return doc[key] === expected;
    });
  }

  function hydrateActors(doc) {
    const hydrated = structuredClone(doc);
    if (hydrated.assignedWorker && typeof hydrated.assignedWorker !== 'object') {
      const user = USERS[String(hydrated.assignedWorker)];
      if (user) hydrated.assignedWorker = { ...user };
    }
    hydrated.statusHistory = (hydrated.statusHistory || []).map((entry) => {
      const actorId = entry.changedBy?._id ?? entry.changedBy;
      const actor = USERS[String(actorId)];
      return {
        ...entry,
        changedBy: actor ? { ...actor } : entry.changedBy,
      };
    });
    return hydrated;
  }

  return {
    store,
    async create(payload) {
      const id = String(payload._id ?? new mongoose.Types.ObjectId());
      const doc = {
        ...structuredClone(payload),
        _id: id,
        status: payload.status ?? 'Submitted',
        assignedWorker: payload.assignedWorker ?? null,
        rejectionReason: payload.rejectionReason ?? null,
        notes: payload.notes ?? [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      store.set(id, doc);
      return hydrateActors(doc);
    },
    async findById(id) {
      const doc = store.get(String(id));
      return doc ? hydrateActors(doc) : null;
    },
    async findOneAndUpdate(filter, update) {
      const doc = store.get(String(filter._id));
      if (!doc || !matchesFilter(doc, filter)) {
        return null;
      }

      if (update.$set) {
        for (const [k, v] of Object.entries(update.$set)) {
          doc[k] = structuredClone(v);
        }
      }
      if (update.$push?.statusHistory) {
        doc.statusHistory = [
          ...(doc.statusHistory || []),
          structuredClone(update.$push.statusHistory),
        ];
      }
      doc.updatedAt = new Date().toISOString();
      store.set(String(doc._id), doc);
      return hydrateActors(doc);
    },
  };
}

async function withLifecycleServer({
  initialDocs = [],
  uploadPhoto,
  deletePhoto,
  modelHook,
  now = () => new Date('2026-12-31T20:00:00.000Z'),
} = {}, run) {
  const model = createInMemoryRequestModel(initialDocs);
  if (modelHook) {
    modelHook(model);
  }

  let seq = 0;
  const uploadCalls = [];
  const deleteCalls = [];

  const defaultUpload = async (file, { requestId }) => {
    uploadCalls.push({ requestId, size: file.size, mime: file.detectedMimeType });
    return {
      url: `/api/requests/${requestId}/photo`,
      storageKey: `key-${uploadCalls.length}.jpg`,
      mimeType: file.detectedMimeType,
      size: file.size,
      originalName: file.sanitizedOriginalName,
    };
  };

  const defaultDelete = async (storageKey) => {
    deleteCalls.push(storageKey);
  };

  const protect = createProtectMiddleware({
    getSecret: () => 'lifecycle-test-secret',
    verifyToken: (token) => {
      if (!USERS[token]) {
        throw new Error('invalid token');
      }
      return { id: token };
    },
    findUserById: async (id) => USERS[id] ?? null,
  });

  const requestRouter = createRequestRouter({
    protectMiddleware: protect,
    uploadPhotoMiddleware: uploadRequestPhotoMiddleware,
    createHandler: createRequestHandler({
      MaintenanceRequestModel: model,
      generateId: async () => `REQ-2026-${String(++seq).padStart(5, '0')}`,
      uploadPhoto: uploadPhoto ?? defaultUpload,
      deletePhoto: deletePhoto ?? defaultDelete,
      now,
    }),
    updateHandler: updateRequestHandler({
      MaintenanceRequestModel: model,
      uploadPhoto: uploadPhoto ?? defaultUpload,
      deletePhoto: deletePhoto ?? defaultDelete,
    }),
    cancelHandler: cancelRequestHandler({
      MaintenanceRequestModel: model,
      now,
    }),
    rejectHandler: rejectRequestHandler({
      MaintenanceRequestModel: model,
      now,
    }),
    updateStatusHandler: updateRequestStatusHandler({
      MaintenanceRequestModel: model,
      now,
    }),
  });

  const app = createApp({ requestRouter });
  const server = await new Promise((resolve) => {
    const srv = app.listen(0, '127.0.0.1', () => resolve(srv));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    await run({ baseUrl, model, uploadCalls, deleteCalls });
  } finally {
    await new Promise((done) => server.close(done));
  }
}

// --- Pure validator unit tests ---

test('validateUpdateRequest merges partial fields, detects empty updates, and blocks disallowed fields', () => {
  const existing = createBaseRequestDoc();

  const partial = validateUpdateRequest(
    { title: '  Updated sink leak  ', location: { room: '  205  ' } },
    existing
  );
  assert.deepEqual(partial.errors, {});
  assert.equal(partial.emptyUpdate, false);
  assert.deepEqual(partial.data, {
    title: 'Updated sink leak',
    description: existing.description,
    category: existing.category,
    location: {
      campusArea: CAMPUS_AREAS[0],
      building: BUILDING_METADATA[0].name,
      floor: '2',
      room: '205',
    },
  });

  const clearedOptional = validateUpdateRequest(
    { location: { floor: '', room: null } },
    existing
  );
  assert.deepEqual(clearedOptional.errors, {});
  assert.deepEqual(clearedOptional.data.location, {
    campusArea: CAMPUS_AREAS[0],
    building: BUILDING_METADATA[0].name,
  });

  const switchToDormWithoutFields = validateUpdateRequest(
    { location: { building: '4 Kilo Male Dormitory - Block A', floor: '', room: '' } },
    existing
  );
  assert.equal(
    switchToDormWithoutFields.errors['location.floor'],
    'Floor is required for dormitories'
  );
  assert.equal(
    switchToDormWithoutFields.errors['location.room'],
    'Room or dorm number is required for dormitories'
  );

  const disallowed = validateUpdateRequest(
    {
      title: 'Valid title',
      status: 'Completed',
      requester: IDS.student2,
      rejectionReason: 'Nope',
      photo: { url: '/x', storageKey: 'leak.jpg' },
    },
    existing
  );
  assert.ok(disallowed.errors.status);
  assert.ok(disallowed.errors.requester);
  assert.ok(disallowed.errors.rejectionReason);
  assert.ok(disallowed.errors['photo.url']);
  assert.ok(disallowed.errors['photo.storageKey']);

  const empty = validateUpdateRequest({}, existing);
  assert.equal(empty.emptyUpdate, true);
  assert.deepEqual(empty.errors, {});

  const conflictPhoto = validateUpdateRequest(
    { removePhoto: 'true' },
    existing,
    { hasFile: true }
  );
  assert.equal(
    conflictPhoto.errors.photo,
    'Cannot upload and remove a photo in the same request'
  );
});

test('validateRejection enforces 10-500 char trimmed reason and accepts rejectionReason or reason', () => {
  assert.equal(validateRejection({}).errors.rejectionReason, 'Rejection reason is required');
  assert.equal(
    validateRejection({ rejectionReason: '          ' }).errors.rejectionReason,
    'Rejection reason is required'
  );
  assert.equal(
    validateRejection({ reason: 'Too short' }).errors.rejectionReason,
    'Rejection reason must be at least 10 characters'
  );
  assert.equal(
    validateRejection({ rejectionReason: 'x'.repeat(501) }).errors.rejectionReason,
    'Rejection reason must be 500 characters or fewer'
  );
  assert.ok(
    validateRejection({ rejectionReason: 'Reason one text', reason: 'Reason two text' })
      .errors.rejectionReason
  );

  const valid = validateRejection({ reason: '  Duplicate of REQ-2026-00001  ' });
  assert.deepEqual(valid.errors, {});
  assert.equal(valid.data.rejectionReason, 'Duplicate of REQ-2026-00001');
});

test('validateWorkerStatusUpdate and validateStatusTransition enforce SRS Table 3.6 transitions', () => {
  assert.equal(validateWorkerStatusUpdate({}).errors.status, 'Status is required');
  assert.equal(
    validateWorkerStatusUpdate({ status: 'Unknown' }).errors.status,
    'Status must be one of the supported values'
  );
  assert.deepEqual(validateWorkerStatusUpdate({ status: 'In Progress' }), {
    errors: {},
    data: { status: 'In Progress' },
  });

  // Allowed transitions
  assert.equal(validateStatusTransition('Submitted', 'Cancelled', 'student').allowed, true);
  assert.equal(validateStatusTransition('Submitted', 'Rejected', 'admin').allowed, true);
  assert.equal(validateStatusTransition('Assigned', 'In Progress', 'technician').allowed, true);
  assert.equal(validateStatusTransition('In Progress', 'Completed', 'technician').allowed, true);

  // Disallowed transitions
  assert.equal(validateStatusTransition('Assigned', 'Completed', 'technician').allowed, false);
  assert.equal(validateStatusTransition('In Progress', 'Assigned', 'technician').allowed, false);
  assert.equal(validateStatusTransition('Assigned', 'Assigned', 'technician').allowed, false);
  assert.equal(validateStatusTransition('Completed', 'In Progress', 'technician').allowed, false);
  assert.equal(validateStatusTransition('Rejected', 'In Progress', 'technician').allowed, false);
  assert.equal(validateStatusTransition('Cancelled', 'Assigned', 'admin').allowed, false);
  assert.equal(validateStatusTransition('Submitted', 'In Progress', 'technician').allowed, false);
  for (const terminal of ['Completed', 'Rejected', 'Cancelled']) {
    for (const target of REQUEST_STATUSES) {
      assert.equal(validateStatusTransition(terminal, target, 'admin').allowed, false);
    }
  }
});

// --- Edit API (PATCH /api/requests/:id) HTTP integration tests ---

test('PATCH /api/requests/:id edits allowed fields while Submitted without adding statusHistory', async () => {
  const initial = createBaseRequestDoc({
    photo: {
      url: `/api/requests/${IDS.req1}/photo`,
      storageKey: 'old-key.jpg',
      mimeType: 'image/jpeg',
      size: 100,
      originalName: 'old.jpg',
    },
  });

  await withLifecycleServer({ initialDocs: [initial] }, async ({ baseUrl, deleteCalls }) => {
    const res = await fetch(`${baseUrl}/api/requests/${IDS.req1}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${IDS.student1}`,
      },
      body: JSON.stringify({
        title: 'Updated pipe leak',
        location: { room: 'Dorm 209' },
      }),
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.request.title, 'Updated pipe leak');
    assert.equal(body.request.location.room, 'Dorm 209');
    assert.equal(body.request.photo.originalName, 'old.jpg');
    assert.equal('storageKey' in body.request.photo, false);
    assert.equal(body.request.statusHistory.length, 1);
    assert.deepEqual(deleteCalls, []);
  });
});

test('PATCH /api/requests/:id replaces and removes photos atomically and cleans up on failure', async () => {
  const existingPhoto = {
    url: `/api/requests/${IDS.req1}/photo`,
    storageKey: 'existing-photo.jpg',
    mimeType: 'image/jpeg',
    size: 120,
    originalName: 'existing.jpg',
  };

  // 1. Replace photo -> uploads new first, then deletes old
  await withLifecycleServer(
    { initialDocs: [createBaseRequestDoc({ photo: existingPhoto })] },
    async ({ baseUrl, uploadCalls, deleteCalls }) => {
      const form = new FormData();
      form.append('title', 'Updated with PNG');
      form.append('photo', new Blob([PNG_BYTES], { type: 'image/png' }), 'new.png');

      const res = await fetch(`${baseUrl}/api/requests/${IDS.req1}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${IDS.student1}` },
        body: form,
      });

      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(uploadCalls.length, 1);
      assert.deepEqual(deleteCalls, ['existing-photo.jpg']);
      assert.equal(body.request.photo.mimeType, 'image/png');
      assert.equal(body.request.photo.originalName, 'new.png');
      assert.equal('storageKey' in body.request.photo, false);

      // 2. Remove photo -> sets photo: null and deletes current storageKey
      const removeForm = new FormData();
      removeForm.append('removePhoto', 'true');
      const removeRes = await fetch(`${baseUrl}/api/requests/${IDS.req1}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${IDS.student1}` },
        body: removeForm,
      });

      assert.equal(removeRes.status, 200);
      const removeBody = await removeRes.json();
      assert.equal(removeBody.request.photo, null);
      assert.deepEqual(deleteCalls, ['existing-photo.jpg', 'key-1.jpg']);
    }
  );

  // 3. Storage upload fails -> 502 and existing photo + title preserved
  await withLifecycleServer(
    {
      initialDocs: [createBaseRequestDoc({ photo: existingPhoto })],
      uploadPhoto: async () => {
        throw new StorageError({ statusCode: 502, code: 'PHOTO_STORAGE_ERROR' });
      },
    },
    async ({ baseUrl, model, deleteCalls }) => {
      const form = new FormData();
      form.append('title', 'Should not persist');
      form.append('photo', new Blob([PNG_BYTES], { type: 'image/png' }), 'new.png');

      const res = await fetch(`${baseUrl}/api/requests/${IDS.req1}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${IDS.student1}` },
        body: form,
      });

      assert.equal(res.status, 502);
      assert.deepEqual(deleteCalls, []);
      const stored = model.store.get(IDS.req1);
      assert.equal(stored.title, 'Leaking pipe under sink');
      assert.equal(stored.photo.storageKey, 'existing-photo.jpg');
    }
  );

  // 4. Concurrent status change during photo upload -> 409 and deletes NEW photo, keeps OLD
  await withLifecycleServer(
    {
      initialDocs: [createBaseRequestDoc({ photo: existingPhoto })],
      modelHook: (model) => {
        const origUpdate = model.findOneAndUpdate.bind(model);
        model.findOneAndUpdate = async (filter, update) => {
          // Simulate admin assigning request right after validation/upload
          model.store.get(IDS.req1).status = 'Assigned';
          return origUpdate(filter, update);
        };
      },
    },
    async ({ baseUrl, model, deleteCalls }) => {
      const form = new FormData();
      form.append('title', 'Race condition edit');
      form.append('photo', new Blob([JPEG_BYTES], { type: 'image/jpeg' }), 'race.jpg');

      const res = await fetch(`${baseUrl}/api/requests/${IDS.req1}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${IDS.student1}` },
        body: form,
      });

      assert.equal(res.status, 409);
      const body = await res.json();
      assert.equal(body.code, 'INVALID_STATUS_TRANSITION');
      assert.deepEqual(deleteCalls, ['key-1.jpg']);
      assert.equal(model.store.get(IDS.req1).photo.storageKey, 'existing-photo.jpg');
    }
  );
});

test('PATCH /api/requests/:id enforces auth, ownership, ID format, Content-Type, and Submitted-only checks', async () => {
  const docs = [
    createBaseRequestDoc({ _id: IDS.req1, status: 'Submitted', requester: IDS.student1 }),
    createBaseRequestDoc({ _id: IDS.req2, status: 'Assigned', requester: IDS.student1 }),
  ];

  await withLifecycleServer({ initialDocs: docs }, async ({ baseUrl, uploadCalls }) => {
    // Unauthenticated -> 401
    const unauth = await fetch(`${baseUrl}/api/requests/${IDS.req1}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'No auth' }),
    });
    assert.equal(unauth.status, 401);

    // Role forbidden (admin / technician) -> 403
    const adminEdit = await fetch(`${baseUrl}/api/requests/${IDS.req1}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${IDS.admin1}`,
      },
      body: JSON.stringify({ title: 'Admin edit' }),
    });
    assert.equal(adminEdit.status, 403);

    // Non-owner requester -> 403
    const nonOwner = await fetch(`${baseUrl}/api/requests/${IDS.req1}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${IDS.student2}`,
      },
      body: JSON.stringify({ title: 'Someone else editing' }),
    });
    assert.equal(nonOwner.status, 403);

    // Invalid ID -> 400 INVALID_ID
    const badId = await fetch(`${baseUrl}/api/requests/REQ-2026-00001`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${IDS.student1}`,
      },
      body: JSON.stringify({ title: 'Bad id' }),
    });
    assert.equal(badId.status, 400);
    assert.equal((await badId.json()).code, 'INVALID_ID');

    // Not found -> 404
    const notFound = await fetch(`${baseUrl}/api/requests/${IDS.missingReq}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${IDS.student1}`,
      },
      body: JSON.stringify({ title: 'Missing' }),
    });
    assert.equal(notFound.status, 404);

    // Non-Submitted status -> 409 (and must NOT upload photo)
    const nonSubmittedForm = new FormData();
    nonSubmittedForm.append('title', 'Too late');
    nonSubmittedForm.append(
      'photo',
      new Blob([JPEG_BYTES], { type: 'image/jpeg' }),
      'late.jpg'
    );
    const notSubmitted = await fetch(`${baseUrl}/api/requests/${IDS.req2}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${IDS.student1}` },
      body: nonSubmittedForm,
    });
    assert.equal(notSubmitted.status, 409);
    assert.equal((await notSubmitted.json()).code, 'INVALID_STATUS_TRANSITION');
    assert.equal(uploadCalls.length, 0);

    // Unsupported Content-Type -> 415
    const badContentType = await fetch(`${baseUrl}/api/requests/${IDS.req1}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'text/plain',
        Authorization: `Bearer ${IDS.student1}`,
      },
      body: 'title=plain',
    });
    assert.equal(badContentType.status, 415);

    // Empty body -> 400
    const emptyPatch = await fetch(`${baseUrl}/api/requests/${IDS.req1}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${IDS.student1}`,
      },
      body: JSON.stringify({}),
    });
    assert.equal(emptyPatch.status, 400);
  });
});

// --- Cancel API (POST /api/requests/:id/cancel) HTTP integration tests ---

test('POST /api/requests/:id/cancel transitions Submitted -> Cancelled, records history, and retains photo', async () => {
  const existingPhoto = {
    url: `/api/requests/${IDS.req1}/photo`,
    storageKey: 'retained-photo.jpg',
    mimeType: 'image/jpeg',
    size: 120,
    originalName: 'retained.jpg',
  };

  await withLifecycleServer(
    {
      initialDocs: [
        createBaseRequestDoc({ _id: IDS.req1, photo: existingPhoto }),
        createBaseRequestDoc({
          _id: IDS.req2,
          status: 'Assigned',
          assignedWorker: IDS.tech1,
        }),
      ],
    },
    async ({ baseUrl, deleteCalls }) => {
      // Non-owner cannot cancel
      const nonOwnerRes = await fetch(`${baseUrl}/api/requests/${IDS.req1}/cancel`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${IDS.student2}` },
      });
      assert.equal(nonOwnerRes.status, 403);

      // Admin cannot cancel via requester endpoint
      const adminRes = await fetch(`${baseUrl}/api/requests/${IDS.req1}/cancel`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${IDS.admin1}` },
      });
      assert.equal(adminRes.status, 403);

      // Non-Submitted request cannot be cancelled -> 409
      const assignedRes = await fetch(`${baseUrl}/api/requests/${IDS.req2}/cancel`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${IDS.student1}` },
      });
      assert.equal(assignedRes.status, 409);

      // Owner cancels Submitted request -> 200
      const okRes = await fetch(`${baseUrl}/api/requests/${IDS.req1}/cancel`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${IDS.student1}` },
      });
      assert.equal(okRes.status, 200);
      const body = await okRes.json();
      assert.equal(body.success, true);
      assert.equal(body.request.status, 'Cancelled');
      assert.equal(body.request.photo.originalName, 'retained.jpg');
      assert.deepEqual(deleteCalls, []);

      assert.equal(body.request.statusHistory.length, 2);
      const lastEntry = body.request.statusHistory[1];
      assert.equal(lastEntry.oldStatus, 'Submitted');
      assert.equal(lastEntry.newStatus, 'Cancelled');
      assert.deepEqual(lastEntry.changedBy, {
        id: IDS.student1,
        name: 'Abebe Bikila',
        role: 'student',
      });
      assert.equal(lastEntry.changedAt, '2026-12-31T20:00:00.000Z');

      // Cancelling an already Cancelled request -> 409 without duplicate history
      const secondRes = await fetch(`${baseUrl}/api/requests/${IDS.req1}/cancel`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${IDS.student1}` },
      });
      assert.equal(secondRes.status, 409);
      const secondBody = await secondRes.json();
      assert.equal(secondBody.message, 'Request is already cancelled');
    }
  );
});

// --- Administrator Rejection (POST /api/requests/:id/reject) HTTP integration tests ---

test('POST /api/requests/:id/reject validates reason, rejects non-admin and invalid statuses, and records history', async () => {
  await withLifecycleServer(
    {
      initialDocs: [
        createBaseRequestDoc({ _id: IDS.req1, status: 'Submitted' }),
        createBaseRequestDoc({
          _id: IDS.req2,
          status: 'In Progress',
          assignedWorker: IDS.tech1,
        }),
      ],
    },
    async ({ baseUrl }) => {
      // Unauthenticated -> 401
      const unauth = await fetch(`${baseUrl}/api/requests/${IDS.req1}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rejectionReason: 'Duplicate report already logged' }),
      });
      assert.equal(unauth.status, 401);

      // Non-admin (student / technician) -> 403
      for (const actor of [IDS.student1, IDS.tech1, IDS.inactiveAdmin]) {
        const forbidden = await fetch(`${baseUrl}/api/requests/${IDS.req1}/reject`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${actor}`,
          },
          body: JSON.stringify({ rejectionReason: 'Duplicate report already logged' }),
        });
        assert.equal(forbidden.status, 403);
      }

      // Invalid reason (< 10 chars or blank) -> 400
      const shortReason = await fetch(`${baseUrl}/api/requests/${IDS.req1}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${IDS.admin1}`,
        },
        body: JSON.stringify({ rejectionReason: 'Too short' }),
      });
      assert.equal(shortReason.status, 400);
      const shortBody = await shortReason.json();
      assert.equal(shortBody.code, 'VALIDATION_ERROR');
      assert.ok(shortBody.errors.rejectionReason);

      // Non-Submitted status -> 409
      const inProgressReject = await fetch(`${baseUrl}/api/requests/${IDS.req2}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${IDS.admin1}`,
        },
        body: JSON.stringify({ rejectionReason: 'Duplicate report already logged' }),
      });
      assert.equal(inProgressReject.status, 409);

      // Valid admin rejection -> 200, sets rejectionReason, records history
      const okRes = await fetch(`${baseUrl}/api/requests/${IDS.req1}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${IDS.admin1}`,
        },
        body: JSON.stringify({
          rejectionReason: '  Duplicate report; already addressed under REQ-2026-00009.  ',
        }),
      });
      assert.equal(okRes.status, 200);
      const okBody = await okRes.json();
      assert.equal(okBody.success, true);
      assert.equal(okBody.request.status, 'Rejected');
      assert.equal(
        okBody.request.rejectionReason,
        'Duplicate report; already addressed under REQ-2026-00009.'
      );
      assert.equal(okBody.request.statusHistory.length, 2);
      assert.deepEqual(okBody.request.statusHistory[1], {
        oldStatus: 'Submitted',
        newStatus: 'Rejected',
        changedBy: { id: IDS.admin1, name: 'Admin One', role: 'admin' },
        changedAt: '2026-12-31T20:00:00.000Z',
      });

      // Re-rejecting already Rejected request -> 409
      const againRes = await fetch(`${baseUrl}/api/requests/${IDS.req1}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${IDS.admin1}`,
        },
        body: JSON.stringify({ rejectionReason: 'Another valid reason text' }),
      });
      assert.equal(againRes.status, 409);
      assert.equal((await againRes.json()).message, 'Request is already rejected');
    }
  );
});

// --- Worker Status Lifecycle (PATCH /api/requests/:id/status) HTTP integration tests ---

test('PATCH /api/requests/:id/status enforces assigned worker lifecycle, rejects invalid transitions, and logs history', async () => {
  await withLifecycleServer(
    {
      initialDocs: [
        createBaseRequestDoc({
          _id: IDS.req1,
          status: 'Assigned',
          assignedWorker: IDS.tech1,
          statusHistory: [
            {
              oldStatus: null,
              newStatus: 'Submitted',
              changedBy: USERS[IDS.student1],
              changedAt: '2026-12-29T06:45:00.000Z',
            },
            {
              oldStatus: 'Submitted',
              newStatus: 'Assigned',
              changedBy: USERS[IDS.admin1],
              changedAt: '2026-12-29T07:00:00.000Z',
            },
          ],
        }),
        createBaseRequestDoc({
          _id: IDS.req2,
          status: 'Submitted',
          assignedWorker: null,
        }),
      ],
    },
    async ({ baseUrl }) => {
      // Unauthenticated -> 401
      const unauth = await fetch(`${baseUrl}/api/requests/${IDS.req1}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'In Progress' }),
      });
      assert.equal(unauth.status, 401);

      // Non-technician, deactivated technician, or different technician -> 403
      for (const actor of [IDS.student1, IDS.admin1, IDS.tech2, IDS.inactiveTech]) {
        const forbidden = await fetch(`${baseUrl}/api/requests/${IDS.req1}/status`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${actor}`,
          },
          body: JSON.stringify({ status: 'In Progress' }),
        });
        assert.equal(forbidden.status, 403);
      }

      // Unassigned request -> 403
      const unassigned = await fetch(`${baseUrl}/api/requests/${IDS.req2}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${IDS.tech1}`,
        },
        body: JSON.stringify({ status: 'In Progress' }),
      });
      assert.equal(unassigned.status, 403);

      // Assigned -> Completed directly (skipping In Progress) -> 409
      const skipStep = await fetch(`${baseUrl}/api/requests/${IDS.req1}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${IDS.tech1}`,
        },
        body: JSON.stringify({ status: 'Completed' }),
      });
      assert.equal(skipStep.status, 409);
      assert.equal((await skipStep.json()).code, 'INVALID_STATUS_TRANSITION');

      // Invalid status value -> 400
      const invalidValue = await fetch(`${baseUrl}/api/requests/${IDS.req1}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${IDS.tech1}`,
        },
        body: JSON.stringify({ status: 'Finished' }),
      });
      assert.equal(invalidValue.status, 400);

      // Valid Assigned -> In Progress -> 200
      const startRes = await fetch(`${baseUrl}/api/requests/${IDS.req1}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${IDS.tech1}`,
        },
        body: JSON.stringify({ status: 'In Progress' }),
      });
      assert.equal(startRes.status, 200);
      const startBody = await startRes.json();
      assert.equal(startBody.request.status, 'In Progress');
      assert.equal(startBody.request.statusHistory.length, 3);
      assert.deepEqual(startBody.request.statusHistory[2], {
        oldStatus: 'Assigned',
        newStatus: 'In Progress',
        changedBy: { id: IDS.tech1, name: 'Kebede Tesfaye', role: 'technician' },
        changedAt: '2026-12-31T20:00:00.000Z',
      });
      // Privacy NFR-12.3: never expose worker email or phone
      assert.equal('email' in startBody.request.assignedWorker, false);
      assert.equal('phone' in startBody.request.assignedWorker, false);

      // Invalid backward transition In Progress -> Assigned -> 409
      const backward = await fetch(`${baseUrl}/api/requests/${IDS.req1}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${IDS.tech1}`,
        },
        body: JSON.stringify({ status: 'Assigned' }),
      });
      assert.equal(backward.status, 409);

      // Valid In Progress -> Completed -> 200
      const completeRes = await fetch(`${baseUrl}/api/requests/${IDS.req1}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${IDS.tech1}`,
        },
        body: JSON.stringify({ status: 'Completed' }),
      });
      assert.equal(completeRes.status, 200);
      const completeBody = await completeRes.json();
      assert.equal(completeBody.request.status, 'Completed');
      assert.equal(completeBody.request.statusHistory.length, 4);
      assert.deepEqual(completeBody.request.statusHistory[3], {
        oldStatus: 'In Progress',
        newStatus: 'Completed',
        changedBy: { id: IDS.tech1, name: 'Kebede Tesfaye', role: 'technician' },
        changedAt: '2026-12-31T20:00:00.000Z',
      });

      // Terminal Completed -> In Progress -> 409
      const afterComplete = await fetch(`${baseUrl}/api/requests/${IDS.req1}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${IDS.tech1}`,
        },
        body: JSON.stringify({ status: 'In Progress' }),
      });
      assert.equal(afterComplete.status, 409);
      assert.equal((await afterComplete.json()).message, 'Cannot change status of a Completed request');
    }
  );
});

test('Controller handlers support Mongoose ObjectIds and concurrent race detection', async () => {
  const requesterOid = new mongoose.Types.ObjectId();
  const workerOid = new mongoose.Types.ObjectId();
  const reqOid = new mongoose.Types.ObjectId();

  // Verify real Mongoose document validates the history & rejection structures written by handlers
  const doc = new MaintenanceRequest({
    _id: reqOid,
    requestId: 'REQ-2026-00999',
    title: 'Broken laboratory lock',
    description: 'Door lock on lab room 101 does not latch properly.',
    category: CATEGORIES[3],
    location: {
      campusArea: CAMPUS_AREAS[0],
      building: BUILDING_METADATA[0].name,
    },
    status: 'Rejected',
    rejectionReason: 'Duplicate report already resolved earlier today.',
    requester: requesterOid,
    assignedWorker: workerOid,
    statusHistory: [
      { oldStatus: null, newStatus: 'Submitted', changedBy: requesterOid },
      { oldStatus: 'Submitted', newStatus: 'Rejected', changedBy: workerOid },
    ],
  });
  await doc.validate();

  // Direct handler test with real ObjectId instances (guards against ObjectId.id buffer trap)
  let savedUpdate = null;
  const fakeModel = {
    async findById() {
      return {
        _id: reqOid,
        requestId: 'REQ-2026-00999',
        title: 'Broken laboratory lock',
        description: 'Door lock on lab room 101 does not latch properly.',
        category: CATEGORIES[3],
        location: {
          campusArea: CAMPUS_AREAS[0],
          building: BUILDING_METADATA[0].name,
        },
        status: 'Assigned',
        requester: requesterOid,
        assignedWorker: workerOid,
        statusHistory: [],
      };
    },
    async findOneAndUpdate(filter, update) {
      savedUpdate = { filter, update };
      return {
        _id: reqOid,
        requestId: 'REQ-2026-00999',
        title: 'Broken laboratory lock',
        description: 'Door lock on lab room 101 does not latch properly.',
        category: CATEGORIES[3],
        location: {
          campusArea: CAMPUS_AREAS[0],
          building: BUILDING_METADATA[0].name,
        },
        status: 'In Progress',
        requester: requesterOid,
        assignedWorker: workerOid,
        statusHistory: [update.$push.statusHistory],
      };
    },
  };

  const handler = updateRequestStatusHandler({
    MaintenanceRequestModel: fakeModel,
    now: () => new Date('2026-12-31T21:00:00.000Z'),
  });
  const res = {
    statusCode: 200,
    body: null,
    status(c) {
      this.statusCode = c;
      return this;
    },
    json(b) {
      this.body = b;
      return this;
    },
  };

  await handler(
    {
      user: { _id: workerOid, role: 'technician' },
      params: { id: String(reqOid) },
      body: { status: 'In Progress' },
    },
    res,
    (err) => {
      throw err;
    }
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.request.requester, String(requesterOid));
  assert.equal(res.body.request.assignedWorker.id, String(workerOid));
  assert.equal(
    res.body.request.statusHistory[0].changedBy.id,
    String(workerOid)
  );
  assert.equal(savedUpdate.filter.status, 'Assigned');
});
