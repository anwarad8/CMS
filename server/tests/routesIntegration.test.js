import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import multer from 'multer';
import { createApp } from '../app.js';
import { CAMPUS_AREAS, CATEGORIES, BUILDINGS } from '../constants.js';
import { createProtectMiddleware } from '../middleware/authMiddleware.js';
import { uploadRequestPhotoMiddleware } from '../middleware/photoUploadMiddleware.js';
import { StorageError } from '../services/photoStorage.js';
import { createRequestHandler } from '../controllers/requestController.js';
import { createAuthHandlers } from '../controllers/authController.js';

const JPEG_BYTES = Buffer.concat([
  Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
  Buffer.from('jpeg-payload'),
]);

async function startTestServer(app) {
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({
        baseUrl: `http://127.0.0.1:${port}`,
        close: () => new Promise((done) => server.close(done)),
      });
    });
  });
}

test('HTTP routes: health check, protected request creation, and 401/400 handling', async () => {
  const protect = createProtectMiddleware({
    getSecret: () => 'test-secret',
    verifyToken: (token) => {
      if (token !== 'valid-jwt') throw new Error('bad token');
      return { id: 'user-101' };
    },
    findUserById: async (id) => ({ _id: id, fullName: 'Test User', email: 't@aau.edu.et', role: 'student' }),
  });

  const createRequest = createRequestHandler({
    generateId: async () => 'REQ-2026-00042',
    MaintenanceRequestModel: {
      async create(payload) {
        return {
          _id: 'req-doc-1',
          ...payload,
          status: 'Submitted',
          createdAt: '2026-12-20T00:00:00.000Z',
        };
      },
    },
  });

  const authHandlers = createAuthHandlers({
    UserModel: {
      async findOne() {
        return null;
      },
    },
  });

  const authRouter = express.Router();
  authRouter.post('/login', authHandlers.login);
  authRouter.get('/me', protect, authHandlers.getCurrentUser);

  const requestRouter = express.Router();
  requestRouter.post('/', protect, createRequest);

  const app = createApp({ authRouter, requestRouter });
  const srv = await startTestServer(app);

  try {
    // 1. Health check
    const healthRes = await fetch(`${srv.baseUrl}/`);
    assert.equal(healthRes.status, 200);
    assert.equal(await healthRes.text(), 'CMS API is running');

    // 2. Unauthenticated POST /api/requests returns 401
    const unauthRes = await fetch(`${srv.baseUrl}/api/requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(unauthRes.status, 401);

    // 3. Invalid payload with valid token returns 400
    const badReqRes = await fetch(`${srv.baseUrl}/api/requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-jwt',
      },
      body: JSON.stringify({ description: 'short', category: 'Bad', location: {} }),
    });
    assert.equal(badReqRes.status, 400);
    const badBody = await badReqRes.json();
    assert.equal(badBody.success, false);
    assert.ok(badBody.errors.description);
    assert.ok(badBody.errors.category);
    assert.ok(badBody.errors['location.building']);

    // 4. Valid payload with valid token returns 201 and generated requestId
    const okRes = await fetch(`${srv.baseUrl}/api/requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-jwt',
      },
      body: JSON.stringify({
        title: 'Leaking pipe by entrance',
        description: 'Water pipe leaking near the entrance',
        category: CATEGORIES[0],
        location: { campusArea: CAMPUS_AREAS[0], building: BUILDINGS[0], room: '102' },
      }),
    });
    assert.equal(okRes.status, 201);
    const okBody = await okRes.json();
    assert.equal(okBody.success, true);
    assert.equal(okBody.request.requestId, 'REQ-2026-00042');
    assert.equal(okBody.request.requester, 'user-101');

    // 5. GET /api/auth/me with valid token returns 200
    const meRes = await fetch(`${srv.baseUrl}/api/auth/me`, {
      headers: { Authorization: 'Bearer valid-jwt' },
    });
    assert.equal(meRes.status, 200);
    const meBody = await meRes.json();
    assert.equal(meBody.user.id, 'user-101');
  } finally {
    await srv.close();
  }
});

test('HTTP POST /api/requests supports multipart photo upload, multipart without photo, and blocks invalid uploads before storage', async () => {
  let uploadCalls = 0;

  const protect = createProtectMiddleware({
    getSecret: () => 'test-secret',
    verifyToken: (token) => {
      if (token !== 'valid-jwt') throw new Error('bad token');
      return { id: 'user-202' };
    },
    findUserById: async (id) => ({ _id: id, fullName: 'Test User', email: 't@aau.edu.et', role: 'student' }),
  });

  const createRequest = createRequestHandler({
    generateDocId: () => '676f1a2b3c4d5e6f7a8b9c0d',
    generateId: async () => 'REQ-2026-00100',
    uploadPhoto: async (file, { requestId }) => {
      uploadCalls += 1;
      return {
        url: `/api/requests/${requestId}/photo`,
        storageKey: 'stored-uuid.jpg',
        mimeType: file.detectedMimeType,
        size: file.size,
        originalName: file.sanitizedOriginalName,
      };
    },
    MaintenanceRequestModel: {
      async create(payload) {
        return {
          _id: payload._id || 'req-doc-no-photo',
          ...payload,
          status: 'Submitted',
          createdAt: '2026-12-29T06:55:00.000Z',
        };
      },
    },
  });

  const requestRouter = express.Router();
  requestRouter.post('/', protect, uploadRequestPhotoMiddleware, createRequest);

  const app = createApp({ requestRouter });
  const srv = await startTestServer(app);

  try {
    // 1. Unauthenticated multipart upload returns 401 before upload middleware/storage runs
    const unauthForm = new FormData();
    unauthForm.append('photo', new Blob([JPEG_BYTES], { type: 'image/jpeg' }), 'leak.jpg');
    const unauthRes = await fetch(`${srv.baseUrl}/api/requests`, {
      method: 'POST',
      body: unauthForm,
    });
    assert.equal(unauthRes.status, 401);
    assert.equal(uploadCalls, 0);

    // 2. Spoofed file type returns 415 before storage runs
    const badTypeForm = new FormData();
    badTypeForm.append('description', 'Water pipe leaking near the entrance');
    badTypeForm.append('category', CATEGORIES[0]);
    badTypeForm.append('location[building]', BUILDINGS[0]);
    badTypeForm.append('photo', new Blob([Buffer.from('not-jpeg')], { type: 'image/jpeg' }), 'fake.jpg');
    const badTypeRes = await fetch(`${srv.baseUrl}/api/requests`, {
      method: 'POST',
      headers: { Authorization: 'Bearer valid-jwt' },
      body: badTypeForm,
    });
    assert.equal(badTypeRes.status, 415);
    assert.equal(uploadCalls, 0);

    // 3. Invalid body fields with valid JPEG returns 400 before storage runs
    const badBodyForm = new FormData();
    badBodyForm.append('description', 'short');
    badBodyForm.append('category', CATEGORIES[0]);
    badBodyForm.append('location[building]', BUILDINGS[0]);
    badBodyForm.append('photo', new Blob([JPEG_BYTES], { type: 'image/jpeg' }), 'leak.jpg');
    const badBodyRes = await fetch(`${srv.baseUrl}/api/requests`, {
      method: 'POST',
      headers: { Authorization: 'Bearer valid-jwt' },
      body: badBodyForm,
    });
    assert.equal(badBodyRes.status, 400);
    assert.equal(uploadCalls, 0);

    // 4. Multipart without photo returns 201 and photo: null
    const noPhotoForm = new FormData();
    noPhotoForm.append('title', 'Broken entrance light');
    noPhotoForm.append('description', 'Broken light bulb near main door');
    noPhotoForm.append('category', CATEGORIES[1]);
    noPhotoForm.append('location[campusArea]', CAMPUS_AREAS[0]);
    noPhotoForm.append('location[building]', BUILDINGS[0]);
    const noPhotoRes = await fetch(`${srv.baseUrl}/api/requests`, {
      method: 'POST',
      headers: { Authorization: 'Bearer valid-jwt' },
      body: noPhotoForm,
    });
    assert.equal(noPhotoRes.status, 201);
    const noPhotoBody = await noPhotoRes.json();
    assert.equal(noPhotoBody.request.photo, null);
    assert.equal(uploadCalls, 0);

    // 5. Valid multipart with JPEG photo uploads once and returns sanitized photo metadata
    const validForm = new FormData();
    validForm.append('title', 'Leaking pipe');
    validForm.append('description', 'Water pipe leaking near the entrance');
    validForm.append('category', CATEGORIES[0]);
    validForm.append('location[campusArea]', CAMPUS_AREAS[0]);
    validForm.append('location[building]', BUILDINGS[0]);
    validForm.append('location[room]', '105');
    validForm.append('photo', new Blob([JPEG_BYTES], { type: 'image/jpeg' }), 'leak.jpg');
    const validRes = await fetch(`${srv.baseUrl}/api/requests`, {
      method: 'POST',
      headers: { Authorization: 'Bearer valid-jwt' },
      body: validForm,
    });
    assert.equal(validRes.status, 201);
    const validBody = await validRes.json();
    assert.equal(uploadCalls, 1);
    assert.deepEqual(validBody.request.photo, {
      url: '/api/requests/676f1a2b3c4d5e6f7a8b9c0d/photo',
      mimeType: 'image/jpeg',
      size: JPEG_BYTES.length,
      originalName: 'leak.jpg',
    });
    assert.equal('storageKey' in validBody.request.photo, false);
  } finally {
    await srv.close();
  }
});

test('central Express 5 error handler catches unhandled Multer, StorageError, JSON parse, and unexpected errors', async () => {
  const rawUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10, files: 1 },
  }).single('photo');

  const requestRouter = express.Router();
  requestRouter.post('/raw-multer', rawUpload, (_req, res) => {
    res.json({ success: true });
  });
  requestRouter.get('/field-count', () => {
    throw new multer.MulterError('LIMIT_FIELD_COUNT');
  });
  requestRouter.get('/storage-error', () => {
    throw new StorageError({
      statusCode: 502,
      code: 'PHOTO_STORAGE_ERROR',
      message: 'Could not store the photo right now. Your request was not saved. Please try again.',
    });
  });
  requestRouter.get('/unexpected', () => {
    throw new Error('sensitive internal crash detail');
  });

  const app = createApp({ requestRouter });
  const srv = await startTestServer(app);

  try {
    // 1. Unhandled Multer LIMIT_FILE_SIZE -> 413 FILE_TOO_LARGE
    const bigForm = new FormData();
    bigForm.append('photo', new Blob([Buffer.alloc(32, 0xaa)], { type: 'image/jpeg' }), 'big.jpg');
    const sizeRes = await fetch(`${srv.baseUrl}/api/requests/raw-multer`, {
      method: 'POST',
      body: bigForm,
    });
    assert.equal(sizeRes.status, 413);
    const sizeBody = await sizeRes.json();
    assert.deepEqual(sizeBody, {
      success: false,
      code: 'FILE_TOO_LARGE',
      message: 'Photo must be 5 MB or smaller',
      errors: { photo: 'Photo must be 5 MB or smaller' },
    });

    // 2. Unhandled Multer LIMIT_UNEXPECTED_FILE -> 400 VALIDATION_ERROR
    const wrongFieldForm = new FormData();
    wrongFieldForm.append('wrong', new Blob([Buffer.from('ok')], { type: 'image/jpeg' }), 'a.jpg');
    const unexpectedRes = await fetch(`${srv.baseUrl}/api/requests/raw-multer`, {
      method: 'POST',
      body: wrongFieldForm,
    });
    assert.equal(unexpectedRes.status, 400);
    const unexpectedBody = await unexpectedRes.json();
    assert.equal(unexpectedBody.success, false);
    assert.equal(unexpectedBody.code, 'VALIDATION_ERROR');
    assert.ok(unexpectedBody.errors.photo.includes('Only one photo'));

    // 3. Unhandled Multer LIMIT_FIELD_COUNT -> 400 VALIDATION_ERROR
    const fieldCountRes = await fetch(`${srv.baseUrl}/api/requests/field-count`);
    assert.equal(fieldCountRes.status, 400);
    const fieldCountBody = await fieldCountRes.json();
    assert.equal(fieldCountBody.success, false);
    assert.equal(fieldCountBody.code, 'VALIDATION_ERROR');
    assert.ok(fieldCountBody.errors.photo);

    // 4. Malformed JSON -> 400 VALIDATION_ERROR
    const jsonRes = await fetch(`${srv.baseUrl}/api/requests/raw-multer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{not-valid-json',
    });
    assert.equal(jsonRes.status, 400);
    const jsonBody = await jsonRes.json();
    assert.deepEqual(jsonBody, {
      success: false,
      code: 'VALIDATION_ERROR',
      message: 'Invalid JSON payload',
    });

    // 5. StorageError -> 502 PHOTO_STORAGE_ERROR without stack trace
    const storageRes = await fetch(`${srv.baseUrl}/api/requests/storage-error`);
    assert.equal(storageRes.status, 502);
    const storageBody = await storageRes.json();
    assert.equal(storageBody.success, false);
    assert.equal(storageBody.code, 'PHOTO_STORAGE_ERROR');
    assert.equal('stack' in storageBody, false);

    // 6. Unexpected error -> 500 INTERNAL_SERVER_ERROR without leaking error message or stack
    const crashRes = await fetch(`${srv.baseUrl}/api/requests/unexpected`);
    assert.equal(crashRes.status, 500);
    const crashBody = await crashRes.json();
    assert.deepEqual(crashBody, {
      success: false,
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Internal server error',
    });
  } finally {
    await srv.close();
  }
});
